// Drives an already-installed Chrome, Edge, Brave or Chromium over the DevTools
// protocol. No npm packages: Node 22+ ships the WebSocket client this needs.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CANDIDATES = {
  win32: () => {
    const roots = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
    const tails = [
      'Google/Chrome/Application/chrome.exe',
      'Microsoft/Edge/Application/msedge.exe',
      'BraveSoftware/Brave-Browser/Application/brave.exe',
      'Chromium/Application/chrome.exe',
    ];
    return tails.flatMap((t) => roots.map((r) => join(r, t)));
  },
  darwin: () => [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ],
  linux: () => {
    const dirs = ['/usr/bin', '/usr/local/bin', '/snap/bin', '/opt/google/chrome'];
    const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser', 'chrome'];
    return dirs.flatMap((d) => names.map((n) => join(d, n)));
  },
};

export class BrowserUnavailable extends Error {}

export function findBrowser() {
  const forced = process.env.AESTHERA_BROWSER;
  if (forced) {
    if (existsSync(forced)) return forced;
    throw new BrowserUnavailable(`AESTHERA_BROWSER points at "${forced}", which does not exist.`);
  }
  const list = (CANDIDATES[process.platform] ?? CANDIDATES.linux)();
  const found = list.find((p) => existsSync(p));
  if (!found) {
    throw new BrowserUnavailable(
      'No Chrome, Edge, Brave or Chromium found. Install one, or set AESTHERA_BROWSER to its full path.',
    );
  }
  return found;
}

