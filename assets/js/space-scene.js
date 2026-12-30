/*
 * Space scene: nebula haze + cosmic dust + sparse stars behind the desktop,
 * with the floating astronaut and its orbiting orbs on top.
 *
 * Everything is coloured from the active theme's CSS variables (re-read live),
 * so any palette, dark or light, gets the same composition with its own colours.
 * The nebula is a procedural noise texture (no gradients) that is baked once per
 * size and only re-tinted while the theme colours are easing toward a new palette.
 */
!function () {
  "use strict";

  var scene = document.getElementById("space-scene");
  if (!scene) return;

  var backCv = document.getElementById("space-back"),
    frontCv = document.getElementById("space-front"),
    astro = document.getElementById("space-astronaut"),
    img = astro.querySelector("img"),
    tintFlood = document.getElementById("space-tint-flood"),
    tintMix = document.getElementById("space-tint-mix"),
    back = backCv.getContext("2d"),
    front = frontCv.getContext("2d"),
    mqMobile = window.matchMedia("(max-width: 991px)"),
    mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)"),
    TAU = 2 * Math.PI;

  /* Keep the scene beneath the desktop background layer. */
  var desktopBg = document.querySelector(".desktop-background");
  if (desktopBg) {
    var bgZ = parseInt(getComputedStyle(desktopBg).zIndex, 10);
    isNaN(bgZ) || (scene.style.zIndex = Math.min(bgZ, 1));
  }

  /* ---------- helpers ---------- */
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function rgba(c, a) {
    return "rgba(" + (c[0] + .5 | 0) + "," + (c[1] + .5 | 0) + "," + (c[2] + .5 | 0) + "," + a.toFixed(3) + ")";
  }

  /* ---------- theme palette (read live from CSS variables) ---------- */
  var WHITE = [255, 255, 255], DARK = [8, 10, 14],
    colorProbe = document.createElement("canvas").getContext("2d"),
    THEME_VARS = ["--accent-color", "--accent-highlight", "--quote-color", "--typed-color", "--heading-color", "--nav-hover-color"],
    target = [], cur = [],              // palette colours: target / eased current
    textTarget = [200, 200, 200],       // --default-color: always contrasts with the page
    textCur = [200, 200, 200],
    themeSig = "", recolor = true,
    lift = 1;                           // opacity compensation, eases with the palette

  function parseColor(str, fallback) {
    if (!str) return fallback;
    colorProbe.fillStyle = "#000";
    colorProbe.fillStyle = str;
    var v = colorProbe.fillStyle;
    if (v.charAt(0) === "#")
      return [parseInt(v.substr(1, 2), 16), parseInt(v.substr(3, 2), 16), parseInt(v.substr(5, 2), 16)];
    var m = v.match(/[\d.]+/g);
    return m ? [+m[0], +m[1], +m[2]] : fallback;
  }

  function readTheme() {
    var cs = getComputedStyle(document.documentElement), sig = "",
      vals = THEME_VARS.map(function (n) { var v = cs.getPropertyValue(n).trim(); sig += v + "|"; return v; }),
      text = cs.getPropertyValue("--default-color").trim();
    sig += text;
    if (sig === themeSig) return;
    var first = themeSig === "";
    themeSig = sig;
    var base = parseColor(vals[0], [131, 192, 146]);
    for (var i = 0; i < THEME_VARS.length; i++) target[i] = parseColor(vals[i], base);
    textTarget = parseColor(text, [211, 198, 170]);
    if (first) {
      cur = target.map(function (c) { return c.slice(); });
      textCur = textTarget.slice();
    }
    recolor = true;
  }

  /* The observers below also fire on every --hero-reserve / class write on <html> (fit(), desk-pre...). Coalesce those into one read per
     frame plus one settled re-read 120ms after the last change, instead of two getComputedStyle() passes per mutation. */
  var wtRaf = 0, wtTimer = 0;
  function watchTheme() {
    if (!wtRaf) wtRaf = requestAnimationFrame(function () { wtRaf = 0; readTheme(); });
    clearTimeout(wtTimer); wtTimer = setTimeout(readTheme, 120);
  }
  tintMix && (tintMix.setAttribute("k2", .6), tintMix.setAttribute("k3", .4));
  readTheme();
  new MutationObserver(watchTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
  new MutationObserver(watchTheme).observe(document.body, { attributes: true, attributeFilter: ["data-theme", "class"] });

  /* ---------- layout state ---------- */
  var vw = 0, vh = 0, dpr = 1, aspect = 1,
    astW = 0, astH = 0, parX = 0, parY = 0,
    homeX = 0, homeY = 0, posX = 0, posY = 0, posInit = false,
    mobile = false, ax = 0, ay = 0, zoom = 1,
    clock = mqReduce.matches ? 20 : 0;

  function setupCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth;
    vh = window.innerHeight;
    [backCv, frontCv].forEach(function (c) {
      c.width = Math.round(vw * dpr);
      c.height = Math.round(vh * dpr);
    });
    back.setTransform(dpr, 0, 0, dpr, 0, 0);
    front.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  var lastAstW = "", lastAstH = "";
  function layout() {
    mobile = mqMobile.matches;
    astH = vh * (mobile ? .26 : .38);
    astW = astH * aspect;
    if (astW > .7 * vw) { astW = .7 * vw; astH = astW / aspect; }
    var wpx = astW.toFixed(1) + "px", hpx = astH.toFixed(1) + "px";
    /* layout() also runs from a 1s interval: skip unchanged writes so the dock read below does not force a reflow every second. */
    if (wpx !== lastAstW) { astro.style.width = wpx; lastAstW = wpx; }
    if (hpx !== lastAstH) { astro.style.height = hpx; lastAstH = hpx; }
    if (mobile) {
      parX = .05 * vw;
      parY = Math.max(8, .014 * vh);
      var dock = document.querySelector(".linux-dock"),
        rect = dock ? dock.getBoundingClientRect() : null,
        top = rect && rect.height > 0 ? rect.top : vh - 90;
      homeX = vw / 2;
      homeY = top - 26 - parY - astH / 2 * 1.14;
    } else {
      parX = Math.min(.06 * vw, 110);
      parY = .045 * vh;
      homeX = vw / 2;
      homeY = vh / 2 + 14;
    }
    posInit || (posX = homeX, posY = homeY, posInit = true);
  }

  var nebulaIdle = 0, initialNebulaPending = true;

  var resizeFrame = 0;
  function onResize() {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(function () {
      resizeFrame = 0;
      setupCanvas();
      layout();
      if (initialNebulaPending) {
        initialNebulaPending = false;
        if (nebulaIdle && "cancelIdleCallback" in window) window.cancelIdleCallback(nebulaIdle);
      }
      clearTimeout(nebula.timer);
      nebula.timer = setTimeout(buildNebula, 150);
    });
  }

  function astroReady(w, h) {
    w > 0 && h > 0 && (aspect = w / h, layout());
    astro.classList.add("is-ready");
  }

  function measureAstro() {
    if (img.naturalWidth > 0 && img.naturalHeight > 0) astroReady(img.naturalWidth, img.naturalHeight);
    else fetch(img.currentSrc || img.src)
      .then(function (r) { return r.text(); })
      .then(function (t) {
        var m = t.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/);
        astroReady(m ? +m[1] : 1, m ? +m[2] : 1);
      })
      .catch(function () { astroReady(1, 1); });
  }

  /* ---------- shared composition: heavier toward edges/corners, clear centre ---------- */
  function edgeWeight(u, v) {
    var dx = u - .5, dy = v - .5;
    return smooth((Math.sqrt(dx * dx + dy * dy) * 2 - .32) / .85);
  }

  /* ---------- nebula: procedural noise, baked small and upscaled ---------- */
  var nebula = { cv: document.createElement("canvas"), ctx: null, img: null, w: 0, h: 0, layers: [], dirty: true, timer: 0, seed: Math.random() * 1e9 | 0 };
  nebula.ctx = nebula.cv.getContext("2d");

  function hash(ix, iy, s) {
    var h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1274126177) | 0;
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function vnoise(x, y, s) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    var a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbm(x, y, s, oct) {
    var v = 0, amp = .5, f = 1, norm = 0;
    for (var i = 0; i < oct; i++) {
      v += amp * vnoise(x * f, y * f, s + i * 17);
      norm += amp; amp *= .5; f *= 2.03;
    }
    return v / norm;
  }

  /* Each layer is a soft, domain-warped cloud mask (0..1) shaped by the edge weight. */
  var LAYER_SCALE = [1.7, 2.5, 3.3];

  /* The noise bake is ~60k pixels x 3 layers of fbm: done in one go it is a single long task (blocks input and counts towards TBT).
     It now runs in ~8ms slices, and the previous nebula (if any) keeps drawing until the new one is complete. A newer call
     (e.g. after a resize) supersedes any build still in progress. */
  var nebulaBuildId = 0;
  function nextSlice(fn) {
    if ("requestIdleCallback" in window) window.requestIdleCallback(fn, { timeout: 150 });
    else setTimeout(fn, 16);
  }

  function buildNebula() {
    var id = ++nebulaBuildId,
      nw = Math.max(64, Math.round(Math.min(vw, 1920) / 6)),
      nh = Math.max(40, Math.round(nw * vh / vw)),
      n = nw * nh, asp = vw / vh, s = nebula.seed,
      layers = [], li = 0, y = 0, L, sc, ox, oy, ls;

    function startLayer() {
      L = new Float32Array(n); sc = LAYER_SCALE[li];
      ox = hash(li, 1, s) * 90; oy = hash(li, 2, s) * 90; ls = s + li * 1009;
    }
    startLayer();

    function step() {
      if (id !== nebulaBuildId) return;            // superseded
      var t0 = performance.now();
      while (li < 3) {
        for (; y < nh;) {
          var v = y / nh;
          for (var x = 0; x < nw; x++) {
            var u = x / nw, px = u * asp * sc + ox, py = v * sc + oy,
              wx = fbm(px, py, ls + 11, 3), wy = fbm(px, py, ls + 23, 3),
              d = fbm(px + (wx - .5) * 1.7, py + (wy - .5) * 1.7, ls + 7, 5),
              cloud = smooth((d - .44) / .34),
              detail = clamp(.5 + 1.1 * fbm(px * 3.1, py * 3.1, ls + 31, 3), 0, 1.15),
              wob = fbm(u * asp * 1.3 + ox, v * 1.3 + oy, ls + 53, 3),
              e = clamp((.04 + .96 * edgeWeight(u, v)) * (.5 + 1.0 * wob), 0, 1);
            L[y * nw + x] = cloud * detail * e;
          }
          y++;
          if (performance.now() - t0 > 8) { nextSlice(step); return; }
        }
        layers.push(L); li++; y = 0;
        if (li < 3) startLayer();
      }
      nebula.cv.width = nw;
      nebula.cv.height = nh;
      nebula.w = nw;
      nebula.h = nh;
      nebula.img = nebula.ctx.createImageData(nw, nh);
      nebula.layers = layers;
      nebula.dirty = true;
      placeDust();
    }
    step();
  }

  /* ---------- daybreak (light theme) variant: 0 = night, 1 = day, eases with the palette ---------- */
  var day = 0, INK = [52, 62, 112],
    DAWN = [[92, 112, 196], [204, 108, 142], [58, 146, 168]];   // periwinkle, rose, lagoon
  function sky(c, i) { return mix(c, DAWN[i], .65 * day); }

  /* Colourise the cached masks from the current (eased) palette. */
  var GAIN = [.15, .11, .10];
  function tintNebula() {
    if (!nebula.img) return;
    var c0 = cur[0], c1 = cur[3], c2 = mix(textCur, cur[1], .35),   // two accents + a text-toned dust lane
      cs = [sky(c0, 0), sky(c1, 1), sky(c2, 2)], data = nebula.img.data,
      A = nebula.layers[0], B = nebula.layers[1], C = nebula.layers[2],
      g0 = GAIN[0] * lift * (1 + .55 * day), g1 = GAIN[1] * lift * (1 + .55 * day), g2 = GAIN[2] * lift * (1 + .55 * day),
      n = nebula.w * nebula.h;
    for (var i = 0, o = 0; i < n; i++, o += 4) {
      var a0 = A[i] * g0, a1 = B[i] * g1, a2 = C[i] * g2, s = a0 + a1 + a2;
      if (s < .0004) { data[o + 3] = 0; continue; }
      data[o] = (a0 * cs[0][0] + a1 * cs[1][0] + a2 * cs[2][0]) / s;
      data[o + 1] = (a0 * cs[0][1] + a1 * cs[1][1] + a2 * cs[2][1]) / s;
      data[o + 2] = (a0 * cs[0][2] + a1 * cs[1][2] + a2 * cs[2][2]) / s;
      var alpha = 1 - (1 - a0) * (1 - a1) * (1 - a2),
        dither = (Math.imul(i, 2654435761) >>> 24) / 255 - .5;   // fixed per-pixel dither, avoids banding
      data[o + 3] = clamp(Math.round(alpha * 255 + dither), 0, 255);
    }
    nebula.ctx.putImageData(nebula.img, 0, 0);
    nebula.dirty = false;
  }

  function drawNebula() {
    if (!nebula.w) return;
    nebula.dirty && tintNebula();
    var ph = clock * TAU, ov = 12,
      dx = Math.sin(ph / 170) * 8, dy = Math.cos(ph / 210) * 6;   // barely perceptible drift
    back.imageSmoothingEnabled = true;
    back.imageSmoothingQuality = "high";
    back.drawImage(nebula.cv, -ov + dx, -ov + dy, vw + 2 * ov, vh + 2 * ov);
  }

  /* ---------- dust + stars (edge-weighted, tiny, sparse) ---------- */
  var specks = [], dustPlaced = false;
  !function () {
    var area = window.innerWidth * window.innerHeight,
      dustN = clamp(Math.round(area / 2400), 220, 900),
      starN = clamp(Math.round(area / 36000), 14, 48);
    function place(o) {
      for (; ;) {
        var u = Math.random(), v = Math.random();
        if (Math.random() < .12 + .88 * edgeWeight(u, v)) { o.x = u; o.y = v; return o; }
      }
    }
    for (var i = 0; i < dustN + starN; i++) {
      var star = i >= dustN, near = Math.random() < .3;   // near dust: a touch larger, brighter, swaying more
      specks.push(place({
        kind: star ? 1 : 0,
        r: star ? rand(.5, .95) : near ? rand(.55, .9) : rand(.3, .6),
        base: star ? rand(.35, .7) : near ? rand(.2, .4) : rand(.12, .28),
        per: rand(6, 16), ph: rand(0, TAU),
        sw: star ? 0 : near ? rand(8, 20) : rand(3, 9),            // sway amplitude (px)
        sp: rand(60, 150), sph: rand(0, TAU), sa: rand(0, TAU),    // sway period / phase / direction
        ci: 1 + (Math.random() * (THEME_VARS.length - 1) | 0),
        cm: Math.random() < .35 ? rand(.25, .6) : .04
      }));
    }
  }();

  /* Once the nebula exists, settle most dust into the denser cloud regions (the rest stays ambient). */
  function placeDust() {
    if (dustPlaced || !nebula.w) return;
    dustPlaced = true;
    var L = nebula.layers, nw = nebula.w, nh = nebula.h;
    for (var i = 0; i < specks.length; i++) {
      var s = specks[i];
      if (s.kind || Math.random() < .25) continue;
      for (var tries = 0; tries < 14; tries++) {
        var u = Math.random(), v = Math.random(),
          k = Math.min(nh - 1, v * nh | 0) * nw + Math.min(nw - 1, u * nw | 0),
          dens = clamp((L[0][k] + L[1][k] + L[2][k]) * 2.2, 0, 1);
        if (Math.random() < (.12 + .88 * edgeWeight(u, v)) * (.3 + .7 * dens)) { s.x = u; s.y = v; break; }
      }
    }
  }

  function drawSpecks() {
    var twinkle = mqReduce.matches ? 0 : 1;
    for (var i = 0; i < specks.length; i++) {
      var s = specks[i], a = s.base, px = s.x * vw, py = s.y * vh;
      if (s.kind) {
        var d = .5 + .5 * Math.sin(clock * TAU / s.per + s.ph);
        a = s.base * (.3 + .7 * (twinkle ? smooth(d) : .8));
      } else {
        var sway = Math.sin(clock * TAU / s.sp + s.sph) * s.sw;   // slow drift, stays in its region
        px += Math.cos(s.sa) * sway;
        py += Math.sin(s.sa) * sway;
      }
      back.fillStyle = rgba(mix(mix(textCur, cur[s.ci], s.cm), INK, .7 * day), Math.min(a * lift, .9) * (1 - (s.kind ? .5 : .3) * day));
      back.beginPath();
      back.arc(px, py, s.r, 0, TAU);
      back.fill();
    }
  }

  /* ---------- meteor shower: thin fading streaks, a few at a time, every minute or so ---------- */
  var meteors = [], shower = { wait: rand(8, 14), left: 0, gap: 0, ang: 0 };

  function updateMeteors(dt) {
    if (mqReduce.matches) return;
    if (shower.left > 0) {
      shower.gap -= dt;
      if (shower.gap <= 0 && meteors.length < 4) {
        var ang = shower.ang + rand(-.05, .05);
        meteors.push({
          t: 0, dur: rand(.9, 1.6),
          x: vw * rand(.4, 1.05), y: vh * rand(-.04, .32),
          dx: -Math.cos(ang), dy: Math.sin(ang),
          len: Math.min(vw, 1400) * rand(.28, .5), tail: rand(70, 130), peak: rand(.35, .6)
        });
        shower.left--;
        shower.gap = rand(.3, 1.2);
      }
    } else if ((shower.wait -= dt) <= 0) {
      shower.left = 4 + (Math.random() * 5 | 0);
      shower.gap = 0;
      shower.ang = rand(26, 34) * Math.PI / 180;      // shared radiant for the whole shower
      shower.wait = rand(45, 90);
    }
    for (var i = meteors.length - 1; i >= 0; i--)
      (meteors[i].t += dt) >= meteors[i].dur && meteors.splice(i, 1);
  }

  function drawMeteors() {
    var SEG = 12, col = mix(mix(textCur, cur[1], .3), INK, .7 * day);
    back.lineCap = "round";
    for (var i = 0; i < meteors.length; i++) {
      var m = meteors[i], e = m.t / m.dur, p = e * (2 - e),
        hx = m.x + m.dx * m.len * p, hy = m.y + m.dy * m.len * p,
        fade = Math.sin(Math.PI * e), L = m.tail * (.6 + .4 * fade);
      for (var k = 0; k < SEG; k++) {
        var s0 = k / SEG, s1 = (k + 1) / SEG;
        back.strokeStyle = rgba(col, Math.min(m.peak * fade * Math.pow(1 - s0, 1.6) * lift, .8));
        back.lineWidth = 1.3 * (1 - .6 * s0);
        back.beginPath();
        back.moveTo(hx - m.dx * L * s0, hy - m.dy * L * s0);
        back.lineTo(hx - m.dx * L * s1, hy - m.dy * L * s1);
        back.stroke();
      }
      back.fillStyle = rgba(mix(col, WHITE, .0), Math.min(.7 * fade * lift, .85));
      back.beginPath(); back.arc(hx, hy, 1.1, 0, TAU); back.fill();
    }
  }

  /* ---------- astronaut orbs (unchanged behaviour) ---------- */
  var orbs = [];
  !function () {
    for (var i = 0; i < 5; i++) {
      var side = Math.random() < .5 ? -1 : 1;
      orbs.push({
        a: rand(.5, .82), e: rand(.42, .75), phi: side * rand(.55, 1.25), chi: rand(-.55, .55),
        psi: i / 5 * Math.PI + rand(-.2, .2), per: rand(40, 100), dir: Math.random() < .5 ? -1 : 1,
        th0: rand(0, TAU), r: rand(2.6, 4.6), cper: 6, coff: i,   /* evenly offset so no two orbs share a colour */
        gper: rand(3.5, 7), gph: rand(0, TAU)
      });
    }
  }();

  function drawOrb(ctx, x, y, r, col, alpha, tw) {
    var halo = 3.6 * r, g = ctx.createRadialGradient(x, y, .4 * r, x, y, halo);
    g.addColorStop(0, rgba(col, .45 * alpha * tw));
    g.addColorStop(.45, rgba(col, .16 * alpha * tw));
    g.addColorStop(1, rgba(col, 0));
    ctx.globalCompositeOperation = day > .5 ? "source-over" : "lighter";
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, halo, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    var b = ctx.createRadialGradient(x - .35 * r, y - .35 * r, 0, x, y, r);
    b.addColorStop(0, rgba(mix(col, WHITE, .25), alpha));
    b.addColorStop(.55, rgba(col, alpha));
    b.addColorStop(1, rgba(mix(col, DARK, .45), alpha));
    ctx.fillStyle = b;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }

  /* The selector scans the whole document, so re-check a few times a second instead of on every frame. */
  var qmAt = -1e3, qmOpen = false;
  function quickMessageOpen() {
    var t = performance.now();
    if (t - qmAt > 250) { qmAt = t; qmOpen = !!document.querySelector(".qm-overlay:not(.is-minimized),.qm-sheet"); }
    return qmOpen;
  }

  document.addEventListener('astro:tap', function () {
    var now = performance.now();
    orbs.forEach(function (o) { o.hit = now + rand(0, 160); o.fade = rand(700, 1400); });
  });

  function flash(ctx, x, y, r, col, o) {
    var t = (performance.now() - o.hit) / o.fade;
    if (!(t > 0 && t < 1)) return;
    var k = t < .12 ? t / .12 : Math.pow(1 - (t - .12) / .88, 2), halo = 7 * r, g = ctx.createRadialGradient(x, y, 0, x, y, halo);
    g.addColorStop(0, rgba(col, .9 * k));
    g.addColorStop(.35, rgba(col, .4 * k));
    g.addColorStop(1, rgba(col, 0));
    ctx.globalCompositeOperation = day > .5 ? "source-over" : "lighter";
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, halo, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  /* where the drawn figure sits inside its image file, so the orbit hugs what is visible */
  var art = null;
  function figure() {
    var img = astro.querySelector('img'), nw = img.naturalWidth, nh = img.naturalHeight, W = astro.offsetWidth, H = astro.offsetHeight;
    if (!nw) return { x: 0, y: 0, size: H };
    if (!art) {
      art = { x: 0, y: 0, h: 1 };
      try {
        var c = document.createElement('canvas'), N = 120, x0 = N, y0 = N, x1 = -1, y1 = -1;
        c.width = c.height = N;
        var g = c.getContext('2d');
        g.drawImage(img, 0, 0, N, N);
        var d = g.getImageData(0, 0, N, N).data;
        for (var y = 0; y < N; y++) for (var x = 0; x < N; x++)
          if (d[(y * N + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (x1 >= 0) art = { x: (x0 + x1 + 1) / (2 * N) - .5, y: (y0 + y1 + 1) / (2 * N) - .5, h: (y1 - y0 + 1) / N };
      } catch (e) { }
    }
    var s = Math.min(W / nw, H / nh);
    return { x: art.x * nw * s, y: art.y * nh * s, size: art.h * nh * s };
  }

  function drawOrbs() {
    if (quickMessageOpen()) return;
    var nc = cur.length, maxR = .46 * vw, fig = figure(), cx = ax + fig.x * zoom, cy = ay + fig.y * zoom;
    for (var i = 0; i < orbs.length; i++) {
      var o = orbs[i], n = Math.min((.42 + (o.a - .5) * .5) * fig.size * zoom, maxR), m = n * o.e,
        ang = o.th0 + o.dir * clock * TAU / o.per,
        c = n * Math.cos(ang), h = m * Math.sin(ang),
        u = h * Math.cos(o.phi), f = h * Math.sin(o.phi),
        p = c * Math.cos(o.chi) + f * Math.sin(o.chi),
        z = -c * Math.sin(o.chi) + f * Math.cos(o.chi),
        gx = p * Math.cos(o.psi) - u * Math.sin(o.psi),
        gy = p * Math.sin(o.psi) + u * Math.cos(o.psi),
        persp = 1400 / (1400 - z),
        alpha = .6 + .4 * clamp((z / (.6 * n) + 1) / 2, 0, 1),
        rad = o.r * persp * (mobile ? .9 : 1),
        cp = clock / o.cper + o.coff, ci = Math.floor(cp), cf = cp - ci,
        col = mix(cur[(ci % nc + nc) % nc], cur[((ci + 1) % nc + nc) % nc], smooth(cf)),
        tw = .8 + .2 * Math.sin(clock * TAU / o.gper + o.gph);
      drawOrb(z > 0 ? front : back, cx + gx * persp, cy + gy * persp, rad, col, alpha, tw);
      flash(z > 0 ? front : back, cx + gx * persp, cy + gy * persp, rad, mix(cur[(ci + 3) % nc], cur[(ci + 4) % nc], smooth(cf)), o);
    }
  }

  /* ---------- per-frame updates ---------- */
  function wave(period, phase) { return Math.sin(clock * TAU / period + phase); }

  function easePalette(dt) {
    var k = 1 - Math.exp(-dt / .7), maxDiff = 0, i, j, d;
    for (i = 0; i < cur.length; i++)
      for (j = 0; j < 3; j++) {
        d = target[i][j] - cur[i][j];
        cur[i][j] += d * k;
        maxDiff = Math.max(maxDiff, Math.abs(d));
      }
    for (j = 0; j < 3; j++) {
      d = textTarget[j] - textCur[j];
      textCur[j] += d * k;
      maxDiff = Math.max(maxDiff, Math.abs(d));
    }
    if (!recolor) return;
    tintFlood && tintFlood.setAttribute("flood-color", rgba(mix(cur[1], cur[0], .45), 1));
    var glow = mix(cur[1], cur[0], .4);
    astro.style.setProperty("--astro-glow", rgba(glow, .55));
    astro.style.setProperty("--astro-glow-soft", rgba(glow, .3));
    // opacity follows the text colour's lightness: slightly lower on bright-on-dark palettes, higher on dark-on-light ones
    lift = .8 + .6 * (1 - (.299 * textCur[0] + .587 * textCur[1] + .114 * textCur[2]) / 255);
    day = smooth((1 - (.299 * textCur[0] + .587 * textCur[1] + .114 * textCur[2]) / 255 - .4) / .2);
    /* the suit keeps more of its own colours in daylight, with a soft shadow in place of the glow */
    if (tintMix) { tintMix.setAttribute("k2", (.6 - .35 * day).toFixed(2)); tintMix.setAttribute("k3", (.4 + .35 * day).toFixed(2)); }
    astro.style.setProperty("--astro-glow", rgba(mix(glow, INK, day), .55 - .25 * day));
    astro.style.setProperty("--astro-glow-soft", rgba(mix(glow, INK, day), .3 - .1 * day));
    nebula.dirty = true;
    maxDiff < .3 && (recolor = false);
  }

  function moveAstronaut(dt) {
    var k = 1 - Math.exp(-dt / .5);
    posX += (homeX - posX) * k;
    posY += (homeY - posY) * k;
    var a = .6 * wave(83, 1.1) + .4 * wave(131, 4.2),
      b = .6 * wave(67, .3) + .4 * wave(109, 2.7),
      depth = 70 * wave(97, 5.1),
      bob = wave(11, 0) * astH * .008,
      rz = 4.5 * wave(71, .8), rx = 6.5 * wave(89, 2.2), ry = 6 * wave(127, 3.6);
    zoom = 1100 / (1100 - depth);
    ax = posX + a * parX;
    ay = posY + b * parY + bob;
    astro.style.transform = "translate3d(" + (ax - astW / 2).toFixed(2) + "px," + (ay - astH / 2).toFixed(2) +
      "px,0) perspective(1100px) translateZ(" + depth.toFixed(1) + "px) rotateX(" + rx.toFixed(2) +
      "deg) rotateY(" + ry.toFixed(2) + "deg) rotateZ(" + rz.toFixed(2) + "deg) scale(1.000)";
  }

  /* ---------- boot ---------- */
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", function () { setTimeout(onResize, 200); });
  mqMobile.addEventListener && mqMobile.addEventListener("change", layout);
  var layoutTimer = 0, animationFrame = 0;
  img.complete ? measureAstro() : img.addEventListener("load", measureAstro);
  img.addEventListener("error", function () { astro.classList.remove("is-ready"); });

  setupCanvas();
  layout();
  if ("requestIdleCallback" in window) {
    nebulaIdle = window.requestIdleCallback(function () {
      if (!initialNebulaPending) return;
      initialNebulaPending = false;
      nebulaIdle = 0;
      buildNebula();
    }, { timeout: 1200 });
  } else {
    setTimeout(function () {
      if (!initialNebulaPending) return;
      initialNebulaPending = false;
      buildNebula();
    }, 200);
  }

  var last = performance.now();
  var HOLD_UNTIL = 3000, painted = false;
  var MIN_FRAME_MS = 1000 / 30 - 2;   // ambient motion is very slow: 30fps looks identical and halves the per-second work
  function frame(now) {
    animationFrame = requestAnimationFrame(frame);
    if (painted && now < HOLD_UNTIL) return;   // one still frame, then stay out of the way while the page starts
    painted = true;
    if (now - last < MIN_FRAME_MS || window.__wpOn || window.__fxStill && now > window.__fxStill) return;
    var dt = Math.min((now - last) / 1e3, .1);
    last = now;
    mqReduce.matches || (clock += dt);
    easePalette(dt);
    moveAstronaut(dt);
    updateMeteors(dt);
    back.clearRect(0, 0, vw, vh);
    front.clearRect(0, 0, vw, vh);
    drawNebula();
    drawSpecks();
    drawMeteors();
    drawOrbs();
  }

  function pauseScene() {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    if (layoutTimer) clearInterval(layoutTimer);
    layoutTimer = 0;
  }

  function resumeScene() {
    if (document.hidden) return;
    last = performance.now();
    if (!animationFrame) animationFrame = requestAnimationFrame(frame);
    if (!layoutTimer) layoutTimer = setInterval(layout, 1e3);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) pauseScene();
    else resumeScene();
  });
  resumeScene();
}();
;/* Soft shading behind interface elements only. Sits above the wallpaper, below all UI. */
(function () {
  var scene = document.getElementById('space-scene'), root = document.documentElement;
  if (!scene) return;
  /* what needs a zone: add selectors here */
  var UI = '.cky-widget,.top-panel';
  var layer = document.createElement('div'), zones = [], timer = 0;
  layer.className = 'contrast-zones';
  scene.appendChild(layer);
  var px = document.createElement('canvas').getContext('2d', { willReadFrequently: true });

  /* light or dark, judged from the active theme's background */
  function tone() {
    var bg = getComputedStyle(document.body).backgroundColor;
    px.clearRect(0, 0, 1, 1); px.fillStyle = bg; px.fillRect(0, 0, 1, 1);
    var d = px.getImageData(0, 0, 1, 1).data;
    root.classList.toggle('wp-light', d[0] * .3 + d[1] * .6 + d[2] * .1 >= 128);
  }

  /* Measure only when a shaded element itself changes, never while the rest of the page animates. */
  var seen = new WeakSet(), ro = window.ResizeObserver && new ResizeObserver(queue);
  function place() {
    var boxes = [];
    document.querySelectorAll(UI).forEach(function (el) {
      if (ro && !seen.has(el)) { seen.add(el); ro.observe(el); }
      if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return;
      var r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 16 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return;
      if (r.width > innerWidth * .95 && r.height > innerHeight * .9) return; /* never shade the whole screen */
      boxes.push('left:' + Math.round(r.left) + 'px;top:' + Math.round(r.top) + 'px;width:' + Math.round(r.width) + 'px;height:' + Math.round(r.height) + 'px');
    });
    boxes.forEach(function (css, i) {
      var z = zones[i] || (zones[i] = layer.appendChild(document.createElement('i')));
      if (z.__css !== css) z.style.cssText = z.__css = css; /* repaint only what moved */
    });
    while (zones.length > boxes.length) zones.pop().remove();
  }
  function queue() { clearTimeout(timer); timer = setTimeout(place, 200); }
  function moved(e) {
    var t = e.target;
    if (t === document || (t.closest && t.closest(UI))) queue();
  }

  new MutationObserver(function () { tone(); queue(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('resize', queue);
  ['scroll', 'transitionend', 'animationend'].forEach(function (e) { addEventListener(e, moved, { capture: true, passive: true }); });
  addEventListener('load', queue);
  tone(); queue();
  setTimeout(function () { tone(); queue(); }, 1200); /* after entrance animations and late theme CSS */
})();