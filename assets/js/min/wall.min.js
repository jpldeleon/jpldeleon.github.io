/* "John Off the Wall" applet: category navigation (pills + icons), in-place expand / collapse,
   system indicators, and open/close from the Waybar Debian button. */
(function () {
  'use strict';
  var root = document.getElementById('dotfiles');
  if (!root || root.dataset.dfReady) return;
  root.dataset.dfReady = '1';

  var tabs = Array.prototype.slice.call(root.querySelectorAll('.df-file'));
  var panes = Array.prototype.slice.call(root.querySelectorAll('.df-pane'));
  var view = root.querySelector('.df-view');
  var rover = tabs[0] || null;   /* the tab that holds the tab stop */
  var active = null;             /* nothing is pinned: the applet starts collapsed */

  function nameOf(t) { return (t.getAttribute('aria-label') || t.textContent).trim(); }

  /* every pane gets its category name as a centred title (the name comes from the tab, so nothing is duplicated) */
  tabs.forEach(function (t) {
    var p = document.getElementById(t.getAttribute('aria-controls'));
    if (!p || p.querySelector('.df-title')) return;
    var h = document.createElement('h3');
    h.className = 'df-title';
    h.textContent = nameOf(t);
    p.insertBefore(h, p.firstChild);
  });

  function paint() {
    tabs.forEach(function (t) {
      t.setAttribute('aria-selected', t === active ? 'true' : 'false');
      t.tabIndex = t === rover ? 0 : -1;
    });
    if (active) {
      var id = active.getAttribute('aria-controls');
      panes.forEach(function (p) { p.hidden = p.id !== id; });   /* selecting another category replaces the content */
    }                                                            /* collapsing keeps the last pane for the animation; the hidden view hides it */
    if (view) view.classList.toggle('is-open', !!active);
  }

  function toggle(tab) {
    rover = tab;
    active = active === tab ? null : tab;   /* clicking the open category again collapses it */
    paint();
  }

  root.addEventListener('click', function (e) {
    var t = e.target.closest('.df-file');
    if (t) toggle(t);
  });
  root.addEventListener('keydown', function (e) {
    var t = e.target.closest('.df-file');
    if (!t) return;
    var i = tabs.indexOf(t);
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') i = (i + 1) % tabs.length;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') i = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = tabs.length - 1;
    else return;
    e.preventDefault();
    rover = tabs[i];
    paint();
    rover.focus({ preventScroll: true });   /* arrows move focus; Enter / Space opens or closes */
  });
  paint();

  /* ---------- system gauges (simulated) ----------
     Decorative desktop-widget readings: smooth, believable values that drift on their own. They are NOT measured
     from the machine. A real feed can still take over a gauge by calling window.HobStats.set('cpu' | 'ram' | 'disk', '42%', 42). */
  var NAMES = { cpu: 'CPU', ram: 'RAM', disk: 'Storage' };
  var external = {};
  function pctText(p) { return p > 0 && p < 1 ? '<1%' : Math.round(p) + '%'; }
  function setStat(name, text, pct) {
    var els = document.querySelectorAll('.hob-gauge[data-stat="' + name + '"]');   /* the desktop applet and the phone shade share the same readings */
    if (!els.length) return;
    var has = typeof pct === 'number' && isFinite(pct);
    var p = has ? Math.max(0, Math.min(100, pct)) : 0;
    var tip = NAMES[name] + ': ' + (has ? text : 'not available');   /* the value lives on the arc and in the tooltip, not as text on the ring */
    Array.prototype.forEach.call(els, function (el) {
      var arc = el.querySelector('.hob-arc');
      if (arc) arc.style.strokeDasharray = p + ' 100';
      el.classList.toggle('is-high', has && p >= 85);
      el.classList.toggle('is-warn', has && p >= 70 && p < 85);
      el.setAttribute('aria-label', tip);
      el.title = tip;
    });
  }
  window.HobStats = { refresh: function () { refreshStats(); }, set: function (name, text, pct) { external[name] = true; setStat(name, text, pct); } };

  var sim = { cpu: 24, ram: 54, disk: 61 };
  function drift(v, mean, pull, jitter, lo, hi) {
    v += (mean - v) * pull + (Math.random() - 0.5) * jitter;   /* wander, gently pulled back toward the mean */
    return Math.max(lo, Math.min(hi, v));
  }
  function refreshStats() {
    sim.cpu = drift(sim.cpu, 26, 0.12, 18, 4, 82);
    sim.ram = drift(sim.ram, 55, 0.05, 3, 38, 74);
    sim.disk = drift(sim.disk, 61, 0.02, 0.4, 56, 66);
    ['cpu', 'ram', 'disk'].forEach(function (k) {
      if (!external[k]) setStat(k, Math.round(sim[k]) + '%', sim[k]);
    });
  }
  refreshStats();
  setInterval(function () { if (!document.hidden) refreshStats(); }, 5000);   /* also drives the gauges in the phone shade */

  /* ---------- open: triple click / triple tap on any profile photo; close: button or Escape ---------- */
  var pop = document.getElementById('hobbies-popover');
  if (!pop || !pop.showModal) return;
  var PHOTO = '.sidebar-avatar, .di-photo, .rv-photo';
  var taps = 0, last = 0, lastPhoto = null;

  document.addEventListener('click', function (e) {
    var photo = e.target.closest(PHOTO);
    if (!photo) { taps = 0; return; }
    e.preventDefault();
    var now = Date.now();
    taps = photo === lastPhoto && now - last < 500 ? taps + 1 : 1;
    last = now;
    lastPhoto = photo;
    if (taps === 3) { taps = 0; openHobbies(); }
  }, true);
  pop.querySelector('.hob-close').addEventListener('click', function () { pop.close(); });

  function openHobbies() {
    if (pop.open) return;
    /* collapse the hero applet (it lives in the start menu), through the menu's own button */
    var menu = document.getElementById('app-menu'), btn = document.getElementById('taskbar-menu-btn');
    if (menu && btn && menu.classList.contains('open')) btn.click();
    pop.showModal();
    pop.focus();   /* showModal() focuses the close button; keep focus on the window itself (no ring) */
  }
  pop.tabIndex = -1;

  /* click / tap outside closes. A backdrop click targets the dialog itself, so compare with its box;
     the press must start outside too, so a drag that ends outside does not close it. */
  function outside(e) {
    var r = pop.getBoundingClientRect();
    return e.target === pop && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
  }
  var pressedOutside = false;
  pop.addEventListener('pointerdown', function (e) { pressedOutside = outside(e); });
  pop.addEventListener('click', function (e) {
    if (pressedOutside && outside(e)) pop.close();
    pressedOutside = false;
  });
})();