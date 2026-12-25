/* Puts the hut in the page: camera walk, dragging, snow depth, and resting when nothing changes. */
window.HV = window.HV || {};

HV.stops = {
  // pos and at in metres. fov is the vertical lens angle, wide is the least horizontal angle (it matters on phones).
  run:    { pos: [19.5, -2.4, 13.5], at: [0, 0.9, -0.4], fov: 34, wide: 33 },
  under:  { pos: [8.6, -3.7, 9.2],  at: [0, -1.6, 0.4],  fov: 40, wide: 46 },
  door:   { pos: [4.9, 2.1, -13.4], at: [0.3, 0.75, -3.4], fov: 40, wide: 40 },
  inside: { pos: [0.55, 1.6, -2.25], at: [-0.12, 1.36, 4], fov: 62, wide: 60, look: true },
};
HV.order = ['run', 'under', 'door', 'inside'];

HV.mount = async function (stage, { onView = () => {}, depth: startDepth = 2.6, still = false } = {}) {
  // One quiet second try on another host, because a dropped request should not cost anyone the building
  const THREE = await import('three').catch(() => import('https://unpkg.com/three@0.188.0/build/three.module.min.js'));
  const kit = HV.kit(THREE), hut = HV.hut(THREE, kit), { smooth, lerp } = kit;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: still });
  const canvas = renderer.domElement;
  canvas.className = 'scene';
  canvas.setAttribute('aria-hidden', 'true');                       // the figure carries the words and the buttons
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.93;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;                            // shadows are redrawn only when the snow moves

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(kit.C.haze, 0.00095);
  const sunAt = new THREE.Vector3(0.10, 0.42, 0.88).normalize();
  const sky = kit.sky(sunAt);
  scene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer), skyScene = new THREE.Scene();
  skyScene.add(kit.sky(sunAt));
  const env = pmrem.fromScene(skyScene, 0, 1, 3000);
  scene.environment = env.texture; scene.environmentIntensity = 1.0;
  pmrem.dispose(); kit.dispose(skyScene);

  const sun = new THREE.DirectionalLight('#ffecd2', 2.75);
  sun.position.copy(sunAt).multiplyScalar(60); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2.5;
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 17, bottom: -17, near: 10, far: 130 });
  scene.add(sun, sun.target);

  const depth = { value: startDepth }, mats = kit.materials();
  const site = hut.buildSite(mats, depth);
  scene.add(site.group, hut.buildHut(mats));
  site.setDepth(startDepth);
  renderer.shadowMap.needsUpdate = true;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.08, 2600);
  const S = HV.order.map((k) => HV.stops[k]);
  const now = { t: 0, yaw: 0, pitch: 0, zoom: 1, snow: startDepth, free: 0 };
  const want = { ...now };
  let shift = { x: 0, y: 0 }, shiftNow = null, visible = true, frame = 0, last = 0, size = { w: 1, h: 1 }, alive = true;

  /* ---------- where the camera stands for a point on the walk ---------- */
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), D = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), R = new THREE.Vector3();
  const through = new THREE.CatmullRomCurve3([
    new THREE.Vector3(...HV.stops.door.pos), new THREE.Vector3(1.6, 1.8, -7.6), new THREE.Vector3(hut.DOOR, 1.62, -4.4), new THREE.Vector3(...HV.stops.inside.pos),
  ], false, 'centripetal');
  function pose(t) {
    const i = Math.min(S.length - 2, Math.floor(t)), a = S[i], b = S[i + 1], k = Math.min(1, t - i);
    if (i === 2) through.getPoint(k, P);
    else {                                                          // walk round, never through
      const r = lerp(Math.hypot(a.pos[0], a.pos[2]), Math.hypot(b.pos[0], b.pos[2]), k) + Math.sin(k * Math.PI) * (i ? 5 : 1.5);
      const g = lerp(Math.atan2(a.pos[2], a.pos[0]), Math.atan2(b.pos[2], b.pos[0]), k);
      P.set(Math.cos(g) * r, lerp(a.pos[1], b.pos[1], k) + Math.sin(k * Math.PI) * (i ? 1.6 : 0), Math.sin(g) * r);
    }
    const kk = i === 2 ? smooth(0.1, 0.75, k) : k;
    Q.set(...a.at).lerp(D.set(...b.at), kk);
    return { fov: lerp(a.fov, b.fov, kk), wide: lerp(a.wide, b.wide, kk), look: i === 2 ? smooth(0.55, 0.9, k) : 0 };
  }

  function draw(time) {
    frame = 0;
    if (!alive) return;
    const dt = Math.min(0.05, Math.max(0.004, (time - last) / 1000 || 0)); last = time;   // a frame's clock can start before the request

    const ease = (rate) => (calm.matches || still ? 1 : 1 - Math.exp(-rate * dt));
    let busy = false;
    const near = (key, rate, eps) => {
      const gap = want[key] - now[key];
      if (Math.abs(gap) < eps) { now[key] = want[key]; return; }
      now[key] += gap * ease(rate); busy = true;
    };
    near('t', 4.2, 0.0006); near('yaw', 7, 0.0004); near('pitch', 7, 0.0004); near('zoom', 7, 0.0006); near('free', 5, 0.002);
    const snowBefore = now.snow; near('snow', 7, 0.002);
    if (now.snow !== snowBefore) { site.setDepth(now.snow); renderer.shadowMap.needsUpdate = true; }
    if (!shiftNow) shiftNow = { ...shift };
    for (const k of ['x', 'y']) { const g = shift[k] - shiftNow[k]; if (Math.abs(g) < 0.0005) shiftNow[k] = shift[k]; else { shiftNow[k] += g * ease(5); busy = true; } }

    const v = pose(now.t);
    if (v.look > 0.5) {                                             // inside: turn your head
      D.copy(Q).sub(P).applyAxisAngle(UP, -now.yaw * 0.8);
      R.crossVectors(D, UP).normalize(); D.applyAxisAngle(R, now.pitch * 0.7);
      Q.copy(P).add(D);
    } else {                                                        // outside: walk round the building
      D.copy(P).sub(Q).applyAxisAngle(UP, -now.yaw);
      R.crossVectors(UP, D).normalize(); D.applyAxisAngle(R, -now.pitch);
      D.multiplyScalar(now.zoom); P.copy(Q).add(D);
      const floor = hut.surface(P.x, P.z, now.snow) + 0.75;
      if (P.y < floor) P.y += (floor - P.y);
    }
    const aspect = size.w / size.h, wide = Math.max(12, v.wide), half = Math.atan(Math.tan((wide * Math.PI) / 360) / aspect) * (360 / Math.PI);
    camera.fov = Math.min(84, Math.max(v.fov, half)) / (v.look > 0.5 ? 1 / Math.min(1.25, Math.max(0.6, now.zoom)) : 1);
    camera.position.copy(P); camera.lookAt(Q);
    camera.aspect = aspect;
    camera.setViewOffset(size.w, size.h, -shiftNow.x * size.w, -shiftNow.y * size.h, size.w, size.h);
    sky.position.copy(P);
    renderer.render(scene, camera);
    onView({ x: P.x, z: P.z, heading: Math.atan2(Q.x - P.x, Q.z - P.z), t: now.t });
    if (busy) request();
  }
  function request() { if (!frame && visible && alive && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw); } }

  /* ---------- size, visibility ---------- */
  const resize = new ResizeObserver(() => {
    size = { w: stage.clientWidth || 1, h: stage.clientHeight || 1 };
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.setSize(size.w, size.h, false);
    request();
  });
  const watch = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) request(); else { cancelAnimationFrame(frame); frame = 0; } });
  const wake = () => request();

  /* ---------- dragging ---------- */
  const held = new Map(); let pinch = 0;
  const limit = () => {
    const inside = want.t > 2.6;
    want.pitch = Math.min(inside ? 0.7 : 0.75, Math.max(inside ? -0.7 : -0.5, want.pitch));
    want.zoom = Math.min(1.9, Math.max(inside ? 0.6 : 0.55, want.zoom));
  };
  const down = (e) => {
    if (e.button) return;
    held.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId); stage.classList.add('is-held');
  };
  const move = (e) => {
    const h = held.get(e.pointerId); if (!h) return;
    const dx = e.clientX - h.x, dy = e.clientY - h.y; h.x = e.clientX; h.y = e.clientY;
    if (held.size === 2) {
      const [a, b] = [...held.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) want.zoom *= pinch / d; pinch = d;
    } else {
      want.yaw += (dx / Math.min(900, size.w)) * 3.2;
      if (now.free > 0.5 || e.pointerType === 'mouse') want.pitch += (dy / size.h) * 1.6;
    }
    limit(); request();
  };
  const up = (e) => { held.delete(e.pointerId); pinch = 0; if (!held.size) stage.classList.remove('is-held'); };
  const wheel = (e) => { if (!want.free) return; e.preventDefault(); want.zoom *= Math.exp(e.deltaY * 0.0012); limit(); request(); };
  const lost = (e) => { e.preventDefault(); unmount(); stage.dispatchEvent(new CustomEvent('scene-lost', { bubbles: true })); };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake);

  stage.append(canvas);
  size = { w: stage.clientWidth || 1, h: stage.clientHeight || 1 };
  resize.observe(stage); watch.observe(stage);

  function unmount() {
    if (!alive) return; alive = false;
    cancelAnimationFrame(frame); resize.disconnect(); watch.disconnect();
    document.removeEventListener('visibilitychange', wake); calm.removeEventListener('change', wake);
    kit.dispose(scene); env.dispose(); renderer.dispose(); canvas.remove();
  }

  let stopIndex = 0;
  return {
    canvas, renderer, unmount,
    /** Point on the walk: 0 run, 1 underneath, 2 door, 3 inside, and anything between. */
    walk(t) {
      want.t = Math.min(3, Math.max(0, t));
      const i = Math.round(want.t);
      if (i !== stopIndex) { stopIndex = i; want.yaw = 0; want.pitch = 0; want.zoom = 1; now.yaw = Math.atan2(Math.sin(now.yaw), Math.cos(now.yaw)); }
      request();
    },
    turn(x, y = 0) { want.yaw += x; want.pitch += y; limit(); request(); },
    closer(k) { want.zoom *= k; limit(); request(); },
    home() { want.yaw = 0; want.pitch = 0; want.zoom = 1; request(); },
    snow(m) { want.snow = m; request(); },
    free(on) { want.free = on ? 1 : 0; if (!on) this.home(); request(); },
    compose(x, y) { shift = { x, y }; request(); },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, frames: renderer.info.render.frame }),
  };
};
