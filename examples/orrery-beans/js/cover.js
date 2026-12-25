/* Turns the cover. Without this script the cover shows Good Mother Stallard and the other beans are plain links to their stories. */
(function () {
  'use strict';
  var cover = document.querySelector('[data-cover]'); if (!cover) return;
  var planets = Array.prototype.slice.call(cover.querySelectorAll('.planet'));
  var stars = Array.prototype.slice.call(cover.querySelectorAll('[data-star]'));
  var n = planets.length, turn = 0;
  var mod = function (a) { return ((a % n) + n) % n; };

  planets.forEach(function (li, i) {
    var link = li.querySelector('a'), b = document.createElement('button');
    b.type = 'button'; while (link.firstChild) b.appendChild(link.firstChild); link.replaceWith(b);
    b.addEventListener('click', function () { go(turn + mod(i - turn)); });
  });
  function go(t) {
    turn = t; var now = mod(t);
    planets.forEach(function (li, i) {
      var u = i - turn, slot = mod(u), lap = Math.floor(u / n), star = slot === 0;
      li.style.setProperty('--a', 'calc(var(--a' + slot + ') + ' + lap + ' * var(--lap))');
      li.style.setProperty('--r', star ? 0 : 1);
      li.style.setProperty('--s', star ? 1 : 'var(--small)');
      li.classList.toggle('is-star', star);
      var b = li.firstElementChild; b.setAttribute('aria-pressed', star); 
    });
    var id = planets[now].dataset.bean; cover.dataset.star = id;
    stars.forEach(function (s) { s.hidden = s.dataset.star !== id; });
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--color-paper-' + id).trim();
  }
  go(0);

  /* The small beans start as small files. Fetch each large one once the page is up, or at once if it is chosen. */
  function sharpen(img) { var full = img.dataset.full; if (!full) return; delete img.dataset.full; var big = new Image(); big.src = full; big.decode().then(function () { img.src = full; }, function () {}); }
  planets.forEach(function (li) { li.firstElementChild.addEventListener('click', function () { sharpen(li.querySelector('img')); }); });
  window.addEventListener('load', function () { if (!(navigator.connection && navigator.connection.saveData)) setTimeout(function () { planets.forEach(function (li) { sharpen(li.querySelector('img')); }); }, 800); });
})();