/** Accepts a URL, or a path to a local HTML file. */
export function toUrl(target) {
  if (/^(https?|file|data):/i.test(target)) return target;
  if (/^localhost(:\d+)?(\/|$)/i.test(target)) return `http://${target}`;
  const abs = resolve(target);
  if (existsSync(abs)) return pathToFileURL(abs).href;
  if (/\.html?$/i.test(target)) throw new Error(`There is no file at ${target}.`);
  if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(target)) return `https://${target}`;
  throw new Error(`"${target}" is neither a URL nor an existing file.`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function withTimeout(promise, ms, what) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} took longer than ${Math.round(ms / 1000)}s`)), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

// Any of these marks a Chromium profile, even one that was only half deleted.
const PROFILE = ['DevToolsActivePort', 'Default', 'Safe Browsing', 'OptimizationHints'];
/** A run that was cut off leaves its temporary browser profile behind, about 100 MB. Removes our own that are over two hours old. */
export function sweep(dir = tmpdir(), now = Date.now()) {
  let removed = 0;
  try { for (const name of readdirSync(dir)) {
    const path = join(dir, name); if (!/^aesthera-[A-Za-z0-9]{6}$/.test(name)) continue;
    try { if (now - statSync(path).mtimeMs > 2 * 3600e3 && PROFILE.some((f) => existsSync(join(path, f)))) { rmSync(path, { recursive: true, force: true }); removed++; } } catch { /* still in use */ }
  } } catch { /* no access to the folder: leave it */ }
  return removed;
}

export async function launch() {
  if (typeof WebSocket === 'undefined') {
    throw new BrowserUnavailable(`Rendering needs Node 22 or newer (this is ${process.version}).`);
  }
  const bin = findBrowser();
  sweep(); const profile = mkdtempSync(join(tmpdir(), 'aesthera-'));
  const args = [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync',
    '--disable-background-networking', '--mute-audio', '--hide-scrollbars',
    // Lets WebGL pages draw on machines without a usable GPU.
    '--enable-unsafe-swiftshader',
    'about:blank',
  ];
  // Chrome refuses to sandbox when it runs as root, which is the norm in CI containers.
  if (process.platform === 'linux' && process.getuid?.() === 0) { args.unshift('--no-sandbox'); console.error('Note: you are running as root, so the browser has to work without its own protection. Open only pages you trust, or run this as a normal user.'); }
  const child = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });

  // If this script is interrupted, take the browser down with it.
  const reap = () => { if (child.exitCode === null) child.kill(); };
  process.once('exit', reap);
  for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => { reap(); process.exit(130); });

  const wsUrl = await withTimeout(new Promise((ok, fail) => {
    let log = '';
    child.stderr.on('data', (chunk) => {
      log += chunk;
      const hit = log.match(/DevTools listening on (ws:\/\/\S+)/);
      if (hit) ok(hit[1]);
    });
    child.once('error', fail);
    child.once('exit', (code) => fail(new Error(`The browser closed before it was ready (code ${code}).`)));
  }), 20000, 'Starting the browser');

  const ws = new WebSocket(wsUrl);
  await new Promise((ok, fail) => {
    ws.addEventListener('open', ok, { once: true });
    ws.addEventListener('error', () => fail(new Error('Could not connect to the browser.')), { once: true });
  });

  let nextId = 0;
  const waiting = new Map();
  const listeners = new Set();
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id) {
      const slot = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.error) slot?.fail(new Error(`${slot.method}: ${msg.error.message}`));
      else slot?.ok(msg.result);
      return;
    }
    for (const fn of listeners) fn(msg);
  });
  const send = (method, params = {}, sessionId, ms = 30000) => withTimeout(new Promise((ok, fail) => {
    const id = ++nextId;
    waiting.set(id, { ok, fail, method });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  }), ms, method);

  async function close() {
    try { await send('Browser.close', {}, undefined, 3000); } catch { /* already gone */ }
    try { ws.close(); } catch { /* already closed */ }
    await Promise.race([new Promise((r) => child.once('exit', r)), sleep(2500)]);
    if (child.exitCode === null) child.kill();
    // Windows holds profile files open for a moment after exit.
    for (let i = 0; i < 6; i++) {
      try { rmSync(profile, { recursive: true, force: true }); break; } catch { await sleep(250); }
    }
  }

  async function newPage() {
    // A fresh context per page keeps cookies, storage and cache apart.
    const { browserContextId } = await send('Target.createBrowserContext');
    // A page that is only being looked at has no business saving files.
    await send('Browser.setDownloadBehavior', { behavior: 'deny', browserContextId }).catch(() => {});
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    return makePage({ send, listeners, sessionId, targetId, browserContextId });
  }
  return { newPage, close, bin };
}

async function makePage({ send, listeners, sessionId, targetId, browserContextId }) {
  const cdp = (method, params, ms) => send(method, params, sessionId, ms);
  const state = { inflight: new Set(), lastNetwork: Date.now(), console: [], requests: new Map() };

  const onEvent = (msg) => {
    if (msg.sessionId !== sessionId) return;
    const p = msg.params;
    switch (msg.method) {
      case 'Network.requestWillBeSent':
        state.inflight.add(p.requestId);
        state.requests.set(p.requestId, { url: p.request.url, type: p.type, bytes: 0, status: 0 });
        state.lastNetwork = Date.now();
        break;
      case 'Network.responseReceived': {
        const r = state.requests.get(p.requestId);
        if (r) { r.status = p.response.status; r.type = p.type; }
        break;
      }
      case 'Network.dataReceived': {
        const r = state.requests.get(p.requestId);
        if (r) r.bytes += p.encodedDataLength; // so that a file still on its way counts too
        break;
      }
      case 'Network.loadingFinished': {
        const r = state.requests.get(p.requestId);
        if (r) r.bytes = Math.max(r.bytes, p.encodedDataLength);
        state.inflight.delete(p.requestId);
        state.lastNetwork = Date.now();
        break;
      }
      case 'Network.loadingFailed': {
        const r = state.requests.get(p.requestId);
        if (r) r.failed = p.canceled ? undefined : p.errorText;
        state.inflight.delete(p.requestId);
        state.lastNetwork = Date.now();
        break;
      }
      case 'Runtime.exceptionThrown':
        state.console.push(p.exceptionDetails.exception?.description?.split('\n')[0] ?? p.exceptionDetails.text);
        break;
      case 'Runtime.consoleAPICalled':
        if (p.type === 'error') state.console.push(p.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
        break;
      case 'Page.javascriptDialogOpening':
        cdp('Page.handleJavaScriptDialog', { accept: false }).catch(() => {});
        break;
    }
  };
  listeners.add(onEvent);
  await Promise.all([cdp('Page.enable'), cdp('Runtime.enable'), cdp('Network.enable'), cdp('DOM.enable'), cdp('CSS.enable').catch(() => {})]);

  const page = {
    cdp,
    state,
    /** Listens to one kind of browser event. Returns a function that stops listening. */
    on(method, run) { const fn = (msg) => { if (msg.sessionId === sessionId && msg.method === method) run(msg.params); }; listeners.add(fn); return () => listeners.delete(fn); },
    async viewport(width, height, { mobile = width < 600, scale = 1 } = {}) {
      await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile });
      await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    },
    async media(features) {
      await cdp('Emulation.setEmulatedMedia', {
        features: Object.entries(features).map(([name, value]) => ({ name, value })),
      });
    },
    async goto(url, { timeout = 25000, quiet = 600, settle = 5000 } = {}) {
      state.inflight.clear(); state.requests.clear(); state.console.length = 0;
      const loaded = new Promise((ok) => {
        const fn = (msg) => {
          if (msg.sessionId === sessionId && msg.method === 'Page.loadEventFired') { listeners.delete(fn); ok(); }
        };
        listeners.add(fn);
      });
      const nav = await cdp('Page.navigate', { url }, timeout);
      if (nav.errorText) throw new Error(`Could not open ${url}: ${nav.errorText}`);
      // A page that never fires "load" can still be worth measuring.
      await withTimeout(loaded, timeout, 'Loading').catch(() => { state.slowLoad = true; });
      // Dev servers and analytics keep sockets open, so wait for quiet, but only so long.
      const until = Date.now() + settle;
      while (Date.now() < until && !(state.inflight.size === 0 && Date.now() - state.lastNetwork > quiet)) await sleep(100);
      await page.eval('document.fonts ? document.fonts.ready.then(() => true) : true').catch(() => {});
    },
    async eval(source, arg) {
      const expression = typeof source === 'function' ? `(${source})(${JSON.stringify(arg ?? null)})` : source;
      const out = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, 45000);
      if (out.exceptionDetails) {
        throw new Error(out.exceptionDetails.exception?.description ?? out.exceptionDetails.text);
      }
      return out.result.value;
    },
    /** Scrolls the page once so lazy images and scroll reveals fire, then returns to the top. */
    async wake() {
      await page.eval(async () => {
        const step = Math.max(200, innerHeight * 0.8);
        const end = Math.min(document.documentElement.scrollHeight, 30000);
        for (let y = 0; y < end; y += step) {
          scrollTo({ top: y, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 60));
        }
        scrollTo({ top: 0, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 350));
      });
    },
    async screenshot({ full = false, maxHeight = 12000, format = 'png', quality } = {}) {
      const params = { format, quality };
      if (full) {
        const { cssContentSize: s } = await cdp('Page.getLayoutMetrics');
        params.captureBeyondViewport = true;
        params.clip = { x: 0, y: 0, width: s.width, height: Math.min(s.height, maxHeight), scale: 1 };
      }
      const { data } = await cdp('Page.captureScreenshot', params, 45000);
      return Buffer.from(data, 'base64');
    },
    async press(key, code = key, keyCode = 0) {
      const base = { key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode };
      const text = key === 'Enter' ? '\r' : key.length === 1 ? key : undefined; // without text, Enter does not submit a form
      await cdp('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', text, ...base });
      await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    },
    /** Waits until something on the page matches, such as ".stage.is-ready". */
    async until(selector, limit = 30000) {
      const end = Date.now() + limit;
      while (!(await page.eval((s) => { try { return Boolean(document.querySelector(s)); } catch { return null; } }, selector))) { if (Date.now() > end) throw new Error(`Nothing matched "${selector}" within ${limit / 1000} seconds.`); await sleep(200); }
    },
    /** Runs steps such as "click .menu; type #email = me@example.com; press Enter" with a real pointer and keyboard. */
    async act(script) {
      const keys = { Enter: 13, Escape: 27, Tab: 9, Space: 32, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Home: 36, End: 35, Backspace: 8 };
      for (const step of script.split(';').map((s) => s.trim()).filter(Boolean)) {
        const [, verb, rest] = step.match(/^(\w+)\s*([\s\S]*)$/) ?? [];
        if (verb === 'wait') { if (!rest || /^\d+$/.test(rest)) await sleep(Number(rest) || 500); else await page.until(rest); continue; }
        if (verb === 'press') { const one = /^[a-z0-9]$/i.test(rest ?? ''); if (!one && !(rest in keys)) throw new Error(`press knows single letters and digits, and ${Object.keys(keys).join(', ')}.`); await page.press(rest === 'Space' ? ' ' : rest, one ? (/\d/.test(rest) ? `Digit${rest}` : `Key${rest.toUpperCase()}`) : rest, one ? rest.toUpperCase().charCodeAt(0) : keys[rest]); await sleep(120); continue; }
        if (!/^(click|hover|focus|type|scroll|drag)$/.test(verb ?? '')) throw new Error(`"${step}" is not a step. Use click, hover, focus, type, press, drag, scroll or wait.`);
        const [selector, text] = verb === 'type' ? rest.split(/\s=(?:\s|$)([\s\S]*)/) : verb === 'drag' ? rest.split(/\s+to\s+/) : [rest];
        const at = await page.eval((s) => {
          let el; try { el = document.querySelector(s); } catch { return 'bad'; }
          if (!el) return null;
          el.scrollIntoView({ block: 'center', behavior: 'instant' }); let r = el.getBoundingClientRect();
          if ((r.width < 3 || r.height < 3 || getComputedStyle(el).opacity === '0') && el.labels?.[0]) r = el.labels[0].getBoundingClientRect();
          return r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : 'unseen';
        }, selector);
        if (!at || typeof at === 'string') throw new Error(at === 'bad' ? `"${selector}" is not a valid selector.` : at === 'unseen' ? `"${selector}" is on the page but cannot be seen.` : `Nothing on the page matches "${selector}".`);
        if (verb === 'click' || verb === 'hover') {
          await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at });
          if (verb === 'click') for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 });
        } else if (verb === 'drag') {
          const end = /^-?\d+,\s*-?\d+$/.test(text ?? '') ? text.split(',').map(Number) : null;
          const to = end ? { x: at.x + end[0], y: at.y + end[1] } : text && await page.eval((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, text);
          if (!to) throw new Error('Write it as: drag <selector> to <selector>, or: drag <selector> to 200,-40 (pixels to the right and down)');
          await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at }); await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', ...at, button: 'left', clickCount: 1 });
          for (let i = 1; i <= 20; i++) { await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x + ((to.x - at.x) * i) / 20, y: at.y + ((to.y - at.y) * i) / 20, button: 'left', buttons: 1 }); await sleep(16); }
          await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', ...to, button: 'left', clickCount: 1 });
        } else if (verb !== 'scroll') {
          await page.eval((s) => { const el = document.querySelector(s); el.focus({ focusVisible: true }); el.select?.(); }, selector);
          if (verb === 'type') { if (text === undefined) throw new Error('Write it as: type <selector> = <text>'); if (text) await cdp('Input.insertText', { text }); else await page.press('Backspace', 'Backspace', 8); }
        }
        await sleep(150);
      }
    },
    /** The fonts the engine really drew with, which is not always what the CSS asked for. */
    async fontsDrawn(selector) {
      const { root } = await cdp('DOM.getDocument', { depth: 0 });
      const { nodeId } = await cdp('DOM.querySelector', { nodeId: root.nodeId, selector });
      if (!nodeId) return [];
      const { fonts } = await cdp('CSS.getPlatformFontsForNode', { nodeId });
      return fonts.sort((a, b) => b.glyphCount - a.glyphCount).map((f) => ({ family: f.familyName, web: f.isCustomFont, glyphs: f.glyphCount }));
    },
    async close() {
      listeners.delete(onEvent);
      await send('Target.closeTarget', { targetId }).catch(() => {});
      await send('Target.disposeBrowserContext', { browserContextId }).catch(() => {});
    },
  };
  return page;
}
