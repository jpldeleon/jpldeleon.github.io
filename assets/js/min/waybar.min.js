/* Waybar (desktop only, >= 769px).
   - moves the existing theme applet, restart button, clock applet and the Hobbies Easter egg into the bar on desktop and
     back to their taskbar spots on phones (same nodes, so their listeners and ids keep working)
   - sizes the chips from the collapsed Hyprland Notch (read only, the Notch is never changed)
   - theme name, contrast, network, battery and the open-windows icons (static)
   - Android layout: the same open-windows chip is moved into the phone top bar (#adr-top .adr-wb-l, built by lineageos.js),
     shows up to 2 icons + "+N", and marks the window that is open as a sheet. Desktop behaviour is unchanged. */
(function () {
  'use strict';
  var bar = document.getElementById('waybar');
  if (!bar) return;

  var root = document.documentElement;
  var mq = window.matchMedia('(min-width: 769px)');
  function $(id) { return document.getElementById(id); }
  function onMq(fn) { mq.addEventListener ? mq.addEventListener('change', fn) : mq.addListener(fn); }

  /* ANDROID MODE: must stay identical to ANDROID_MQ in app.js, top-notch.js and the query at the top of lineageos.min.css */
  var ANDROID_MQ = '(max-width: 768px), (hover: none) and (pointer: coarse) and (orientation: portrait) and (max-width: 1100px), (hover: none) and (pointer: coarse) and (max-height: 500px)';
  var droid = window.matchMedia(ANDROID_MQ);
  function onDroid(fn) { droid.addEventListener ? droid.addEventListener('change', fn) : droid.addListener(fn); }
  /* the Waybar belongs to the desktop shell only: a portrait touch tablet wider than 768px gets the Android shell, so it is not "desktop" here */
  function desk() { return mq.matches && !droid.matches; }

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
    var desktop = desk();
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
    if (!desk() || !island) return;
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
    var on = v !== 100 && desk();               /* desktop only */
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
  var assigned = {}, nextColor = 0, winRaf = 0, winSig = null;
  function maxIcons() { return droid.matches ? 2 : 6; }       /* the phone pill is narrow: 2 icons, then "+N" */
  /* Android: the window that is open as a sheet (the others are folded into bubbles) */
  function activeKey() {
    var w = document.querySelector('.wm-window.adr-sheet:not(.adr-bubbled):not(.is-minimized)');
    return w ? (w.getAttribute('data-wm-app') || '') : '';
  }
  function nameOf(it) {
    var l = it.querySelector('.taskbar-label');
    return ((l && l.textContent) || it.getAttribute('aria-label') || it.getAttribute('title') || it.textContent || '').trim();
  }
  function keyOf(it) {
    return it.getAttribute('data-app') || it.getAttribute('data-id') || it.getAttribute('data-window') || nameOf(it);
  }
  /* desktop: the active window's title, scrolling only when it does not fit */
  var shown = null;
  function renderTitle() {
    var qm = document.querySelector('.qm-overlay:not(.is-minimized) .qm-window');
    var w = qm || document.querySelector(droid.matches ? '.wm-window.adr-sheet:not(.adr-bubbled):not(.is-minimized)' : '.wm-window.is-focused:not(.is-minimized)');
    var el = w && w.querySelector('.wm-title');
    var text = el ? el.textContent.trim() : 'No active windows';
    var key = text + '|' + winBox.clientWidth;
    if (key === shown && winBox.querySelector('.wb-title')) return;
    shown = key; winSig = null;
    winBox.innerHTML = '<span class="wb-title"><span></span></span>';
    var box = winBox.firstChild, s = box.firstChild;
    s.textContent = winBox.title = text;
    winBox.setAttribute('aria-label', el ? 'Active window: ' + text : text);
    var d = box.scrollWidth - box.clientWidth;
    if (d <= 0 || !s.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    box.classList.add('is-scrolling');
    var move = d / 30 * 1000, total = move + 3000, end = 'translateX(' + -d + 'px)';
    s.animate([{ transform: 'none' }, { transform: 'none', offset: 1500 / total }, { transform: end, offset: (1500 + move) / total }, { transform: end }],
      { duration: total, iterations: Infinity });
  }

  function renderWindows() {
    winRaf = 0;
    if (!winBox) return;
    if (!droid.matches || tablet.matches) return renderTitle();
    var items = apps ? apps.querySelectorAll('.taskbar-item') : [];
    var keys = Array.prototype.map.call(items, function (it) { return keyOf(it) + '|' + (it.querySelector('i') ? it.querySelector('i').className : ''); });
    var MAX_ICONS = maxIcons();
    var sig = keys.join(',') + '#' + MAX_ICONS;
    if (sig !== winSig) {                           /* window set changed: rebuild the icons */
      winSig = sig;
      while (winBox.firstChild) winBox.removeChild(winBox.firstChild);
      if (!items.length) {
        var e = document.createElement('span');
        e.className = 'wb-win-empty';
        if (droid.matches) {                            /* too narrow for the sentence: a dimmed window icon, same meaning */
          var ei = document.createElement('i');
          ei.className = 'fa-solid fa-window-maximize';
          ei.setAttribute('aria-hidden', 'true');
          e.appendChild(ei);
        } else e.textContent = 'No active windows';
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
        s.setAttribute('data-k', k);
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

    /* Android only: light the window that is open, dim the rest, and name it in the tooltip */
    var act = droid.matches ? activeKey() : '', actName = '';
    Array.prototype.forEach.call(winBox.querySelectorAll('.wb-win'), function (w) {
      var on = !!act && w.getAttribute('data-k') === act;
      w.classList.toggle('is-active', on);
    });
    Array.prototype.forEach.call(items, function (it) { if (act && keyOf(it) === act) actName = nameOf(it); });
    winBox.classList.toggle('has-active', !!actName);
    if (droid.matches) winBox.title = actName || (items.length ? names.join(', ') : 'No active windows');
    else winBox.removeAttribute('title');
  }
  function renderSoon() { if (!winRaf) winRaf = requestAnimationFrame(renderWindows); }

  /* ---------- 6b) Android: the same chip moves into the phone top bar ----------
     lineageos.js builds #adr-top (with .adr-wb-l) on every layout and only shows it on phones. The chip keeps its node, id and
     renderer, and goes back to its spot in the desktop bar (marker comment) when the layout changes. */
  var winHome = null;
  /* tablets (Android shell, wide and tall enough) show the pill in the phone top bar; phones do not */
  var tablet = window.matchMedia('(min-width:600px) and (min-height:600px)');
  function placeWindows() {
    if (!winBox || !winHome || !winHome.parentNode) return;
    var bar = droid.matches && tablet.matches && document.querySelector('#adr-top .adr-wb-l');
    if (bar) { if (winBox.parentNode !== bar) bar.appendChild(winBox); }
    else if (winBox.parentNode !== winHome.parentNode) winHome.parentNode.insertBefore(winBox, winHome.nextSibling);
    winBox.classList.toggle('adr-pill', !!bar);
  }

  /* ---------- init (after the other scripts' DOMContentLoaded handlers) ---------- */
  function init() {
    register(themeBtn && themeBtn.closest('.panel-menu'), 'theme');
    register($('panel-restart-btn'), 'restart');
    var clock = $('wb-clock');
    register(clock && clock.closest('.panel-menu'), 'clock');
    place();

    if (themeBtn) {
      themeLabel = document.createElement('span');
      themeLabel.className = 'wb-theme-name';
      themeBtn.appendChild(themeLabel);
      updateTheme();
      new MutationObserver(updateTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      var pop = $('panel-theme-pop');
      if (pop) new MutationObserver(updateTheme).observe(pop, { subtree: true, attributes: true, attributeFilter: ['class', 'aria-pressed'] });
    }

    var minAll = $('wb-minall');
    if (minAll) minAll.addEventListener('click', function () {
      if (window.WindowManager) window.WindowManager.minimizeAll();
      Array.prototype.forEach.call(document.querySelectorAll('.qm-overlay:not(.is-minimized) .qm-min'), function (b) { b.click(); });
    });
    ['wm:change', 'click'].forEach(function (t) { document.addEventListener(t, function () { setTimeout(renderSoon, 60); }); });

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

    if (winBox && winBox.parentNode) {
      winHome = document.createComment('waybar-home:windows');
      winBox.parentNode.insertBefore(winHome, winBox);
    }
    placeWindows();
    renderWindows();
    if (apps) new MutationObserver(renderSoon).observe(apps, { childList: true, subtree: true });
    var replace = function () { placeWindows(); winSig = shown = null; renderSoon(); };
    onDroid(replace);
    if (tablet.addEventListener) tablet.addEventListener('change', replace);
    window.addEventListener('load', replace);

    measure();
    window.addEventListener('resize', function () { measureSoon(60); renderSoon(); });
    window.addEventListener('load', function () { measureSoon(0); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measureSoon(0); });
    if (island) {
      new MutationObserver(function () { measureSoon(600); }).observe(island, { attributes: true, attributeFilter: ['data-state'] });
      /* no ResizeObserver: it fired on every frame of the collapse and re-measured the half-shrunk Notch */
      island.addEventListener('transitionend', function (e) { if (e.target === island) measureSoon(60); });
    }
    var relayout = function () { place(); applyContrast(readContrast(), false); measureSoon(0); };
    onMq(relayout);
    onDroid(relayout);
  }

  if (document.readyState === 'complete') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
;/* Static wavy progress for the contrast slider; the native range input still does all the work */
(() => {
  const input = document.getElementById('wb-contrast');
  if (!input) return;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  const rest = document.createElementNS(NS, 'path'), wave = document.createElementNS(NS, 'path');
  svg.setAttribute('class', 'wb-wave'); svg.setAttribute('aria-hidden', 'true');
  rest.style.stroke = 'color-mix(in srgb, var(--default-color) 30%, transparent)';
  wave.style.stroke = 'var(--accent-color)';
  svg.append(rest, wave); input.before(svg);
  const draw = () => {
    const w = input.offsetWidth, h = 12;
    if (!w) return;
    Object.assign(svg.style, { left: input.offsetLeft + 'px', top: input.offsetTop + (input.offsetHeight - h) / 2 + 'px', width: w + 'px', height: h + 'px' });
    const end = 5 + (input.value - input.min) / (input.max - input.min) * (w - 10);
    let d = '';
    for (let x = 0; x <= end; x += 1.5) d += (x ? 'L' : 'M') + x + ' ' + (h / 2 + Math.sin(x / 2.6) * 2.4 * Math.min(1, x / 6, (end - x) / 6)).toFixed(2);
    wave.setAttribute('d', d);
    rest.setAttribute('d', `M${end} ${h / 2}H${w}`);
  };
  input.addEventListener('input', draw);
  document.getElementById('wb-contrast-reset')?.addEventListener('click', () => setTimeout(draw));
  new ResizeObserver(draw).observe(input);
  addEventListener('load', draw);
})();
