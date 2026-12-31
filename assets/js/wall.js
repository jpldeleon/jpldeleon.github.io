/* "John Off the Wall" applet: one swipeable page per category,
   system indicators, and open/close from the Waybar Debian button. */
(function () {
  'use strict';
  var root = document.getElementById('dotfiles');
  if (!root || root.dataset.dfReady) return;
  root.dataset.dfReady = '1';

  var dialog = document.getElementById('hobbies-popover');
  var tabs = Array.prototype.slice.call(root.querySelectorAll('.df-pane'));

  /* one page per category, in the order of the old buttons; the name comes from the button */
  var track = document.createElement('div');
  track.className = 'df-track';
  track.tabIndex = 0;
  track.setAttribute('aria-label', 'Hobbies, swipe or use the arrow keys');
  var pages = [];
  tabs.forEach(function (t) {
    var p = t, name = p.getAttribute('data-name');
    if (!p.querySelector('.df-title')) {
      var h = document.createElement('h3');
      h.className = 'df-title';
      h.textContent = name;
      p.insertBefore(h, p.firstChild);
    }
    p.hidden = false;
    p.removeAttribute('tabindex');
    p.removeAttribute('aria-labelledby');
    p.setAttribute('role', 'group');
    p.setAttribute('aria-label', name);
    pages.push(p);
    track.appendChild(p);
  });

  /* page indicator (not clickable): one colourful dot per page, colours repeat after eight */
  var dots = document.createElement('div');
  dots.className = 'df-swatches';
  dots.setAttribute('aria-hidden', 'true');
  pages.forEach(function () { var d = document.createElement('i'); d.textContent = '◉'; dots.appendChild(d); });

  /* drop the buttons, gauges, logo link and footer */
  root.textContent = '';
  root.appendChild(track);
  root.appendChild(dots);
  Array.prototype.forEach.call((dialog || root).querySelectorAll('.hob-sys, .hob-logo'), function (el) { el.remove(); });

  var index = 0;
  function mark(i) {
    index = i;
    Array.prototype.forEach.call(dots.children, function (d, n) { d.classList.toggle('is-on', n === i); });
  }
  /* circular paging: a copy of the last page sits before the first, and of the first after the last */
  var n = pages.length, settleT = 0;
  function copy(p) { var c = p.cloneNode(true); c.removeAttribute('id'); c.setAttribute('aria-hidden', 'true'); c.inert = true; return c; }
  function place(i) { track.style.scrollBehavior = 'auto'; track.scrollLeft = (i + 1) * track.clientWidth; track.style.scrollBehavior = ''; }
  function raw() { return Math.round(track.scrollLeft / track.clientWidth) - 1; }
  function settle() {
    if (!track.clientWidth || startX !== null) return;
    var i = raw();
    if (i < 0 || i >= n) place((i + n) % n);
  }
  function go(i) {
    track.scrollTo({ left: (i + 1) * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }
  track.addEventListener('scroll', function () {
    if (!track.clientWidth) return;
    mark((raw() + n) % n);
    clearTimeout(settleT); settleT = setTimeout(settle, 120);
  }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(function () { if (track.clientWidth) place(index); }).observe(track);
  track.addEventListener('keydown', function (e) {
    var step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (step) { e.preventDefault(); settle(); go(raw() + step); }
  });

  /* mouse and pen drag; touch and trackpads scroll natively */
  var startX = null, startIndex = 0;
  track.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch' || e.button) return;
    e.preventDefault();
    startX = e.clientX;
    settle();
    startIndex = index;
    track.setPointerCapture(e.pointerId);
    track.classList.add('is-dragging');
  });
  track.addEventListener('pointermove', function (e) {
    if (startX !== null) track.scrollLeft = (startIndex + 1) * track.clientWidth + startX - e.clientX;
  });
  function drop(e) {
    if (startX === null) return;
    var dx = startX - e.clientX;
    startX = null;
    track.classList.remove('is-dragging');
    go(startIndex + (Math.abs(dx) > 40 ? (dx > 0 ? 1 : -1) : 0));
  }
  track.addEventListener('pointerup', drop);
  track.addEventListener('pointercancel', drop);
  mark(0);

  /* ---------- screenshot elements: "icon :: text" rows ---------- */
  function make(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  pages.forEach(function (p) {
    var icon = p.getAttribute('data-icon');
    Array.prototype.forEach.call(p.querySelectorAll('.df-list li'), function (li) {
      var text = make('span');
      while (li.firstChild) text.appendChild(li.firstChild);
      var i = make('i', icon ? icon : 'fa-solid fa-angle-right');
      var sep = make('b', '', '::');
      i.setAttribute('aria-hidden', 'true');
      sep.setAttribute('aria-hidden', 'true');
      li.appendChild(i); li.appendChild(sep); li.appendChild(text);
    });
  });

  track.insertBefore(copy(pages[n - 1]), pages[0]);
  track.appendChild(copy(pages[0]));

  /* no footer: the colourful dots are the only indicator */
  var old = dialog && dialog.querySelector('.hob-foot');
  if (old) old.remove();

  /* ---------- window colour: darkest of the active theme's own colours ---------- */
  function paintWindow() {
    if (!dialog) return;
    var probe = document.body.appendChild(make('i'));
    var cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    var c = ['--surface-sunken-color', '--background-color', '--default-color'].map(function (v) {
      probe.style.color = 'var(' + v + ')';
      var col = getComputedStyle(probe).color;
      cv.fillStyle = col; cv.fillRect(0, 0, 1, 1);
      var d = cv.getImageData(0, 0, 1, 1).data;
      return { col: col, l: 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2] };
    });
    probe.remove();
    c.sort(function (x, y) { return x.l - y.l; });
    dialog.style.setProperty('--hob-bg', c[0].col);
    dialog.style.setProperty('--hob-text', c[2].col);
  }
  new MutationObserver(function () { if (dialog && dialog.open) paintWindow(); })
    .observe(document.documentElement, { attributes: true, subtree: false });

  /* art: solid accent recolour (brightness kept), plus a soft glow that stays outside the cutout */
  if (dialog && !document.getElementById('hob-art-fx')) {
    document.body.insertAdjacentHTML('beforeend', '<svg aria-hidden="true" width="0" height="0" style="position:absolute">' +
      '<filter id="hob-art-fx" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0" result="tone"/><feFlood style="flood-color:var(--accent-highlight)"/><feComposite in2="tone" operator="arithmetic" k1="1"/></filter>' +
      '<filter id="hob-line-fx" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB"><feComponentTransfer in="SourceAlpha" result="shape"><feFuncA type="linear" slope="8" intercept="-1"/></feComponentTransfer><feMorphology in="shape" operator="dilate" radius="1"/><feGaussianBlur stdDeviation="4" result="soft"/><feFlood class="hob-stroke" flood-opacity=".4"/><feComposite in2="soft" operator="in"/><feComposite in2="shape" operator="out"/></filter></svg>');
  }

  /* the glow is traced from a filled copy of the art, so see-through areas inside never get their own glow */
  function silhouette(img) {
    var S = 400, K = 12, W = S + 2 * K;   /* K closes breaks in the outer linework up to about 2K px */
    var cv = document.createElement('canvas'); cv.width = cv.height = W;
    var ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, K, K, S, S);
    var data = ctx.getImageData(0, 0, W, W), px = data.data, solid = new Uint8Array(W * W), i;
    for (i = 0; i < solid.length; i++) solid[i] = px[i * 4 + 3] > 40 ? 1 : 0;
    function grow(src) {   /* square dilation by K, one axis at a time */
      [1, W].forEach(function (step) {
        var out = new Uint8Array(W * W);
        for (var line = 0; line < W; line++) {
          var at = step === 1 ? line * W : line, last = -1e9, n;
          for (n = 0; n < W; n++) { if (src[at + n * step]) last = n; if (n - last <= K) out[at + n * step] = 1; }
          for (last = 1e9, n = W - 1; n >= 0; n--) { if (src[at + n * step]) last = n; if (last - n <= K) out[at + n * step] = 1; }
        }
        src = out;
      });
      return src;
    }
    var wall = grow(solid), outside = new Uint8Array(W * W), stack = [0];
    outside[0] = 1;
    while (stack.length) {   /* flood in from the corner: whatever it cannot reach is inside the character */
      var p = stack.pop(), x = p % W;
      [x ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W].forEach(function (q) {
        if (q >= 0 && q < W * W && !outside[q] && !wall[q]) { outside[q] = 1; stack.push(q); }
      });
    }
    var out = grow(outside);   /* shrink the filled shape back by K */
    for (i = 0; i < solid.length; i++) px[i * 4 + 3] = solid[i] || !out[i] ? 255 : 0;
    ctx.putImageData(data, 0, 0);
    var crop = document.createElement('canvas'); crop.width = crop.height = S;
    crop.getContext('2d').drawImage(cv, -K, -K);
    return crop.toDataURL();
  }
  var art = dialog && dialog.querySelector('.hob-art img');
  if (art) {
    var fig = make('span', 'hob-fig'), line = make('img', 'hob-line');
    line.alt = '';
    art.parentNode.insertBefore(fig, art);
    fig.appendChild(art);
    var trace = function () {
      try { line.src = silhouette(art); fig.appendChild(line); }
      catch (e) { console.warn('Glow skipped: the art must be served from the same origin.', e); }
    };
    if (art.complete && art.naturalWidth) trace(); else art.addEventListener('load', trace, { once: true });
  }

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

  /* ---------- open: five consecutive taps on a profile photo ---------- */
  var pop = document.getElementById('hobbies-popover');
  if (!pop || !pop.show) return;
  var PHOTO = '.sidebar-avatar, .di-photo, .rv-photo';
  /* the wallpaper sits behind the page and ignores pointer events, so hit-test its box */
  var BUSY_UI = 'a,button,input,textarea,select,label,img,dialog,[role=dialog],[role=menu],.wm-window,.qm-window,.hero-sidebar,.cky-widget,.taskbar,.waybar,#app-menu';
  function astroAt(e) {
    var a = document.getElementById('space-astronaut');
    if (!a || !e.detail || e.target.closest(BUSY_UI)) return null;
    var r = a.getBoundingClientRect(), i = a.querySelector('img'), w = i.naturalWidth ? Math.min(r.width, r.height * i.naturalWidth / i.naturalHeight) : r.height, dx = (r.width - w) / 2 + w * .12, dy = r.height * .08;
    return e.clientX > r.left + dx && e.clientX < r.right - dx && e.clientY > r.top + dy && e.clientY < r.bottom - dy ? a : null;
  }
  var MSG = { 3: 'Wanna know more about me off the wall?', 4: "Oh, we're doing this? Alright, bro.", 5: 'ODD STUFF. GOOD STUFF.' };
  var mobile = matchMedia('(max-width:768px),(hover:none) and (pointer:coarse) and (orientation:portrait) and (max-width:1100px),(hover:none) and (pointer:coarse) and (max-height:500px)');
  var still = matchMedia('(prefers-reduced-motion:reduce)');
  var taps = 0, photo = null, idle = 0, closeTimer = 0, busy = false;

  function reset() {
    clearTimeout(idle);
    if (photo) photo.removeAttribute('data-tap');
    taps = 0; photo = null; busy = false;
  }
  function say(text) {   /* same place and animation as every other notification */
    if (window.NotifToast) window.NotifToast('hobbies', text);
  }
  function tap(el) {
    if (busy || pop.open) return;
    if (el !== photo) reset();
    photo = el; taps += 1;
    el.setAttribute('data-tap', taps);
    if (MSG[taps]) say(MSG[taps]);
    if (taps === 3) new Image().src = pop.querySelector('.hob-art img').getAttribute('src');   /* warm the cache */
    clearTimeout(idle);
    if (taps < 5) { idle = setTimeout(reset, 2500); return; }
    busy = true;                                   /* let the fifth tint be seen, then open */
    idle = setTimeout(function () { reset(); openHobbies(); }, 350);
  }

  window.openHobbies = openHobbies;
  function openHobbies() {
    if (pop.open) return;
    var menu = document.getElementById('app-menu'), btn = document.getElementById('taskbar-menu-btn');
    if (menu && btn && menu.classList.contains('open')) btn.click();
    pop.show();                                    /* non-modal: no backdrop, no focus trap */
    place(0); mark(0);
    paintWindow();
    if (pop.contains(document.activeElement)) document.activeElement.blur();
    if (!still.matches) pop.classList.add('is-opening');
  }
  function done() {
    clearTimeout(closeTimer);
    if (pop.classList.contains('is-closing')) pop.close();
    pop.classList.remove('is-opening', 'is-closing');
  }
  function closeHobbies() {
    if (!pop.open || pop.classList.contains('is-closing')) return;
    pop.classList.remove('is-opening');
    pop.classList.add('is-closing');
    if (still.matches) return done();
    void pop.offsetWidth;
    closeTimer = setTimeout(done, 450);
  }
  pop.addEventListener('animationend', function (e) { if (e.target === pop && !e.pseudoElement) done(); });

  /* "click" fires once per physical tap for mouse and touch alike */
  document.addEventListener('click', function (e) {
    var astro = astroAt(e);
    if (astro) document.dispatchEvent(new Event('astro:tap'));
    var el = e.target.closest(PHOTO) || astro;
    /* outside: Android closes on tap; desktop keeps its click-outside dismissal */
    if (pop.open && !pop.contains(e.target)) closeHobbies();
    else if (el) { e.preventDefault(); tap(el); return; }
    if (!busy) reset();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeHobbies(); reset(); } });
})();
