/* Waybar (desktop only, >= 769px).
   - moves the existing theme applet, restart button, clock applet and the Hobbies Easter egg into the bar on desktop and
     back to their taskbar spots on phones (same nodes, so their listeners and ids keep working)
   - sizes the chips from the collapsed Hyprland Notch (read only, the Notch is never changed)
   - theme name, contrast, network, battery and the open-windows icons (static) */
(function () {
  'use strict';
  var bar = document.getElementById('waybar');
  if (!bar) return;

  var root = document.documentElement;
  var mq = window.matchMedia('(min-width: 769px)');
  function $(id) { return document.getElementById(id); }
  function onMq(fn) { mq.addEventListener ? mq.addEventListener('change', fn) : mq.addListener(fn); }

  /* ---------- 1) relocate existing applets ---------- */
  var moves = [];
  function register(node, slotName) {
    var slot = bar.querySelector('[data-wb-slot="' + slotName + '"]');
    if (!node || !slot || !node.parentNode) return;
    var marker = document.createComment('waybar-home:' + slotName);
    node.parentNode.insertBefore(marker, node);
    moves.push({ node: node, slot: slot, marker: marker });
  }
  function place() {
    var desktop = mq.matches;
    moves.forEach(function (m) {
      if (desktop) {
        if (m.node.parentNode !== m.slot) m.slot.appendChild(m.node);
      } else if (m.node.parentNode === m.slot && m.marker.parentNode) {
        m.marker.parentNode.insertBefore(m.node, m.marker.nextSibling);
      }
    });
  }

  /* ---------- 2) Notch-matched height (collapsed state only) ---------- */
  var island = $('dyn-island');
  var measureTimer = 0, lastSig = '';
  function measure() {
    if (!mq.matches || !island) return;
    var st = island.getAttribute('data-state');
    if (st && st !== 'collapsed') return;
    /* never measure mid-transition: the Notch reports in-between sizes while it grows or shrinks, and those
       would move the chips and (through --wb-bottom / --desk-top) the Conky widgets. Retry once it has settled. */
    if (island.getAnimations && island.getAnimations().length) { measureSoon(120); return; }
    var h = island.offsetHeight, w = island.offsetWidth;
    if (!h || !w) return;                       /* hidden: keep the defaults */
    var top = Math.max(0, island.offsetTop || 0);
    var sig = h + '|' + top + '|' + w;
    if (sig === lastSig) return;                /* unchanged: write nothing, so nothing can reflow */
    lastSig = sig;
    root.style.setProperty('--wb-h', h + 'px');
    root.style.setProperty('--wb-top', top + 'px');
    root.style.setProperty('--wb-notch-w', (w + 16) + 'px');
    bar.classList.toggle('wb-flush', top < 2);
  }
  function measureSoon(ms) { clearTimeout(measureTimer); measureTimer = setTimeout(measure, ms || 0); }

  /* ---------- 3) theme name ---------- */
  var themeBtn = $('panel-theme-btn');
  var themeLabel = null;
  function themeName() {
    var a = document.querySelector('.theme-dot.active .tname');
    return a ? a.textContent.trim() : '';
  }
  function updateTheme() { if (themeLabel) themeLabel.textContent = themeName() || 'Theme'; }

  /* ---------- 4) contrast ---------- */
  var KEY = 'site-contrast';
  var range = $('wb-contrast');
  function readContrast() {
    try { var v = parseInt(localStorage.getItem(KEY), 10); if (v >= 70 && v <= 130) return v; } catch (e) { }
    return 100;
  }
  function applyContrast(v, save) {
    var on = v !== 100 && mq.matches;           /* desktop only */
    root.style.setProperty('--ui-contrast', String(v / 100));
    root.classList.toggle('wb-contrast-on', on);
    if (range) { range.value = v; range.setAttribute('aria-valuetext', v + '%'); range.title = 'Contrast ' + v + '% (double-click or press Reset for 100%)'; }
    if (save) { try { v === 100 ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, String(v)); } catch (e) { } }
  }

  /* ---------- 5) network + battery ---------- */
  var net = $('wb-net');
  function updateNet() {
    if (!net) return;
    var on = navigator.onLine !== false;
    net.classList.toggle('is-offline', !on);
    net.querySelector('i').className = on ? 'fa-solid fa-wifi' : 'fa-solid fa-circle-exclamation';
    net.title = on ? 'Online' : 'Offline';
    net.setAttribute('aria-label', on ? 'Online' : 'Offline');
  }
  var bat = $('wb-bat');
  function updateBat(b) {
    if (!bat) return;
    var lvl = b ? b.level : 0.75;               /* no Battery API: show a three-quarters battery */
    var charging = b ? b.charging : false;
    var icon = lvl > 0.87 ? 'full' : lvl > 0.62 ? 'three-quarters' : lvl > 0.37 ? 'half' : lvl > 0.12 ? 'quarter' : 'empty';
    bat.querySelector('.wb-bat-ico').className = 'wb-bat-ico fa-solid fa-battery-' + icon;
    bat.title = charging ? 'Charging' : 'On battery';
  }

  /* ---------- 6) open-windows icons (static) ---------- */
  var winBox = $('wb-windows');
  var apps = $('taskbar-apps');
  var PAL = ['--pal-blue', '--pal-orange', '--pal-green', '--pal-purple', '--pal-cyan', '--pal-yellow', '--pal-red'];
  var assigned = {}, nextColor = 0, MAX_ICONS = 6, winRaf = 0, winSig = null;
  function nameOf(it) {
    var l = it.querySelector('.taskbar-label');
    return ((l && l.textContent) || it.getAttribute('aria-label') || it.getAttribute('title') || it.textContent || '').trim();
  }
  function keyOf(it) {
    return it.getAttribute('data-app') || it.getAttribute('data-id') || it.getAttribute('data-window') || nameOf(it);
  }
  function renderWindows() {
    winRaf = 0;
    if (!winBox) return;
    var items = apps ? apps.querySelectorAll('.taskbar-item') : [];
    var keys = Array.prototype.map.call(items, function (it) { return keyOf(it) + '|' + (it.querySelector('i') ? it.querySelector('i').className : ''); });
    var sig = keys.join(',');
    if (sig !== winSig) {                           /* window set changed: rebuild the icons */
      winSig = sig;
      while (winBox.firstChild) winBox.removeChild(winBox.firstChild);
      if (!items.length) {
        var e = document.createElement('span');
        e.className = 'wb-win-empty';
        e.textContent = 'No active windows';
        winBox.appendChild(e);
      }
      Array.prototype.forEach.call(items, function (it, i) {
        var k = keyOf(it);
        if (!(k in assigned)) assigned[k] = nextColor++ % PAL.length;   /* first seven apps get seven different colours */
        if (i >= MAX_ICONS) return;
        var src = it.querySelector('i');
        var s = document.createElement('span');
        s.className = 'wb-win';
        s.style.setProperty('--wb-c', 'var(' + PAL[assigned[k]] + ')');
        var ic = document.createElement('i');
        ic.className = src ? src.className : 'fa-solid fa-window-maximize';
        ic.setAttribute('aria-hidden', 'true');
        s.appendChild(ic);
        winBox.appendChild(s);
      });
      if (items.length > MAX_ICONS) {
        var more = document.createElement('span');
        more.className = 'wb-win-more';
        more.textContent = '+' + (items.length - MAX_ICONS);
        winBox.appendChild(more);
      }
    }
    var names = Array.prototype.map.call(items, nameOf);
    winBox.setAttribute('aria-label', items.length ? 'Active windows: ' + names.join(', ') : 'No active windows');
  }
  function renderSoon() { if (!winRaf) winRaf = requestAnimationFrame(renderWindows); }

  /* ---------- 7) Toolbox lives on the bottom taskbar only ----------
     toolbox.js builds its own applet; if it (or anything with "toolbox" in its id / class) ends up inside the bar,
     put the same node back in the taskbar's left group, after the theme slot's home. Moving keeps its listeners. */
  var homing = false;
  function homeToolbox() {
    if (homing) return;
    var left = document.querySelector('.top-panel.taskbar .panel-left');
    if (!left) return;
    var found = bar.querySelectorAll('[id*="toolbox" i], [class*="toolbox" i]');
    if (!found.length) return;
    homing = true;
    Array.prototype.forEach.call(found, function (el) {
      var node = el.closest('.panel-menu') || el;
      if (node === bar || !bar.contains(node) || node.parentNode === left) return;
      var m = moves.filter(function (x) { return x.marker.parentNode === left; })[0];
      left.insertBefore(node, m ? m.marker.nextSibling : left.firstChild);
    });
    homing = false;
  }

  /* ---------- init (after the other scripts' DOMContentLoaded handlers) ---------- */
  function init() {
    register(themeBtn && themeBtn.closest('.panel-menu'), 'theme');
    register($('panel-restart-btn'), 'restart');
    var clock = $('wb-clock');
    register(clock && clock.closest('.panel-menu'), 'clock');
    var hobbies = $('panel-hobbies-btn');
    register(hobbies && hobbies.closest('.panel-menu'), 'hobbies');
    place();
    homeToolbox();
    new MutationObserver(homeToolbox).observe(bar, { childList: true, subtree: true });
    window.addEventListener('load', homeToolbox);

    if (themeBtn) {
      themeLabel = document.createElement('span');
      themeLabel.className = 'wb-theme-name';
      themeBtn.appendChild(themeLabel);
      updateTheme();
      new MutationObserver(updateTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      var pop = $('panel-theme-pop');
      if (pop) new MutationObserver(updateTheme).observe(pop, { subtree: true, attributes: true, attributeFilter: ['class', 'aria-pressed'] });
    }

    if (range) {
      applyContrast(readContrast(), false);
      range.addEventListener('input', function () { applyContrast(parseInt(range.value, 10), true); });
      range.addEventListener('dblclick', function () { applyContrast(100, true); });
      var reset = $('wb-contrast-reset');
      if (reset) reset.addEventListener('click', function () { applyContrast(100, true); });
    }

    updateNet();
    window.addEventListener('online', updateNet);
    window.addEventListener('offline', updateNet);

    updateBat(null);
    if (navigator.getBattery) {
      navigator.getBattery().then(function (b) {
        var u = function () { updateBat(b); };
        u();
        ['chargingchange', 'levelchange'].forEach(function (t) { b.addEventListener(t, u); });
      }).catch(function () { });
    }

    renderWindows();
    if (apps) new MutationObserver(renderSoon).observe(apps, { childList: true, subtree: true });

    measure();
    window.addEventListener('resize', function () { measureSoon(60); renderSoon(); });
    window.addEventListener('load', function () { measureSoon(0); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measureSoon(0); });
    if (island) {
      new MutationObserver(function () { measureSoon(600); }).observe(island, { attributes: true, attributeFilter: ['data-state'] });
      /* no ResizeObserver: it fired on every frame of the collapse and re-measured the half-shrunk Notch */
      island.addEventListener('transitionend', function (e) { if (e.target === island) measureSoon(60); });
    }
    onMq(function () { place(); applyContrast(readContrast(), false); measureSoon(0); });
  }

  if (document.readyState === 'complete') init();
  else document.addEventListener('DOMContentLoaded', init);
})();