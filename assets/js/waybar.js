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
    if (range) { range.value = v; range.style.setProperty('--p', (v - 70) / 0.6 + '%'); range.setAttribute('aria-valuetext', v + '%'); range.title = 'Contrast ' + v + '% (double-click for 100%)'; }
    var rs = $('wb-contrast-reset'); if (rs) rs.disabled = v === 100;
    if (save) { try { v === 100 ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, String(v)); } catch (e) { } }
  }

  /* ---------- 5) network + battery ---------- */
  function chip(el, icon, text, label) {
    el.innerHTML = '<i aria-hidden="true" class="' + icon + '"></i><span class="wb-val"></span>';
    el.lastChild.textContent = text;
    el.title = label;
    el.setAttribute('aria-label', label);
  }
  var bat = $('wb-bat');
  function updateBat(b) {
    if (!bat) return;
    bat.hidden = !b;                            /* no Battery API: show nothing rather than a made-up level */
    if (!b) return;
    var p = Math.round(b.level * 100);
    var icon = p > 87 ? 'full' : p > 62 ? 'three-quarters' : p > 37 ? 'half' : p > 12 ? 'quarter' : 'empty';
    chip(bat, 'wb-bat-ico fa-solid fa-battery-' + icon, p + '%', 'Battery ' + p + '%, ' + (b.charging ? 'charging' : 'on battery'));
    if (b.charging) bat.insertAdjacentHTML('beforeend', '<i aria-hidden="true" class="fa-solid fa-bolt"></i>');
    bat.setAttribute('data-level', b.charging ? 'charging' : p >= 50 ? 'high' : p >= 20 ? 'mid' : 'low');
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
    winBox.hidden = !el && !droid.matches;       /* desktop: no active window, no pill */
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
      if (reset) reset.addEventListener('click', function () { range.value = 100; range.dispatchEvent(new Event('input')); });
    }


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
;/* Hyper Expand (desktop): quick-settings panel under the Notch */
(function () {
  var island = document.getElementById('dyn-island'), wbc = document.getElementById('wb-contrast');
  var host = island && island.querySelector('.di-body-in'), chipC = document.querySelector('.wb-contrast'), mute = document.getElementById('wb-mute');
  if (!host || !wbc || !chipC || !mute) return;
  var $ = function (s) { return document.querySelector(s); };
  function el(html) { var t = document.createElement('template'); t.innerHTML = html; return t.content.firstChild; }
  function btn(a, i, label) { return '<button type="button" data-a="' + a + '" aria-label="' + label + '" title="' + label + '"><i class="fa-solid fa-' + i + '" aria-hidden="true"></i><span></span></button>'; }
  var still = matchMedia('(prefers-reduced-motion:reduce)');

  /* squiggly progress arc: 180 degrees, 9 to 3 o'clock, over the top of the artwork (never a full circle) */
  var SWEEP = 180, raf = 0;
  function arcPath(from, to, amp) {
    var d = '';
    for (var i = from; ; i = Math.min(to, i + 3)) {
      /* the wave eases out over its last 12 degrees so it meets the plain line cleanly */
      var a = (i - SWEEP / 2) * Math.PI / 180, r = 62 + amp * Math.min(1, (to - i) / 12) * Math.sin(i * Math.PI / 12);
      d += (d ? 'L' : 'M') + (70 + r * Math.sin(a)).toFixed(1) + ' ' + (70 - r * Math.cos(a)).toFixed(1);
      if (i >= to) return d;
    }
  }
  /* Scallop clock face, as in the Google Clock widget */
  var scallop = '';
  for (var s = 0; s <= 360; s += 3) {
    var t = s * Math.PI / 180, rr = 46 + 2.6 * Math.cos(12 * t);
    scallop += (s ? 'L' : 'M') + (50 + rr * Math.sin(t)).toFixed(1) + ' ' + (50 - rr * Math.cos(t)).toFixed(1);
  }
  function clockMarkup() {
    return '<figure class="hx-clock"><svg viewBox="0 0 100 100" role="img"><path class="hx-face" d="' + scallop + 'Z"/>' +
      '<line class="hx-h" x1="50" y1="50" x2="50" y2="29"/><line class="hx-m" x1="50" y1="50" x2="50" y2="17"/><line class="hx-s" x1="50" y1="56" x2="50" y2="15"/><circle cx="50" cy="50" r="3"/></svg>' +
      '<figcaption><b></b><small class="hx-tz"></small><time></time><small class="hx-date"></small></figcaption></figure>';
  }

  var trig = host.querySelector('.di-eq');
  if (!trig) return;
  trig.classList.add('hx-trig');
  trig.removeAttribute('aria-hidden');
  trig.setAttribute('role', 'button');
  trig.setAttribute('tabindex', '0');
  trig.setAttribute('aria-label', 'Open quick settings');
  /* a click on the Notch while the panel is open only closes the panel (the chevron still closes both) */
  var wasOpen = false;
  window.addEventListener('pointerdown', function () { wasOpen = p.classList.contains('is-open'); }, true);
  island.addEventListener('click', function (e) { if (wasOpen && !e.target.closest('a,button,.di-eq')) e.stopPropagation(); wasOpen = false; }, true);
  trig.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); trig.click(); } });

  var d0 = arcPath(0, SWEEP, 0);
  var p = el('<div id="hyper" role="dialog" aria-label="Quick settings">' +
    '<section class="hx-music"><div class="hx-art"><img alt="" hidden><svg viewBox="0 0 140 140" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><path class="hx-hit" d="' + d0 + '"/><path class="hx-track" d="' + d0 + '"/><path class="hx-fill" d="' + d0 + '" pathLength="100"/></svg></div>' +
    '<b class="hx-title">Nothing playing</b><small class="hx-artist"></small>' +
    '<small class="hx-time"><span>--:--</span><span>--:--</span></small>' +
    '<div class="hx-ctl">' + btn('prev', 'backward-step', 'Previous') + btn('play', 'play', 'Play') + btn('next', 'forward-step', 'Next') + '</div>' +
    '<div class="hx-ctl">' + btn('shuf', 'shuffle', 'Shuffle') + '</div><small class="hx-next" hidden>Up next <img alt="Next song"></small></section>' +
    '<div class="hx-mid"><div class="hx-tiles">' + btn('anim', 'play', 'Animations') + btn('wall', 'user-astronaut', 'Wallpaper') + btn('theme', 'moon', 'Switch between dark and light') + btn('mute', 'bell', 'Notification sounds') + '</div>' +
    '<div class="hx-low"><div class="hx-row"><label><i class="fa-solid fa-volume-low hx-vi"></i><input class="hx-vol" type="range" max="100" value="30" aria-label="Music volume"></label>' + btn('vreset', 'rotate-left', 'Reset volume') + '</div>' +
    '<div class="hx-row"><label><i class="fa-solid fa-circle-half-stroke"></i><input class="hx-con" type="range" min="70" max="130" aria-label="Contrast"></label>' + btn('reset', 'rotate-left', 'Reset contrast') + '</div></div>' +
    '<div class="hx-clocks">' + clockMarkup() + clockMarkup() + '</div></div>' +
    '<div class="hx-qm" role="group" aria-label="Quick Message"></div></div>');
  document.body.append(p, el('<div class="hx-yt"><div id="hx-player"></div></div>'));
  var earL = el('<div class="hx-ear hx-ear-l" aria-hidden="true"></div>'), earR = el('<div class="hx-ear hx-ear-r" aria-hidden="true"></div>');
  document.body.append(earL, earR);
  var pill = el('<div class="wb-chip wb-music" hidden><span class="wb-title"><span></span></span><div class="wb-mvol"><i class="fa-solid fa-volume-low" aria-hidden="true"></i><input class="wb-range" type="range" max="100" value="30" aria-label="Music volume"><button type="button" class="wb-reset wb-stop" aria-label="Stop music" title="Stop music"><i class="fa-solid fa-stop" aria-hidden="true"></i></button></div></div>');
  var mvol = pill.querySelector('.wb-mvol');
  mvol.querySelector('.wb-stop').addEventListener('click', function () { if (ready) player.stopVideo(); });
  chipC.after(pill);
  var q = function (s) { return p.querySelector(s); }, vol = q('.hx-vol'), con = q('.hx-con'), arc = q('.hx-fill'), svg = q('.hx-art svg');
  var player, ready = false, loading = false, playing = false, shuffle = false, song = '', timer = 0;

  function animate() {
    raf = 0;
    if (!playing || still.matches || !p.classList.contains('is-open')) return;
    progress();
    raf = requestAnimationFrame(animate);
  }
  function setVol(v) {
    v = +v; vol.value = v; var m = mvol.querySelector('input'); m.value = v; m.style.setProperty('--p', v + '%');
    vol.style.setProperty('--p', v + '%');
    q('.hx-vi').className = 'hx-vi fa-solid fa-volume-' + (v === 0 ? 'xmark' : v < 50 ? 'low' : 'high');
    if (ready) player.setVolume(v);
  }
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function marquee(text) {
    var box = pill.firstChild, s = box.firstChild;
    s.getAnimations().forEach(function (a) { a.cancel(); });
    s.textContent = pill.title = text;
    var d = box.scrollWidth - box.clientWidth;
    box.classList.toggle('is-scrolling', d > 0);
    if (d > 0 && !still.matches && !root.classList.contains('fx-off')) s.animate([{ transform: 'none' }, { transform: 'translateX(' + -d + 'px)' }], { duration: d * 40 + 2000, delay: 1500, iterations: Infinity, direction: 'alternate' });
  }

  /* ----- clocks ----- */
  var clocks = p.querySelectorAll('.hx-clock');
  var here = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  var zones = ['Asia/Manila', here].map(function (tz) {
    return {
      tz: tz,
      city: tz === 'Asia/Manila' ? 'Manila, Philippines' : tz.split('/').pop().replace(/_/g, ' '),
      parts: new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      time: new Intl.DateTimeFormat([], { timeZone: tz, hour: 'numeric', minute: '2-digit' }),
      date: new Intl.DateTimeFormat([], { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' }),
      offset: new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' })
    };
  });
  var sets = [clocks];
  function tickClocks() {
    var now = new Date();
    zones.forEach(function (z, i) {
      var v = {};
      sets.forEach(function (set) {
      var c = set[i];
      z.parts.formatToParts(now).forEach(function (x) { v[x.type] = +x.value; });
      var turn = function (sel, deg) { c.querySelector(sel).setAttribute('transform', 'rotate(' + deg + ' 50 50)'); };
      turn('.hx-h', (v.hour % 12) * 30 + v.minute / 2);
      turn('.hx-m', v.minute * 6 + v.second / 10);
      turn('.hx-s', v.second * 6);
      var off = z.offset.formatToParts(now).filter(function (x) { return x.type === 'timeZoneName'; })[0];
      if (z.tz === 'Asia/Manila') off = { value: 'PHT, GMT+8' };
      c.querySelector('b').textContent = z.city;
      c.querySelector('.hx-tz').textContent = off.value;
      c.querySelector('time').textContent = z.time.format(now);
      c.querySelector('.hx-date').textContent = z.date.format(now);
      c.querySelector('svg').setAttribute('aria-label', z.city + ', ' + z.time.format(now));
      });
    });
  }
  /* second clock takes the palette colour whose hue is furthest from the theme accent */
  function hue(color) {
    var x = document.createElement('canvas').getContext('2d');
    x.fillStyle = color; x.fillRect(0, 0, 1, 1);
    var c = x.getImageData(0, 0, 1, 1).data, max = Math.max(c[0], c[1], c[2]), d = max - Math.min(c[0], c[1], c[2]) || 1;
    var h = max === c[0] ? (c[1] - c[2]) / d : max === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
    return (h * 60 + 360) % 360;
  }
  function paintClocks() {
    var cs = getComputedStyle(document.documentElement), base = hue(cs.getPropertyValue('--accent-color').trim()), best = 'var(--default-color)', far = -1;
    ['blue', 'orange', 'purple', 'green'].forEach(function (n) {
      var v = cs.getPropertyValue('--pal-' + n).trim();
      if (!v) return;
      var d = Math.abs(hue(v) - base); d = Math.min(d, 360 - d);
      if (d > far) { far = d; best = 'var(--pal-' + n + ')'; }
    });
    sets.forEach(function (set) { set[0].style.setProperty('--c', 'var(--accent-color)'); set[1].style.setProperty('--c', best); });
  }

  function tile(a, text, on, icon) {
    var b = q('[data-a=' + a + ']');
    b.querySelector('span').textContent = text;
    b.toggleAttribute('data-on', on);
    if (icon) b.querySelector('i').className = icon;
  }
  /* animation and style switches, remembered per visitor */
  var root = document.documentElement;
  function freeze() { window.__fxStill = root.classList.contains('fx-off') ? performance.now() + 1000 : 0; }
  function setFx(c) {
    var on = root.classList.toggle(c);
    try { localStorage.setItem(c, on ? '1' : '0'); } catch (e) { }
    freeze(); song = '';
  }
  ['fx-off'].forEach(function (c) { try { if (localStorage.getItem(c) === '1') root.classList.add(c); } catch (e) { } });
  freeze();
  addEventListener('resize', freeze);
  /* wallpaper selector; the artwork script is fetched only when needed */
  var WALLS = [['original', 'user-astronaut', 'Original'], ['matrix', 'terminal', 'Matrix'], ['aurora', 'wind', 'Aurora'], ['fireflies', 'sun', 'Fireflies'],
    ['clouds', 'cloud-moon', 'Moonlit Clouds'], ['jellyfish', 'water', 'Jellyfish'], ['forest', 'tree', 'Misty Forest'], ['fungal', 'spa', 'Fungal Forest'], ['bliss', 'image', 'Windows XP Bliss'], ['sunrise', 'mountain-sun', 'Mountain Sunrise'], ['rancho', 'mountain', 'Rancho Cucamonga']];
  function wallNow() { for (var i = 0; i < WALLS.length; i++) if (WALLS[i][0] === wp) return i; return 0; }
  var wp = 'original', wpLoading = false;
  try { wp = localStorage.getItem('wallpaper') || wp; } catch (e) { }
  if (!WALLS[wallNow()] || WALLS[wallNow()][0] !== wp) wp = 'original';   /* a saved wallpaper that no longer exists */
  function loadWp(done) {
    if (wpLoading) return;
    wpLoading = true;
    var js = document.createElement('script');
    js.src = 'assets/js/min/wallpapers.min.js?v=19';
    js.onload = done;
    js.onerror = function () { wpLoading = false; js.remove(); };
    document.head.appendChild(js);
  }
  function applyWp() {
    if (window.Wallpapers) return window.Wallpapers.set(wp);
    if (wp !== 'original') loadWp(applyWp);
  }
  /* toggling the wallpaper plays the same ink spread as the theme switch, from the tap point */
  var tap = null;
  addEventListener('pointerdown', function (e) { tap = { x: e.clientX, y: e.clientY }; }, { capture: true, passive: true });
  function inkWp() {
    var name = WALLS[wallNow()][2];
    function toast() { if (window.NotifToast) window.NotifToast('theme', 'Wallpaper: ' + name); }
    if (window.InkTheme && !window.InkTheme.active()) window.InkTheme.run(applyWp, tap).then(toast); else { applyWp(); toast(); }
  }
  function nextWall() {
    wp = WALLS[(wallNow() + 1) % WALLS.length][0];
    try { localStorage.setItem('wallpaper', wp); } catch (e) { }
    if (window.Wallpapers || wp === 'original') inkWp(); else loadWp(inkWp);
  }
  if (document.readyState === 'complete') applyWp(); else addEventListener('load', applyWp);
  function syncMute() {
    var on = !window.NotifSound || window.NotifSound.on, icon = 'fa-solid fa-' + (on ? 'bell' : 'bell-slash'), pillIcon = 'fa-solid fa-' + (on ? 'volume-high' : 'volume-xmark');
    tile('mute', on ? 'Sounds on' : 'Muted', on, icon);
    q('[data-a=mute]').setAttribute('aria-pressed', String(!on));
    mute.querySelector('i').className = pillIcon;
    mute.setAttribute('aria-pressed', String(!on));
    mute.title = on ? 'Mute notifications' : 'Unmute notifications';
    mute.setAttribute('aria-label', mute.title);
  }
  function syncTiles() {
    var off = root.classList.contains('fx-off');
    tile('anim', off ? 'Off' : 'On', !off, 'fa-solid fa-' + (off ? 'pause' : 'play'));
    q('[data-a=anim]').setAttribute('aria-pressed', String(!off));
    var w = wallNow();
    tile('wall', WALLS[w][2], w > 0, 'fa-solid fa-' + WALLS[w][1]);
    var T = window.SiteTheme;
    if (T) tile('theme', T.name(), true, 'fa-solid fa-' + (T.isLight() ? 'sun' : 'moon'));
    syncMute();
  }
  function progress() {
    var len = ready ? player.getDuration() || 0 : 0, pct = len ? (player.getCurrentTime() || 0) / len * 100 : 0;
    var end = Math.min(1, pct / 100) * SWEEP;
    arc.setAttribute('d', arcPath(0, end, 2.4));
    svg.querySelector('.hx-track').setAttribute('d', arcPath(end, SWEEP, 0));
    arc.style.strokeDasharray = 'none';
    arc.style.opacity = pct ? 1 : 0;
    svg.setAttribute('aria-valuenow', Math.round(pct));
  }
  function sync() {
    progress();
    var d = ready && player.getVideoData ? player.getVideoData() : {}, len = ready ? player.getDuration() || 0 : 0, now = ready ? player.getCurrentTime() || 0 : 0;

    var times = q('.hx-time').children;
    times[0].textContent = len ? fmt(now) : '--:--';
    times[1].textContent = len ? '-' + fmt(len - now) : '--:--';
    pill.hidden = !playing;
    if (d.video_id && d.video_id + playing !== song) {
      song = d.video_id + playing;
      q('.hx-title').textContent = d.title; q('.hx-artist').textContent = d.author;
      var art = q('.hx-art img'); art.hidden = false; art.src = 'https://i.ytimg.com/vi/' + d.video_id + '/hqdefault.jpg';
      var list = player.getPlaylist() || [], nx = list[(player.getPlaylistIndex() + 1) % list.length];
      q('.hx-next').hidden = !nx; if (nx) q('.hx-next img').src = 'https://i.ytimg.com/vi/' + nx + '/default.jpg';
      if (playing) marquee(d.title + ' · ' + d.author);
    }
    syncTiles();
    con.value = wbc.value;
    q('[data-a=reset]').disabled = +wbc.value === 100;
    q('[data-a=vreset]').disabled = +vol.value === 30;
    vol.style.setProperty('--p', vol.value + '%');
    con.style.setProperty('--p', (con.value - 70) / 0.6 + '%');
    if (p.classList.contains('is-open')) { paintSurface(); tickClocks(); }
    document.dispatchEvent(new Event('hx:sync'));
  }
  function tick() { clearInterval(timer); if (playing || p.classList.contains('is-open')) timer = setInterval(sync, 500); sync(); if (!raf) animate(); }
  function open(v) {
    if (v) {
      var box = q('.hx-qm');
      if (!box.firstChild && window.QuickMessage) window.QuickMessage.mount(box);
      clearTimeout(closing); document.body.classList.remove('hx-closing');
      p.style.transition = earL.style.transition = earR.style.transition = 'none';
      place(); paintClocks(); shape(); ears(false);
      void p.offsetWidth;
      p.style.transition = earL.style.transition = earR.style.transition = '';
    } else if (p.classList.contains('is-open')) {
      /* the Notch takes its final size at once, hidden, and the panel shrinks onto it */
      document.body.classList.add('hx-closing');
      shape();
      clearTimeout(closing);
      closing = setTimeout(closed, 400);   /* fallback if no transitionend */
    }
    p.classList.toggle('is-open', v); ears(v); tick();
  }
  var closing = 0;
  function closed() { clearTimeout(closing); document.body.classList.remove('hx-closing'); }
  p.addEventListener('transitionend', function (e) { if (e.target === p && e.propertyName === 'clip-path' && !p.classList.contains('is-open')) closed(); });
  function shape() {
    var w = island.offsetWidth;
    p.style.setProperty('--hx-x', Math.max(0, (p.offsetWidth - w) / 2) + 'px');
    p.style.setProperty('--hx-b', Math.max(0, p.getBoundingClientRect().bottom - island.getBoundingClientRect().bottom) + 'px');
    p.style.setProperty('--hx-r', getComputedStyle(island).borderBottomLeftRadius);
  }
  function ears(open) {
    var half = (open ? p.offsetWidth : island.offsetWidth) / 2;
    earL.style.left = 'calc(50% - ' + (half + 27.5) + 'px)';
    earR.style.left = 'calc(50% + ' + (half - .5) + 'px)';
  }
  /* same colour as the Notch and frame */
  function paintSurface() {
    var c = getComputedStyle(island).backgroundColor;
    [p, earL, earR].forEach(function (x) { x.style.setProperty('--wb-surface', c); });
  }
  /* hang from the top edge in the space between the Waybar pills; drop below the bar if that space is too narrow */
  function place() {
    var mid = innerWidth / 2, half = 430;
    document.querySelectorAll('.wb-side .wb-chip, .wb-side .panel-btn').forEach(function (c) {
      var r = c.getBoundingClientRect();
      if (r.width) half = Math.min(half, (r.left < mid ? mid - r.right : r.left - mid) - 30);
    });
    var top = true, width = Math.min(innerWidth - 32, Math.max(560, half * 2));
    var y = 0;
    paintSurface();
    p.classList.toggle('hx-top', top);
    p.classList.toggle('hx-narrow', width < 700);
    p.style.width = width + 'px';
    ears(p.classList.contains('is-open'));
    p.style.top = y + 'px';
    p.style.maxHeight = (innerHeight - y - 64) + 'px';
  }
  function start() {
    if (loading) return;
    loading = true; q('.hx-title').textContent = 'Loading…';
    function make() {
      player = new YT.Player('hx-player', { width: 200, height: 200, playerVars: { listType: 'playlist', list: 'PLDWSIF30YIvpZVrN_9RMqWqdcVU0oXjro', playsinline: 1 },
        events: { onReady: function () { ready = true; setVol(vol.value); player.playVideo(); }, onStateChange: function (e) {
          playing = e.data === 1;
          var b = q('[data-a=play]'); b.title = playing ? 'Stop' : 'Play'; b.setAttribute('aria-label', b.title); b.firstChild.className = 'fa-solid fa-' + (playing ? 'stop' : 'play'); tick();
        }, onError: function () { q('.hx-title').textContent = 'Track unavailable'; sync(); } } });
    }
    var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = function () { loading = false; s.remove(); q('.hx-title').textContent = 'Player blocked'; };
    window.onYouTubeIframeAPIReady = make; document.head.appendChild(s);
  }
  /* shared with the Android HyprXpand page (lineageos.js): one player, one set of clocks */
  window.HyperX = {
    addClocks: function (box) { box.innerHTML = clockMarkup() + clockMarkup(); sets.push(box.querySelectorAll('.hx-clock')); paintClocks(); tickClocks(); },
    tickClocks: tickClocks, paintClocks: paintClocks,
    toggle: function () { if (!ready) start(); else if (playing) player.pauseVideo(); else { setVol(vol.value); player.playVideo(); } sync(); },
    prev: function () { if (ready) player.previousVideo(); },
    next: function () { if (ready) player.nextVideo(); },
    shuffle: function () { if (ready) { player.setShuffle(shuffle = !shuffle); song = ''; sync(); } },
    seek: function (r) { if (ready) { player.seekTo(r * player.getDuration(), true); sync(); } },
    setVol: function (v) { setVol(v); sync(); },
    anim: function () { setFx('fx-off'); sync(); },
    wall: function () { nextWall(); sync(); },
    state: function () {
      return { title: q('.hx-title').textContent, artist: q('.hx-artist').textContent, art: q('.hx-art img').getAttribute('src'),
        playing: playing, shuffle: shuffle, vol: +vol.value, wall: WALLS[wallNow()][2],
        pos: ready ? player.getCurrentTime() || 0 : 0, len: ready ? player.getDuration() || 0 : 0 };
    }
  };
  p.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b) return;
    var k = b.dataset.a;
    if (k === 'play') { if (!ready) start(); else if (playing) player.stopVideo(); else { setVol(vol.value); player.playVideo(); } }
    else if (k === 'prev' && ready) player.previousVideo();
    else if (k === 'next' && ready) player.nextVideo();
    else if (k === 'shuf' && ready) { player.setShuffle(shuffle = !shuffle); b.setAttribute('aria-pressed', shuffle); song = ''; }
    else if (k === 'anim') setFx('fx-off');
    else if (k === 'wall') nextWall();
    else if (k === 'theme' && window.SiteTheme) window.SiteTheme.next();
    else if (k === 'mute' && window.NotifSound) window.NotifSound.toggle();
    else if (k === 'vreset') setVol(30);
    else if (k === 'reset') { wbc.value = 100; wbc.dispatchEvent(new Event('input')); }
    sync();
  });
  mute.addEventListener('click', function () { if (window.NotifSound) window.NotifSound.toggle(); });
  document.addEventListener('notif:sound', syncMute);
  /* theme and system status reach the tiles as they change, not only on the next tick */
  new MutationObserver(function () { syncTiles(); paintClocks(); freeze(); setTimeout(paintSurface, 260); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  var status = new MutationObserver(syncTiles);
  status.observe($('.wb-status'), { subtree: true, childList: true, attributes: true });
  function seek(e) {
    var r = svg.getBoundingClientRect(), a = Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 180 / Math.PI;
    if (ready) { player.seekTo(Math.min(1, Math.max(0, a / SWEEP + .5)) * player.getDuration(), true); sync(); }
  }
  p.addEventListener('input', sync);
  addEventListener('resize', function () { if (p.classList.contains('is-open')) place(); sync(); });
  svg.addEventListener('pointerdown', function (e) { svg.setPointerCapture(e.pointerId); seek(e); });
  svg.addEventListener('pointermove', function (e) { if (e.buttons) seek(e); });
  svg.addEventListener('keydown', function (e) { var d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (d && ready) player.seekTo(player.getCurrentTime() + d, true); });
  vol.addEventListener('input', function () { setVol(vol.value); });
  mvol.addEventListener('input', function (e) { setVol(e.target.value); });
  con.addEventListener('input', function () { wbc.value = con.value; wbc.dispatchEvent(new Event('input')); });
  wbc.addEventListener('input', function () { con.value = wbc.value; });
  trig.addEventListener('click', function () { open(true); });
  /* any outside click closes the panel (the Notch collapses too, see top-notch.js) */
  document.addEventListener('pointerdown', function (e) { if (p.classList.contains('is-open') && !p.contains(e.target)) open(false); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') open(false); });
})();

;/* HyperExpand frame shadow (styles: waybar.css, .hx-shade). Traces the inner edge of the desktop frame,
   around the open panel and the bottom notch, and clips to inside that outline so only the shadow shows. */
(function () {
  var p = document.getElementById('hyper');
  if (!p) return;
  var NS = 'http://www.w3.org/2000/svg';
  var box = document.createElement('div'), svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  box.className = 'hx-shade';
  box.setAttribute('aria-hidden', 'true');
  path.setAttribute('fill-rule', 'evenodd');
  svg.appendChild(path); box.appendChild(svg); document.body.appendChild(box);
  var raf = 0, until = 0, last = '';
  var px = function (v) { return parseFloat(v) || 0; };

  /* visible part of the panel, following its clip-path while it grows or shrinks */
  function panel() {
    var w = p.offsetWidth, h = p.offsetHeight, left = (document.documentElement.clientWidth - w) / 2, top = p.offsetTop;
    var m = /inset\(([^)]*?)(?:\s+round\b|\))/.exec(getComputedStyle(p).clipPath), v = m ? m[1].trim().split(/\s+/) : ['0'];
    var t = v[0], r = v[1] || t, b = v[2] || t, l = v[3] || r;
    var n = function (s, of) { return s.slice(-1) === '%' ? px(s) / 100 * of : px(s); };
    return { x0: left + n(l, w), x1: left + w - n(r, w), y: top + h - n(b, h), r: px(getComputedStyle(p).borderBottomLeftRadius), e: 28 };
  }
  /* bottom notch, if it is on screen */
  function dock() {
    var bar = document.querySelector('.top-panel.taskbar');
    if (!bar) return null;
    var b = bar.getBoundingClientRect(), cs = getComputedStyle(bar);
    if (!b.height || cs.display === 'none' || cs.visibility === 'hidden') return null;
    return { x0: b.left, x1: b.right, y: b.top, r: px(cs.borderTopLeftRadius), e: px(getComputedStyle(bar, '::before').width) };
  }
  function draw() {
    var W = document.documentElement.clientWidth, H = innerHeight, f = getComputedStyle(document.body, '::after');
    var i = px(f.top) + px(f.borderTopWidth), R = Math.max(0, px(f.borderTopLeftRadius) - px(f.borderTopWidth));
    var L = i, T = i, X = W - i, B = H - i, d = ['M', L + R, T];
    var arc = function (r, sweep, x, y) { d.push('A', r, r, 0, 0, sweep, x, y); };
    var a = panel(), c = dock(), e, r;
    if (a.y > T + 1 && a.x1 > a.x0) {
      e = Math.min(a.e, (a.y - T) / 2); r = Math.min(a.r, a.y - T - e);
      d.push('L', a.x0 - e, T); arc(e, 1, a.x0, T + e);
      d.push('L', a.x0, a.y - r); arc(r, 0, a.x0 + r, a.y);
      d.push('L', a.x1 - r, a.y); arc(r, 0, a.x1, a.y - r);
      d.push('L', a.x1, T + e); arc(e, 1, a.x1 + e, T);
    }
    d.push('L', X - R, T); arc(R, 1, X, T + R);
    d.push('L', X, B - R); arc(R, 1, X - R, B);
    if (c && c.y < B) {
      e = Math.min(c.e, (B - c.y) / 2); r = Math.min(c.r, B - c.y - e);
      d.push('L', c.x1 + e, B); arc(e, 1, c.x1, B - e);
      d.push('L', c.x1, c.y + r); arc(r, 0, c.x1 - r, c.y);
      d.push('L', c.x0 + r, c.y); arc(r, 0, c.x0, c.y + r);
      d.push('L', c.x0, B - e); arc(e, 1, c.x0 - e, B);
    }
    d.push('L', L + R, B); arc(R, 1, L, B - R);
    d.push('L', L, T + R); arc(R, 1, L + R, T);
    var hole = d.join(' ') + ' Z';
    if (hole === last) return;
    last = hole;
    path.setAttribute('d', 'M-80 -80H' + (W + 80) + 'V' + (H + 80) + 'H-80Z ' + hole);
    box.style.clipPath = 'path("' + hole + '")';
  }
  /* redraw every frame for the length of the open / close animation, then stop */
  function frame() { draw(); raf = performance.now() < until ? requestAnimationFrame(frame) : 0; }
  function follow() { until = performance.now() + 450; if (!raf) frame(); }
  function sync() { box.classList.toggle('is-on', p.classList.contains('is-open')); follow(); }
  var live = function () { if (p.classList.contains('is-open')) follow(); };
  new MutationObserver(sync).observe(p, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', live);
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(live), bar = document.querySelector('.top-panel.taskbar');
    ro.observe(p); if (bar) ro.observe(bar);
  }
})();