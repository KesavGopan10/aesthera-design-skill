/* Orrery Beans: the basket. No libraries. Prices are held in pence.
   To take real payments, set window.ORRERY_CHECKOUT = function (order) { ... } before this file loads.
   It receives { lines: [{ id, name, qty, each, cost }], subtotal, postage, total } (all money in pence). */
(function () {
  'use strict';
  var PACKET = 450, POSTAGE = 300, MOST = 99, KEY = 'orrery-basket-v1';
  var BEANS = [
    { id: 'stallard', name: 'Good Mother Stallard' },
    { id: 'crimson', name: 'Crimson-Flowered' },
    { id: 'martock', name: 'Martock' },
    { id: 'trail', name: 'Cherokee Trail of Tears' },
    { id: 'brighstone', name: 'Brighstone' },
    { id: 'fortune', name: 'Mrs Fortune’s' }
  ];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (p) { return '£' + (p / 100).toFixed(2); };
  var clamp = function (n) { n = Math.floor(Number(n)); return isFinite(n) ? Math.min(MOST, Math.max(0, n)) : 0; };
  var basket = {};

  function load() {
    var raw = {}; basket = {};
    try { raw = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* private mode or damaged data: start empty */ }
    BEANS.forEach(function (b) { var q = clamp(raw[b.id]); if (q) basket[b.id] = q; });
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(basket)); } catch (e) { /* the basket still works for this visit */ } }
  function order() {
    var lines = BEANS.filter(function (b) { return basket[b.id]; }).map(function (b) {
      return { id: b.id, name: b.name, qty: basket[b.id], each: PACKET, cost: basket[b.id] * PACKET };
    });
    var subtotal = lines.reduce(function (n, l) { return n + l.cost; }, 0);
    var postage = lines.length ? POSTAGE : 0;
    return { lines: lines, count: lines.reduce(function (n, l) { return n + l.qty; }, 0), subtotal: subtotal, postage: postage, total: subtotal + postage };
  }
  function set(id, qty) { qty = clamp(qty); if (qty) basket[id] = qty; else delete basket[id]; save(); draw(); }
  function add(id, n, button) {
    set(id, (basket[id] || 0) + n);
    var o = order(), name = BEANS.filter(function (b) { return b.id === id; })[0].name;
    said.textContent = name + ' added. ' + o.count + (o.count === 1 ? ' packet' : ' packets') + ' in your basket, ' + money(o.total) + ' with postage.';
    if (button && !button.dataset.was) { button.dataset.was = button.textContent; button.style.minWidth = button.offsetWidth + 'px'; button.textContent = 'Added'; setTimeout(function () { button.textContent = button.dataset.was; delete button.dataset.was; button.style.minWidth = ''; if (button.onrestore) button.onrestore(); }, 1100); }
    var l = $('.basket-link'); if (l) { l.classList.remove('bump'); void l.offsetWidth; l.classList.add('bump'); }
  }

  /* A number box with a minus and a plus. min is 0 in the order form, 1 on the product page. */
  function stepper(label, min, get, put) {
    var el = document.createElement('div'); el.className = 'stepper';
    el.innerHTML = '<button type="button" data-less>−</button><input type="number" inputmode="numeric" max="' + MOST + '"><button type="button" data-extra>+</button>';
    var less = $('[data-less]', el), more = $('[data-extra]', el), box = $('input', el);
    box.min = min; box.setAttribute('aria-label', 'Packets of ' + label);
    less.setAttribute('aria-label', 'One packet fewer of ' + label); more.setAttribute('aria-label', 'One packet more of ' + label);
    less.onclick = function () { put(Math.max(min, get() - 1)); }; more.onclick = function () { put(Math.min(MOST, get() + 1)); };
    box.onchange = function () { put(Math.max(min, clamp(box.value))); el.refresh(); };
    box.onfocus = function () { box.select(); };
    el.refresh = function () { var q = get(); box.value = q; less.disabled = q <= min; more.disabled = q >= MOST; };
    el.refresh(); return el;
  }

  var said = document.createElement('p'); said.className = 'said'; said.setAttribute('role', 'status'); document.body.appendChild(said);

  /* ---- the panel ---- */
  var panel = document.createElement('dialog'); panel.className = 'basket'; panel.setAttribute('aria-labelledby', 'basket-h');
  panel.innerHTML = '<div class="basket-head"><h2 id="basket-h" tabindex="-1">Your basket</h2><button type="button" class="basket-shut">Close</button></div>' +
    '<div class="basket-body"></div><div class="sum"><dl><div><dt>Packets</dt><dd data-subtotal></dd></div><div><dt>Postage, whole order</dt><dd data-postage></dd></div>' +
    '<div class="total"><dt>Total</dt><dd data-total></dd></div></dl><button class="btn btn-wide" type="button" data-checkout>Go to payment</button><p class="pay-note" data-pay-note role="status"></p></div>';
  document.body.appendChild(panel);
  $('.basket-shut', panel).onclick = function () { panel.close(); };
  panel.addEventListener('click', function (e) { if (e.target === panel) panel.close(); });
  function drawPanel(o) {
    var body = $('.basket-body', panel), ids = o.lines.map(function (l) { return l.id; }).join();
    if (body.dataset.ids !== ids) {
      body.dataset.ids = ids; body.textContent = '';
      if (!o.lines.length) { body.innerHTML = '<p class="basket-empty">Nothing in it yet. Every packet is £4.50, and postage is £3 for the whole order.</p>'; }
      o.lines.forEach(function (l) {
        var row = document.createElement('div'); row.className = 'basket-line'; row.dataset.id = l.id;
        row.innerHTML = '<div class="pic" style="background:var(--color-paper-' + l.id + ')"><img src="img/' + l.id + '-s.webp" width="300" height="225" alt=""></div><h3></h3><span class="cost"></span>';
        $('h3', row).textContent = l.name;
        row.appendChild(stepper(l.name, 1, function () { return basket[l.id] || 1; }, function (q) { set(l.id, q); }));
        var gone = document.createElement('button'); gone.type = 'button'; gone.className = 'gone'; gone.textContent = 'Remove'; gone.setAttribute('aria-label', 'Remove ' + l.name);
        gone.onclick = function () { set(l.id, 0); $('#basket-h').focus(); };
        row.appendChild(gone); body.appendChild(row);
      });
    }
    o.lines.forEach(function (l) { var row = $('[data-id="' + l.id + '"]', body); $('.cost', row).textContent = money(l.cost); $('.stepper', row).refresh(); });
  }

  /* ---- everything that shows a number ---- */
  function draw() {
    var o = order();
    $$('[data-basket-count]').forEach(function (e) { e.textContent = o.count; });
    $$('[data-basket-open]').forEach(function (e) { e.setAttribute('aria-label', 'Basket, ' + o.count + (o.count === 1 ? ' packet' : ' packets')); });
    $$('[data-subtotal]').forEach(function (e) { e.textContent = money(o.subtotal); });
    $$('[data-postage]').forEach(function (e) { e.textContent = money(o.postage); });
    $$('[data-total]').forEach(function (e) { e.textContent = money(o.total); });
    $$('[data-checkout]').forEach(function (e) { e.disabled = !o.count; e.textContent = o.count ? 'Go to payment, ' + money(o.total) : 'Go to payment'; });
    $$('[data-pay-note]').forEach(function (e) { e.textContent = ''; });
    $$('[data-line]').forEach(function (e) { var q = basket[e.dataset.line] || 0; e.textContent = money(q * PACKET); e.closest('tr').classList.toggle('has-some', q > 0); });
    $$('[data-step] .stepper').forEach(function (e) { e.refresh(); });
    $$('[data-in-basket]').forEach(function (e) {
      var q = basket[e.dataset.inBasket] || 0; if (e.dataset.q === String(q)) return; e.dataset.q = q; e.textContent = '';
      if (q) { e.append(q + ' in your basket. '); var a = document.createElement('a'); a.href = 'index.html#order-form'; a.textContent = 'See basket'; a.onclick = open; e.append(a); }
    });
    drawPanel(o);
  }
  function open(e) { if (!panel.showModal) return; e.preventDefault(); if (!panel.open) { panel.showModal(); $('#basket-h').focus(); } }
  function checkout() {
    var o = order(); if (!o.count) return;
    if (typeof window.ORRERY_CHECKOUT === 'function') return window.ORRERY_CHECKOUT(o);
    $$('[data-pay-note]').forEach(function (n) { n.textContent = 'Payment is not connected yet, so nothing has been charged. Your basket is saved on this device.'; });
  }

  load();
  $$('[data-step]').forEach(function (cell) {
    var id = cell.dataset.step, name = BEANS.filter(function (b) { return b.id === id; })[0].name;
    cell.appendChild(stepper(name, 0, function () { return basket[id] || 0; }, function (q) { set(id, q); }));
  });
  $$('[data-order-form]').forEach(function (f) { f.onsubmit = function (e) { e.preventDefault(); }; });
  $$('[data-add]').forEach(function (b) { b.addEventListener('click', function () { add(b.dataset.add, 1, b); }); });
  $$('[data-basket-open]').forEach(function (b) { b.addEventListener('click', open); });
  $$('[data-checkout]').forEach(function (b) { b.addEventListener('click', checkout); });
  $$('[data-till]').forEach(function (f) {
    var id = f.dataset.till, n = 1, go = $('[data-till-add]', f), step;
    var show = function () { if (go.dataset.was) return; go.textContent = 'Add ' + (n === 1 ? 'to basket' : n + ' to basket') + ', ' + money(n * PACKET); };
    step = stepper('Good Mother Stallard to add', 1, function () { return n; }, function (q) { n = q; step.refresh(); show(); });
    $('[data-qty]', f).appendChild(step); show();
    go.onrestore = show; f.onsubmit = function (e) { e.preventDefault(); add(id, n, go); };
    var dock = $('[data-dock]');
    if (dock && 'IntersectionObserver' in window) new IntersectionObserver(function (en) { dock.hidden = en[0].isIntersecting || en[0].boundingClientRect.top > 0; }).observe(f);
  });
  window.addEventListener('storage', function (e) { if (e.key === KEY) { load(); draw(); } });
  draw();

  /* The arm on the year dial points at today. */
  var arm = $('[data-arm]');
  if (arm) {
    var now = new Date(), m = now.getMonth(), days = new Date(now.getFullYear(), m + 1, 0).getDate();
    arm.setAttribute('transform', 'rotate(' + ((m + (now.getDate() - 0.5) / days) * 30).toFixed(1) + ' 250 250)');
    $$('.dial [data-m]').forEach(function (t) { t.classList.toggle('is-now', Number(t.dataset.m) === m); });
    var say = ['too early to sow. Order now, start in April', 'too early to sow. Order now, start in April', 'nearly time. Get the pots ready for April', 'sow indoors now', 'sow indoors now, or outside at the end of the month', 'last chance to sow outside, in the first half of the month', 'too late to sow this year. Order for next spring', 'too late to sow this year. Order for next spring', 'too late to sow this year. Order for next spring', 'time to bring pods in. Order for next spring', 'time to eat, and to save some. Order for next spring', 'too early to sow. Order now, start in April'];
    $('[data-dial-note]').textContent = 'The maroon arm is today: ' + say[m] + '.';
  }
})();
