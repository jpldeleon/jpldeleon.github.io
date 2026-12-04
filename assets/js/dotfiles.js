/* Hobbies & Interests: category tabs (vertical) and open/close from the Waybar Easter egg. */
(function () {
  'use strict';
  var root = document.getElementById('dotfiles');
  if (!root || root.dataset.dfReady) return;
  root.dataset.dfReady = '1';

  var tabs = Array.prototype.slice.call(root.querySelectorAll('.df-file'));
  var panes = Array.prototype.slice.call(root.querySelectorAll('.df-pane'));
  var view = root.querySelector('.df-view');
  var tablist = root.querySelector('.df-files');

  function current() {
    return tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
  }

  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panes.forEach(function (p) { p.hidden = p.id !== tab.getAttribute('aria-controls'); });
    if (view) view.scrollTop = 0;
    if (tab.scrollIntoView) tab.scrollIntoView({ block: 'nearest' });
    if (focus) tab.focus({ preventScroll: true });
  }

  root.addEventListener('click', function (e) {
    var t = e.target.closest('.df-file');
    if (t) select(t, false);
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
    select(tabs[i], true);
  });

  /* ---------- open / close (independent of the clock and the other applets) ---------- */
  var btn = document.getElementById('panel-hobbies-btn');
  var pop = document.getElementById('hobbies-popover');
  if (!btn || !pop) return;

  function setOpen(open, focus) {
    pop.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!focus) return;
    if (open) { var t = current(); if (t) t.focus({ preventScroll: true }); }
    else btn.focus({ preventScroll: true });
  }
  btn.addEventListener('click', function (e) {
    /* detail 0 = opened from the keyboard: move focus into the applet; a mouse click leaves focus alone */
    setOpen(pop.hidden, e.detail === 0 && pop.hidden);
  });
  document.addEventListener('click', function (e) {
    if (pop.hidden || pop.contains(e.target) || btn.contains(e.target)) return;
    setOpen(false, false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !pop.hidden) { setOpen(false, true); }
  });
})();