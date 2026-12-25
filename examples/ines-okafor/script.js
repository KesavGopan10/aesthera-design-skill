// The page practises what it says: no timers and no loops. Every bit of work
// happens because the visitor did something, and all of it is timed.
let worked = 0;
const awake = (fn) => (...args) => {
  const t = performance.now();
  try { return fn(...args); } finally { worked += performance.now() - t; }
};
const $ = (id) => document.getElementById(id);

const EMAIL = 'ines@example.com';
const PROBE = 4 / 900; // the example soil probe: 4 s awake in every 15 min
const FIELDS = {
  cap: 'The battery holds', slp: 'Asleep, it draws', awk: 'Awake, it draws',
  on: 'It stays awake for', per: 'It wakes once every',
};
let last = null;

const trim = (n) => (n >= 10 ? Math.round(n) : Number(n.toFixed(1))).toLocaleString('en-GB');
const unit = (n, word) => `${trim(n)} ${word}${trim(n) === '1' ? '' : 's'}`;
const span = (hours) => {
  const days = hours / 24;
  if (hours < 1) return 'under an hour';
  if (hours < 72) return unit(hours, 'hour');
  if (days < 60) return unit(days, 'day');
  if (days < 730) return unit(days / 30.44, 'month');
  return days / 365.25 > 100 ? '100+ years' : unit(days / 365.25, 'year');
};
const current = (uA) => (uA < 0.1 ? 'under 0.1 µA' : uA >= 1000 ? `${trim(uA / 1000)} mA` : `${trim(uA)} µA`);
const average = ({ slp, awk, on, per }) => (slp * (per - on) + awk * 1000 * on) / per; // in µA
const hoursOf = (v) => (v.cap * 1000) / average(v);

function read() {
  const v = {};
  for (const id of Object.keys(FIELDS)) {
    const el = $(id);
    v[id] = el.value.trim() === '' ? NaN : Number(el.value);
    const zeroIsFine = id === 'slp';
    const bad = !Number.isFinite(v[id]) || v[id] < 0 || (!zeroIsFine && v[id] === 0);
    el.removeAttribute('aria-invalid');
    if (bad) {
      el.setAttribute('aria-invalid', 'true');
      return { bad: `“${FIELDS[id]}” needs a number${zeroIsFine ? '' : ' above zero'}.` };
    }
  }
  if (v.on > v.per) {
    $('on').setAttribute('aria-invalid', 'true');
    return { bad: 'It cannot stay awake for longer than the time between wake-ups.' };
  }
  return { v };
}

function advise(v, hours, high) {
  if (hours > 20 * 8766) return 'That is longer than cells last on a shelf, so the battery’s own ageing will decide, not the firmware.';
  const then = (change) => span(hoursOf({ ...v, ...change }));
  if (v.on === v.per) return `It never sleeps, so only the work can shrink. Halve the current while awake and this becomes ${then({ awk: v.awk / 2 })}.`;
  if (high >= 0.5) return `Most of your charge goes on being awake. Halve the time awake and this becomes ${then({ on: v.on / 2 })}.`;
  return `Most of your charge goes on being asleep. Halve the sleep current and this becomes ${then({ slp: v.slp / 2 })}.`;
}

function work() {
  const { v, bad } = read();
  $('error').textContent = bad ?? '';
  document.querySelector('.answer').classList.toggle('stale', Boolean(bad));
  if (bad) return;

  const avg = average(v); const hours = hoursOf(v);
  const high = (v.awk * 1000 * v.on) / v.per / avg;
  const life = span(hours);

  // A long life is a sleepy one: thin and wide. A short life is heavy, narrow and tall.
  const calm = Math.min(1, Math.max(0, Math.log10(Math.max(hours / 24, 1)) / 3.6));
  $('life').textContent = life;
  $('life').style.setProperty('--calm', calm.toFixed(3));

  const pc = (x) => (x > 0 && x < 0.01 ? 'Under 1%' : `${Math.round(x * 100)}%`);
  $('s-low').style.flexGrow = 1 - high;
  $('s-high').style.flexGrow = high;
  $('t-low').textContent = `${pc(1 - high)} of the charge goes while it sleeps`;
  $('t-high').textContent = `${pc(high)} while it is awake`;
  $('avg').textContent = current(avg);

  $('advice').textContent = advise(v, hours, high);

  last = [
    `Battery: ${v.cap} mAh`, `Asleep: ${v.slp} µA`, `Awake: ${v.awk} mA for ${v.on} s, once every ${v.per} s`,
    `Average: ${current(avg)}`, `On paper it lasts ${life}`,
  ].join('\r\n');
  $('send').href = `mailto:${EMAIL}?subject=${encodeURIComponent('Battery life')}&body=${encodeURIComponent(`${last}\r\n\r\nWhat it is:\r\nHow long it needs to last:\r\n`)}`;
}

$('form').addEventListener('input', awake(() => {
  for (const b of document.querySelectorAll('[data-set]')) b.setAttribute('aria-pressed', 'false');
  $('said').textContent = '';
  work();
}));
// Screen readers hear the answer when a field is finished, not on every key.
$('form').addEventListener('change', awake(() => {
  if (!$('error').textContent) $('heard').textContent = `On paper, it lasts ${$('life').textContent}.`;
}));
$('form').addEventListener('submit', (e) => e.preventDefault());

for (const b of document.querySelectorAll('[data-set]')) {
  b.addEventListener('click', awake(() => {
    const values = b.dataset.set.split(',');
    Object.keys(FIELDS).forEach((id, i) => { $(id).value = values[i]; });
    for (const o of document.querySelectorAll('[data-set]')) o.setAttribute('aria-pressed', String(o === b));
    $('said').textContent = '';
    work();
    $('heard').textContent = `On paper, it lasts ${$('life').textContent}.`;
  }));
}

$('copy').addEventListener('click', awake(async () => {
  try {
    await navigator.clipboard.writeText(last);
    $('said').textContent = `Copied. Paste it into an email to ${EMAIL}.`;
  } catch {
    $('said').textContent = `Your browser did not allow copying. Please type the numbers into an email to ${EMAIL}.`;
  }
}));

const measure = awake(() => {
  const px = document.documentElement.clientWidth * PROBE;
  $('true-width').textContent = px < 1.5 ? 'one pixel' : `${Math.round(px)} pixels`;
});
addEventListener('resize', measure);

const time = (s) => (s < 90 ? `${Math.round(s)} seconds` : `${Math.round(s / 60)} minutes`);
new IntersectionObserver(awake((entries) => {
  if (!entries[0].isIntersecting) return;
  const open = performance.now() / 1000;
  $('slept').textContent = `You have had this page open for ${time(open)}. Its own code has been awake for ${(worked / 1000).toFixed(3)} seconds of that. It has no animation loop, no timers and no tracking.`;
})).observe(document.querySelector('.end'));

awake(work)();
measure();
