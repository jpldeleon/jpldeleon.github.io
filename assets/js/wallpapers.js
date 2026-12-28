/* Animated canvas wallpapers. Fetched only when a mode other than Original is chosen. */
(function () {
  var scene = document.getElementById('space-scene'), root = document.documentElement,
    still = matchMedia('(prefers-reduced-motion: reduce)'), mode = 'original', cur = null, raf = 0, hideT = 0, W, H, C;
  if (!scene) return;

  /* ---------- theme palette ---------- */
  var probe = document.createElement('i'), px = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  probe.style.display = 'none'; scene.appendChild(probe);
  function read(v, fallback) {
    probe.style.color = 'var(' + v + ',' + fallback + ')';
    px.clearRect(0, 0, 1, 1); px.fillStyle = fallback; px.fillStyle = getComputedStyle(probe).color; px.fillRect(0, 0, 1, 1);
    return [].slice.call(px.getImageData(0, 0, 1, 1).data, 0, 3);
  }
  function mix(a, b, t) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }); }
  function col(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a === undefined ? 1 : a) + ')'; }
  function palette() {
    var B = read('--background-color', '#1d2021'), F = read('--default-color', '#ebdbb2'), A = read('--accent-color', '#d79921'), Hl = read('--accent-highlight', '#fabd2f');
    var dark = B[0] * .3 + B[1] * .6 + B[2] * .1 < 128;
    /* "deep" is where shadows go: toward black on dark themes, gently toward the accent on light ones */
    C = { B: B, F: F, A: A, H: Hl, dark: dark, deep: dark ? mix(B, [0, 0, 0], .45) : mix(B, A, .12), lit: dark ? mix(Hl, [255, 255, 255], .35) : mix(A, B, .15) };
  }

  /* ---------- light variants: one grade per wallpaper ----------
     sat/lift/haze grade the scene's natural colours (lift raises shadows most, so nothing is inverted);
     deep/B/A/H are [colour, amount] blended into the theme palette for skies and particles. */
  var LIGHT = {
    matrix:    { deep: [[150,190,165], .25], A: [[35,125,75], .65], H: [[12,85,50], .7] },
    aurora:    { deep: [[132,158,204], .5], B: [[244,207,196], .3], A: [[34,158,138], .65], H: [[128,100,190], .6] },
    fireflies: { deep: [[150,142,196], .42], B: [[250,214,180], .38], A: [[190,126,20], .6], H: [[160,92,8], .65] },
    clouds:    { deep: [[118,170,222], .6], B: [[196,222,242], .55], A: [[244,208,188], .5], H: [[255,255,255], .5] },
    jellyfish: { deep: [[88,150,188], .5], B: [[180,222,226], .5], A: [[150,96,170], .5], H: [[40,120,150], .55] },
    seaweed:   { B: [[212,240,234], .55], H: [[84,186,176], .65], A: [[30,112,134], .65], sat: .95, lift: .2, haze: .06 },
    kelp:      { B: [[228,240,218], .55], H: [[132,190,150], .65], A: [[44,116,112], .65], sat: 1, lift: .24, haze: .05 },
    forest:    { B: [[232,238,228], .5], A: [[88,134,104], .55], H: [[214,184,112], .5], sat: .85, lift: .3, haze: .12 },
    bliss:     { sat: 1.05, lift: .1, haze: 0 },
    sunrise:   { sat: .95, lift: .3, haze: .06 },
    rancho:    { sat: .98, lift: .18, haze: .04 },
    fungal:    { B: [[238,230,214], .5], H: [[150,194,170], .55], A: [[128,108,140], .5], sat: .9, lift: .3, haze: .08 }
  };
  var G = null;
  function lightVariant(name) {
    G = C.dark ? null : LIGHT[name];
    if (!G) return;
    ['deep', 'B', 'A', 'H'].forEach(function (k) { if (G[k]) C[k] = mix(C[k], G[k][0], G[k][1]); });
    C.lit = [255, 236, 200];
  }

  /* ---------- helpers ---------- */
  var seed;
  function rnd(a, b) { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); }
  function hash(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y, per) {
    var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = per ? (i + 1) % per : i + 1; if (per) i %= per;
    u *= u * (3 - 2 * u); v *= v * (3 - 2 * v);
    var a = hash(i, j), b = hash(k, j), c = hash(i, j + 1), d = hash(k, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, per) { var s = 0, a = .5, f = 1, o; for (o = 0; o < 5; o++) { s += a * noise(x * f, y * f, per && per * f); a *= .5; f *= 2; } return s; }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }
  function layer() { var c = canvas(W, H); c.g = c.getContext('2d'); return c; }
  function grad(g, x0, y0, x1, y1, stops) { var r = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(function (s, i) { r.addColorStop(i / (stops.length - 1), s); }); return r; }
  function sky(g, stops) { g.fillStyle = grad(g, 0, 0, 0, H, stops.map(function (c) { return col(c); })); g.fillRect(0, 0, W, H); }
  function glow(g, x, y, r, c, a) { var q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col(c, a)); q.addColorStop(.35, col(c, a * .35)); q.addColorStop(1, col(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  function stars(g, n, maxY) { if (!C.dark) return; for (var i = 0; i < n; i++) { g.fillStyle = col(C.F, rnd(.1, .7)); g.beginPath(); g.arc(rnd(0, W), rnd(0, maxY), rnd(.3, 1.2), 0, 7); g.fill(); } }
  var grain = canvas(256, 256);
  (function () {   /* two scales of noise: fine grain plus soft mottling, so surfaces are never perfectly flat */
    var q = grain.getContext('2d'), im = q.createImageData(256, 256), i, v;
    for (i = 0; i < 65536; i++) {
      v = Math.max(0, Math.min(255, 128 + (Math.random() - .5) * 90 + (fbm((i % 256) / 32, (i >> 8) / 32, 8) - .48) * 110));
      im.data.set([v, v, v, 255], i * 4);
    }
    q.putImageData(im, 0, 0);
  })();
  function texture(g, alpha) { g.save(); g.clip(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = alpha; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, H); g.restore(); }
  function ridge(g, base, amp, scale, off, color) { g.fillStyle = color; g.beginPath(); g.moveTo(0, H); for (var x = 0; x <= W + 4; x += 4) g.lineTo(x, base - fbm(x / scale + off, off) * amp); g.lineTo(W, H); g.fill(); texture(g, .2); }
  /* seamless drifting cloud / fog strip with light falling from above */
  function cloud(tone, lit, cover, sc) {
    var w = 384, h = 144, c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), x, y;
    function d(x, y) { return fbm(x / w * 4, y / h * 3 + sc, 4); }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var v = d(x, y), edge = Math.sin(Math.PI * y / h), a = Math.max(0, Math.min(1, (v * edge - cover) * 3.4)),
        m = mix(tone, lit, Math.max(0, Math.min(1, (v - d(x + 5, y - 9)) * 5))), k = (y * w + x) * 4;
      im.data[k] = m[0]; im.data[k + 1] = m[1]; im.data[k + 2] = m[2]; im.data[k + 3] = a * 255;
    }
    g.putImageData(im, 0, 0); return c;
  }
  function drift(g, img, y, h, speed, t, alpha) { var w = Math.max(W, 900) * 1.4, x = -((t * speed) % w); g.globalAlpha = alpha; for (; x < W; x += w) g.drawImage(img, x, y, w + 1, h); g.globalAlpha = 1; }
  function sprite(c) { var s = canvas(64, 64); glow(s.getContext('2d'), 32, 32, 32, c, 1); return s; }

  /* scene colours come only from the theme: the source colour supplies brightness, and warm or cool picks which accent */
  function nat(c) {
    if (G) {
      var y = c[0] * .3 + c[1] * .6 + c[2] * .1, s = G.sat || 1, k = G.lift || 0;
      return mix(c.map(function (v) { v = Math.max(0, Math.min(255, y + (v - y) * s)); return Math.round(v + (255 - v) * k); }), C.B, G.haze || 0);
    }
    var l = (c[0] * .3 + c[1] * .6 + c[2] * .1) / 255, T = mix(C.A, C.H, Math.max(0, Math.min(1, (c[2] - c[0]) / 120 + .5))),
      ramp = C.dark ? [C.deep, C.B, mix(C.B, T, .5), mix(C.B, T, .9), mix(T, C.F, .65)]
        : [mix(T, C.F, .2), T, mix(T, C.B, .45), mix(T, C.B, .75), C.B],
      x = Math.min(.999, l / .85) * 4, k = x | 0;
    return mix(ramp[k], ramp[k + 1], x - k);
  }

  function leaf(c) { return C.dark || (G && G.sat) ? c : mix(c, mix(C.A, C.F, .45), .65); }

  /* wildlife silhouettes */
  function bird(g, x, y, s, lift) {
    g.beginPath(); g.moveTo(0 + x, y - s * .05);
    g.quadraticCurveTo(x - s * .42, y - lift * s * .85 - s * .2, x - s, y - lift * s * .55);
    g.quadraticCurveTo(x - s * .45, y - lift * s * .3, x - s * .09, y + s * .1);
    g.lineTo(x - s * .07, y + s * .3); g.lineTo(x + s * .07, y + s * .3); g.lineTo(x + s * .09, y + s * .1);
    g.quadraticCurveTo(x + s * .45, y - lift * s * .3, x + s, y - lift * s * .55);
    g.quadraticCurveTo(x + s * .42, y - lift * s * .85 - s * .2, x, y - s * .05); g.fill();
  }
  function bat(g, x, y, s, lift) {
    g.beginPath(); g.moveTo(x, y - s * .1);
    [1, -1].forEach(function (d) {
      var wx = x + d * s * .45, wy = y - lift * s * .4 - s * .18, tx = x + d * s, ty = y - lift * s * .7;
      g.moveTo(x, y - s * .06); g.lineTo(wx, wy); g.lineTo(tx, ty);
      g.quadraticCurveTo(x + d * s * .74, ty + s * .1, x + d * s * .66, y - lift * s * .28 + s * .2);
      g.quadraticCurveTo(x + d * s * .5, y - lift * s * .2 + s * .05, x + d * s * .36, y - lift * s * .08 + s * .24);
      g.quadraticCurveTo(x + d * s * .22, y + s * .08, x, y + s * .2);
    });
    g.fill();
    g.beginPath(); g.ellipse(x, y + s * .05, s * .09, s * .2, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x - s * .08, y - s * .1); g.lineTo(x - s * .075, y - s * .26); g.lineTo(x, y - s * .15); g.lineTo(x + s * .075, y - s * .26); g.lineTo(x + s * .08, y - s * .1); g.fill();
  }
  /* independent flyers: own heading, speed, depth, wing rate and wander */
  function flock(n, top, bottom) {
    return Array.from({ length: n }, function () {
      var a = rnd(-.45, .45) + (rnd(0, 1) < .5 ? Math.PI : 0), z = Math.pow(rnd(0, 1), 1.7);
      return { x: rnd(0, 1), y: rnd(top, bottom), z: z, vx: Math.cos(a) * (14 + 30 * z), vy: Math.sin(a) * (8 + 14 * z), turn: rnd(.45, 1), f: rnd(5, 10), p: rnd(0, 99) };
    });
  }
  function wrap(v, m) { return ((v % m) + m) % m; }
  function flyer(g, b, t, shape, size) {
    var x = wrap(b.x * W + b.vx * t + Math.sin(t * .4 + b.p) * 30, W + 80) - 40,
      y = wrap(b.y * H + b.vy * t + Math.sin(t * .9 + b.p * 2) * 12 + 40, H * .9) - 40,
      glide = noise(t * .3 + b.p, 3) > .66;
    g.save(); g.translate(x, y); g.rotate(Math.atan(b.vy / b.vx)); g.scale(b.turn * (b.vx < 0 ? -1 : 1), 1);
    shape(g, 0, 0, size, glide ? .25 : Math.sin(t * b.f + b.p)); g.restore();
  }
  function water() {
    var m = Array.from({ length: 150 }, function () { return [rnd(0, W), rnd(0, H), rnd(.5, 1.8)]; });
    return function (g, t) {
      for (var r = 0; r < 26; r++) glow(g, hash(r, 1) * W + Math.sin(t * .3 + r) * 60, hash(r, 2) * H * .09 + Math.sin(t * .7 + r * 2) * 5, 30 + hash(r, 3) * 60, nat([196,240,214]), .11);
      g.fillStyle = col(nat([200,230,210]), .35);
      m.forEach(function (p) { var x = wrap(p[0] + Math.sin(t * .25 + p[1]) * 14, W), y = (p[1] + t * p[2] * 3) % H; g.globalAlpha = Math.min(1, .25 + noise(x / 70 - y / 190, t * .4) * (1 - y / H) * 1.6); g.fillRect(x, y, p[2], p[2]); });
      g.globalAlpha = 1;
    };
  }
  /* sunlight through a moving surface: drawn small and scaled up so it stays soft and diffuse */
  function shafts() {
    var c = canvas(Math.ceil(W / 8), Math.ceil(H / 8)), q = c.getContext('2d'), w = c.width, h = c.height;
    return function (g, t, strength) {
      q.clearRect(0, 0, w, h);
      for (var i = 0; i < 26; i++) {
        var x = w * (hash(i, 31) * 1.3 - .15) + Math.sin(t * (.15 + hash(i, 5) * .2) + i) * 4, wd = .6 + Math.pow(hash(i, 9), 3) * w * .07,
          lean = (x - w * .38) * .42, len = h * (.45 + hash(i, 13) * .55), a = (.05 + .3 * Math.pow(noise(t * .45 + i * 7, i), 2)) * strength;
        q.fillStyle = grad(q, 0, 0, 0, len, [col(nat([206,246,226]), a), col(nat([130,214,200]), a * .45), col(nat([60,150,160]), 0)]);
        q.beginPath(); q.moveTo(x, -2); q.lineTo(x + wd, -2); q.lineTo(x + lean + wd * 2.6, len); q.lineTo(x + lean - wd * .6, len); q.fill();
      }
      g.globalCompositeOperation = C.dark ? 'screen' : 'source-over'; g.drawImage(c, 0, 0, w * 8, h * 8); g.globalCompositeOperation = 'source-over';
    };
  }

  /* Each scene: called on build and on theme change with the same seed, returns draw(g, t, dt). */
  var SCENES = {
    matrix: function (keep) {
      var glyphs = 'アイウエオカキクケコサシスセソタチツテト0123456789ABCDEFXZ<>=+*', cols = keep.cols || (keep.cols = []);
      function ch() { return glyphs[Math.random() * glyphs.length | 0]; }
      if (!cols.length) [[11, .24, 1.6], [15, .5, 1.25], [20, .9, 2.6]].forEach(function (d) {
        for (var x = 0; x < W; x += d[0] * d[2]) {
          var n = 8 + rnd(0, 18) | 0, c = { x: x + rnd(0, 6), s: d[0], a: d[1], y: rnd(-H, H), v: d[0] * rnd(4, 11), t: [] };
          while (n--) c.t.push(ch());
          cols.push(c);
        }
      });
      return function (g, t, dt) {
        sky(g, [C.deep, C.B]);
        cols.forEach(function (c) {
          c.y += c.v * dt; if (c.y - c.t.length * c.s > H) c.y = rnd(-H * .6, 0);
          if (Math.random() < .06) c.t[Math.random() * c.t.length | 0] = ch();
          g.font = c.s + 'px monospace';
          for (var i = 0; i < c.t.length; i++) {
            var y = c.y - i * c.s; if (y < -c.s || y > H + c.s) continue;
            var head = i === 0;
            g.shadowBlur = head && c.s > 15 && C.dark ? 12 : 0; g.shadowColor = col(C.H);
            g.fillStyle = head ? col(C.lit, c.a) : col(C.A, c.a * Math.pow(1 - i / c.t.length, 1.4));
            g.fillText(c.t[i], c.x, y);
          }
        });
        g.shadowBlur = 0;
      };
    },
    aurora: function () {
      var back = layer(), front = layer(), hz = H * .74, g = back.g;
      sky(g, [C.deep, C.B, mix(C.B, C.A, .14)]); stars(g, W * H / 4500, hz);
      ridge(front.g, hz, H * .16, 230, 3, col(mix(C.deep, C.A, .12)));
      ridge(front.g, hz + 6, H * .07, 110, 9, col(C.deep));
      front.g.clearRect(0, hz + 4, W, H);
      var strips = [C.A, C.H, mix(C.A, C.F, .35)].map(function (c) {
        var s = canvas(1, 256), q = s.getContext('2d');
        q.fillStyle = grad(q, 0, 0, 0, 256, [col(c, 0), col(c, .12), col(c, .42), col(mix(c, C.F, .3), .7), col(c, 0)]); q.fillRect(0, 0, 1, 256); return s;
      });
      var soft = canvas(Math.ceil(W / 5), Math.ceil(H / 5)), a = soft.getContext('2d');
      return function (g, t) {
        g.drawImage(back, 0, 0);
        a.clearRect(0, 0, soft.width, soft.height);
        for (var k = 0; k < 3; k++) for (var x = 0; x < soft.width; x++) {
          var X = x * 5, y = H * (.34 + k * .08) + (fbm(X / 340 + t * .025 + k * 7, k) - .5) * H * .5,
            h = H * (.18 + .3 * fbm(X / 120 - t * .04, k + 3)), ray = .25 + .75 * fbm(X / 48 + t * .1, k + 11);
          a.globalAlpha = Math.min(.8, Math.max(0, fbm(X / 260 - t * .02, k * 5) - .22) * ray * 1.8);
          a.drawImage(strips[k], x, (y - h) / 5, 1.5, h / 5);
        }
        g.fillStyle = col(mix(C.B, C.deep, .5)); g.fillRect(0, hz, W, H - hz);
        g.globalCompositeOperation = C.dark ? 'screen' : 'source-over';
        g.drawImage(soft, 0, 0, soft.width * 5, soft.height * 5);
        g.save(); g.beginPath(); g.rect(0, hz, W, H - hz); g.clip(); g.translate(Math.sin(t * .5) * 3, hz * 1.5); g.scale(1, -.5); g.globalAlpha = .28; g.drawImage(soft, 0, 0, soft.width * 5, soft.height * 5); g.restore();
        g.globalCompositeOperation = 'source-over';
        g.drawImage(front, 0, 0);
      };
    },
    fireflies: function (keep) {
      var back = layer(), g = back.g, spr = sprite(C.H), i;
      sky(g, [C.deep, C.B, mix(C.B, C.A, .18)]); stars(g, 70, H * .4);
      ridge(g, H * .78, H * .24, 90, 4, col(mix(C.B, C.deep, .5), .8));
      ridge(g, H * .86, H * .16, 60, 8, col(C.deep));
      g.strokeStyle = col(mix(C.deep, C.A, .1)); g.lineCap = 'round';
      for (i = 0; i < W * .9; i++) { var x = rnd(0, W), h = rnd(15, 90) * (.4 + fbm(x / 150, 2)), lean = rnd(-22, 22); g.lineWidth = rnd(.6, 2.4); g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x, H - h * .6, x + lean, H - h); g.stroke(); }
      var flies = keep.f || (keep.f = Array.from({ length: Math.min(90, W / 16 | 0) }, function () { return { x: rnd(0, W), y: H * (.35 + .63 * Math.sqrt(rnd(0, 1))), z: rnd(.25, 1), p: rnd(0, 99), r: rnd(2.5, 6) }; }));
      return function (g, t, dt) {
        g.drawImage(back, 0, 0);
        flies.forEach(function (f) {
          var x = f.x + (fbm(t * .07 + f.p, 1) - .5) * 260 * f.z, y = f.y + (fbm(t * .09 + f.p, 5) - .5) * 180 * f.z,
            on = Math.pow(Math.max(0, Math.sin(t * (.5 + f.z * .5) + f.p)), 4), s = (14 + 40 * on) * f.z;
          g.globalAlpha = (.08 + .8 * on) * f.z; g.drawImage(spr, x - s / 2, y - s / 2, s, s);
          g.globalAlpha = .25 + .75 * on; g.fillStyle = col(C.lit); g.beginPath(); g.arc(x, y, f.r * f.z * .35, 0, 7); g.fill();
        });
        g.globalAlpha = 1;
      };
    },
    clouds: function () {
      var back = layer(), g = back.g, mx = W * .73, my = H * .24, r = Math.min(W, H) * .075, i;
      sky(g, [C.deep, C.B, mix(C.B, C.A, .15)]); stars(g, W * H / 5000, H * .75);
      glow(g, mx, my, r * 7, C.lit, .4);
      g.save(); g.beginPath(); g.arc(mx, my, r, 0, 7); g.clip();
      g.fillStyle = col(mix(C.F, C.H, .25)); g.fillRect(mx - r, my - r, r * 2, r * 2);
      for (i = 0; i < 46; i++) glow(g, mx + rnd(-r, r), my + rnd(-r, r), rnd(r * .08, r * .55), mix(C.B, C.F, .35), rnd(.15, .55));
      glow(g, mx + r * .9, my + r * .7, r * 2, C.deep, .65);
      g.restore();
      var tone = mix(C.B, C.A, .12), lit = mix(C.B, C.lit, .5), L = [cloud(tone, lit, .3, 1), cloud(mix(tone, C.deep, .3), lit, .27, 7), cloud(C.deep, mix(C.B, C.lit, .28), .24, 13)];
      var bats = flock(18, .05, .65);
      function fly(g, t, far) {
        bats.forEach(function (b) {
          if ((b.z < .4) !== far) return;
          g.fillStyle = col(mix(C.deep, [0, 0, 0], C.dark ? .5 : .65), .55 + .4 * b.z);
          flyer(g, b, t, bat, 4 + 9 * b.z);
        });
      }
      return function (g, t) {
        g.drawImage(back, 0, 0);
        drift(g, L[0], H * .02, H * .55, 4, t + 40, .75);
        fly(g, t, true);
        drift(g, L[1], H * .3, H * .6, 8, t + 130, .9);
        drift(g, L[2], H * .58, H * .6, 13, t + 260, 1);
        fly(g, t, false);
        ridge(g, H * .97, H * .12, 260, 6, col(C.deep));
      };
    },
    jellyfish: function (keep) {
      var back = layer(), g = back.g, i;
      sky(g, [mix(C.B, C.A, .2), C.B, C.deep]);
      var light = shafts(), dust = water();
      var J = keep.j || (keep.j = [[.14, .4, 1], [.82, .3, 1.25], [.68, .72, .65], [.3, .8, .5], [.5, .18, .35]].map(function (p, k) { return { x: p[0] * W, y: p[1] * H, s: p[2] * Math.min(70, W / 11), p: k * 1.7, c: k % 2 }; }));
      return function (g, t, dt) {
        g.drawImage(back, 0, 0);
        light(g, t, .9); dust(g, t);
        J.forEach(function (j) {
          var w = t * 1.5 + j.p, squeeze = Math.pow(Math.max(0, Math.sin(w)), 2), s = j.s, rx = s * (1 - .2 * squeeze), ry = s * (.72 + .2 * squeeze), c = j.c ? C.H : C.A, i, k;
          j.y -= (4 + 20 * Math.max(0, Math.cos(w))) * dt * s / 70; if (j.y < -s * 4) j.y = H + s * 2;
          g.save(); g.translate(j.x + Math.sin(t * .13 + j.p) * 30, j.y); g.rotate(Math.sin(t * .17 + j.p) * .15);
          var sun = noise(j.x / 90 + t * .45, j.p) * Math.max(.2, 1 - j.y / H);
          glow(g, 0, 0, s * 2.2, c, .1 + .12 * sun);
          g.lineCap = 'round';
          for (i = 0; i < 18; i++) {   /* fine marginal tentacles, the wave travels down each */
            var u = i / 17 * 2 - 1; g.beginPath(); g.moveTo(u * rx * .95, 0);
            for (k = 1; k <= 16; k++) g.lineTo(u * rx * (.95 - k * .02) + Math.sin(w * .8 - k * .45 + i) * k * s * .012, k * s * (.14 + .05 * hash(i, 2)));
            g.strokeStyle = col(c, .32); g.lineWidth = .8; g.stroke();
          }
          for (i = 0; i < 4; i++) {   /* ruffled oral arms */
            var bx = (i - 1.5) * s * .2, pts = [];
            for (k = 0; k <= 22; k++) pts.push([bx + Math.sin(w - k * .3 + i * 2) * k * s * .012, k * s * .085, s * .11 * (1 - k / 23) * (1 + .5 * Math.sin(k * 1.9 + t * 2 + i))]);
            g.beginPath(); pts.forEach(function (p) { g.lineTo(p[0] - p[2], p[1]); }); pts.reverse().forEach(function (p) { g.lineTo(p[0] + p[2], p[1]); });
            g.fillStyle = col(mix(c, C.F, .3), .24); g.fill();
          }
          function bell() {
            g.beginPath(); g.moveTo(-rx, 0); g.bezierCurveTo(-rx, -ry * 1.35, rx, -ry * 1.35, rx, 0);
            for (var n = 0; n < 8; n++) g.quadraticCurveTo(rx - (n + .5) * rx / 4, ry * .2, rx - (n + 1) * rx / 4, 0);
          }
          var q = g.createRadialGradient(0, -ry * .5, 0, 0, -ry * .3, rx * 1.15);
          q.addColorStop(0, col(mix(c, C.F, .55), .5)); q.addColorStop(.55, col(c, .16)); q.addColorStop(1, col(c, .45));
          bell(); g.fillStyle = q; g.fill(); g.strokeStyle = col(mix(c, C.F, .5), .7); g.lineWidth = 1.2; g.stroke();
          g.beginPath(); g.ellipse(0, -ry * .1, rx * .82, ry * .82, 0, Math.PI * 1.1, Math.PI * 1.75); g.strokeStyle = col(nat([206,246,226]), sun * .7); g.lineWidth = 2.5; g.stroke();
          g.strokeStyle = col(C.F, .16); g.lineWidth = 1;
          for (i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(0, -ry * .9); g.quadraticCurveTo(i * rx * .24, -ry * .75, i * rx * .31, 0); g.stroke(); }
          for (i = 0; i < 4; i++) { g.beginPath(); g.ellipse((i - 1.5) * rx * .24, -ry * .46, rx * .09, ry * .15, (i - 1.5) * .35, 0, 7); g.strokeStyle = col(C.lit, .55); g.lineWidth = 2; g.stroke(); }
          g.restore();
        });
        light(g, t + 40, .2);
      };
    },
    seaweed: function () {
      var back = layer(), g = back.g, i;
      var light = shafts(), dust = water();
      sky(g, C.dark ? [nat([70,148,150]), nat([20,78,94]), nat([6,34,52]), nat([3,16,28])] : [C.B, mix(C.B, C.H, .22), mix(C.B, C.A, .34)]);
      ridge(g, H * .97, H * .09, 190, 2, col(leaf(mix(C.deep, C.H, .12))));
      var plants = Array.from({ length: W / 16 | 0 }, function (_, i) {
        var x = rnd(0, W), side = Math.abs(x / W - .5) * 2;   /* taller toward the edges, open water in the middle */
        return { x: x, z: i % 3, h: H * rnd(.12, .3) * (.6 + side * 1.3), kind: rnd(0, 1) < .45, w: rnd(5, 12), p: rnd(0, 9), c: rnd(0, 1) };
      }).sort(function (a, b) { return a.z - b.z; });
      var bubbles = Array.from({ length: 28 }, function () { return [rnd(0, W), rnd(0, H), rnd(1, 3.5)]; });
      return function (g, t) {
        g.drawImage(back, 0, 0); light(g, t, 1);
        plants.forEach(function (p, n) {
          if (n && p.z !== plants[n - 1].z) light(g, t + p.z * 9, .28);   /* light between layers: nearer fronds block it */
          var N = 22, pts = [], k, depth = .3 + p.z * .35, c = C.dark ? mix(C.B, mix(C.A, C.H, p.c), depth * .55) : mix(C.B, mix(mix(C.A, C.H, p.c), C.F, .35), .4 + depth * .6);
          for (k = 0; k <= N; k++) { var u = k / N; pts.push([p.x + (Math.sin(t * .7 + p.p - u * 3.2) * 26 + Math.sin(t * .31 + p.x / 200) * 22) * u * u * (.5 + depth), H - u * p.h, u]); }
          g.fillStyle = col(c);
          if (p.kind) {   /* kelp: stem with paired, curling blades */
            g.strokeStyle = col(c); g.lineWidth = 3 * depth + 1; g.beginPath(); pts.forEach(function (q) { g.lineTo(q[0], q[1]); }); g.stroke();
            for (k = 3; k < N; k += 2) {
              var q = pts[k], d = k % 4 === 1 ? 1 : -1, len = p.w * 5 * depth * (1 - q[2] * .5), sw = Math.sin(t * .9 + k + p.p) * 6;
              g.beginPath(); g.moveTo(q[0], q[1]); g.bezierCurveTo(q[0] + d * len * .3, q[1] - len * .5, q[0] + d * len, q[1] - len * .5, q[0] + d * len * 1.15 + sw, q[1] - len);
              g.bezierCurveTo(q[0] + d * len * .55, q[1] - len * .35, q[0] + d * len * .4, q[1], q[0], q[1] + 4); g.fill();
            }
          } else {   /* ribbon grass: tapered, twisting blade with a midrib */
            function half(q) { return p.w * depth * (1 - q[2]) * (.75 + .35 * Math.sin(q[2] * 14 + p.p)) + .4; }
            g.beginPath(); pts.forEach(function (q) { g.lineTo(q[0] - half(q), q[1]); }); pts.slice().reverse().forEach(function (q) { g.lineTo(q[0] + half(q), q[1]); }); g.fill();
            g.strokeStyle = col(C.F, .12 * depth); g.lineWidth = 1; g.beginPath(); pts.forEach(function (q) { g.lineTo(q[0], q[1]); }); g.stroke();
          }
        });
        dust(g, t);
        g.strokeStyle = col(C.F, .3); g.lineWidth = 1;
        bubbles.forEach(function (b) { g.beginPath(); g.arc(b[0] + Math.sin(t + b[1]) * 5, H - (b[1] + t * b[2] * 9) % H, b[2], 0, 7); g.stroke(); });
      };
    },
    forest: function () {
      var back = layer(), g = back.g, far = mix(C.B, mix(C.A, C.F, .4), .3);
      sky(g, [C.B, mix(C.B, far, .8), far]); glow(g, W * .7, H * .22, H * .5, C.lit, .22);
      function pine(q, x, base, h) {
        q.fillRect(x - h * .008, base - h * .9, h * .016 + 1, h * .9);
        q.beginPath();
        for (var y = 0; y < 1; y += .035) {   /* uneven drooping boughs */
          var yy = base - h + y * h * .9, w = h * .2 * Math.pow(y, .75) * rnd(.7, 1.25) + 1;
          q.moveTo(x, yy - h * .035);
          q.quadraticCurveTo(x + w * .45, yy, x + w, yy + h * rnd(.02, .05)); q.lineTo(x + w * .5, yy + h * .022); q.lineTo(x + w * .3, yy + h * .045);
          q.lineTo(x, yy + h * .025);
          q.lineTo(x - w * .3, yy + h * .048); q.lineTo(x - w * .55, yy + h * .02); q.lineTo(x - w * rnd(.9, 1.1), yy + h * rnd(.02, .05)); q.quadraticCurveTo(x - w * .45, yy, x, yy - h * .035);
        }
        q.fill();
      }
      var layers = [0, 1, 2, 3, 4].map(function (i) {
        var c = layer(), q = c.g, d = i / 4, base = H * (.66 + d * .36), x;
        q.fillStyle = col(mix(far, C.dark ? C.deep : mix(C.A, C.F, .55), .15 + d * .8));
        for (x = -20; x < W + 20; x += rnd(12, 34) * (1 + d)) {
          var edge = i > 2 ? .35 + Math.pow(Math.abs(x / W - .5) * 2, 2) : 1;
          pine(q, x, base + rnd(0, 20), H * rnd(.12, .28) * (.7 + d) * edge);
        }
        ridge(q, base + 14, H * .04, 140, i * 3, q.fillStyle);
        return c;
      });
      var fog = cloud(far, mix(far, C.F, .25), .16, 21);
      var birds = flock(20, .08, .7);
      function fly(g, t, lo, hi) {
        birds.forEach(function (b) {
          if (b.z < lo || b.z >= hi) return;
          g.fillStyle = col(mix(far, nat([20,24,26]), .35 + .65 * b.z), .5 + .4 * b.z);
          flyer(g, b, t, bird, 4 + 12 * b.z);
        });
      }
      return function (g, t) {
        g.drawImage(back, 0, 0);
        layers.forEach(function (c, i) { g.drawImage(c, 0, 0); if (i === 1) fly(g, t, 0, .25); if (i === 2) fly(g, t, .25, .6); if (i < 4) drift(g, fog, H * (.45 + i * .11), H * .34, 5 + i * 4, t + i * 190, .75 - i * .1); });
        drift(g, fog, H * .82, H * .3, 11, t + 60, .3);
        fly(g, t, .6, 2);
      };
    },
    kelp: function () {
      var back = layer(), g = back.g, i;
      sky(g, C.dark ? [nat([92,168,160]), nat([18,82,94]), nat([3,20,30])] : [C.B, mix(C.B, C.H, .22), mix(C.B, C.A, .34)]);
      var light = shafts(), dust = water();
      ridge(g, H * .96, H * .16, 150, 5, col(leaf(nat([22,42,34]))));
      var plants = [], n = Math.max(9, W / 85 | 0);
      for (i = 0; i < n; i++) { var u = (i + rnd(.1, .9)) / n; plants.push({ x: u * W, z: i % 3, h: H * rnd(.6, 1.05) * (.55 + Math.abs(u - .5)), p: rnd(0, 9) }); }
      plants.sort(function (a, b) { return a.z - b.z; });
      return function (g, t) {
        g.drawImage(back, 0, 0); light(g, t, 1);
        plants.forEach(function (p, n) {
          if (n && p.z !== plants[n - 1].z) light(g, t + p.z * 9, .28);
          var d = .45 + p.z * .28, c = leaf(mix(nat([20,74,80]), nat([106,110,34]), d * d)), hi = mix(c, nat([206,184,82]), .5 * d), k, pts = [];
          for (k = 0; k <= 26; k++) { var u = k / 26; pts.push([p.x + Math.sin(t * .45 + p.p - u * 4) * 38 * u * d + Math.sin(u * 7 + p.p) * 10, H - u * p.h]); }
          g.strokeStyle = col(mix(c, C.deep, .3)); g.lineWidth = 5 * d; g.beginPath(); pts.forEach(function (q) { g.lineTo(q[0], q[1]); }); g.stroke();
          for (k = 2; k < 26; k++) {
            var q = pts[k], side = k % 2 ? 1 : -1, len = (50 + 45 * hash(k, p.p)) * d, a = Math.sin(t * .6 + k * .7 + p.p) * .18 + .5 + hash(p.p, k) * .5,
              ex = q[0] + side * len * Math.cos(a), ey = q[1] - len * Math.sin(a), w = len * .15;
            g.fillStyle = grad(g, q[0], q[1], ex, ey, [col(mix(c, C.deep, .3)), col(c), col(hi, .85)]);
            g.beginPath(); g.moveTo(q[0], q[1]);
            g.bezierCurveTo(q[0] + side * len * .15, q[1] - w * 2.2, ex - side * len * .35, ey - w, ex, ey);
            g.bezierCurveTo(ex - side * len * .2, ey + w * 1.7, q[0] + side * len * .35, q[1] + w * .7, q[0], q[1]); g.fill();
            g.strokeStyle = col(hi, .45); g.lineWidth = .8; g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(q[0] + side * len * .35, q[1] - w, ex, ey); g.stroke();
            g.fillStyle = col(hi, .8); g.beginPath(); g.ellipse(q[0] + side * 5 * d, q[1] - 3, 5 * d, 3.5 * d, side * -.6, 0, 7); g.fill();
          }
        });
        dust(g, t);
      };
    },
    bliss: function () {
      var back = layer(), land = layer(), g = back.g, l = land.g, i;
      sky(g, [nat([36,92,190]), nat([82,144,224]), nat([170,208,244]), nat([214,232,246])]);
      function puff(flat) {   /* sunlit cumulus with a shaded, flat base */
        var w = 260, h = 150, c = canvas(w, h), q = c.getContext('2d'), im = q.createImageData(w, h), den = new Float32Array(w * h), L = [], x, y, k;
        for (k = 0; k < 24; k++) { var up = rnd(0, 1); L.push([w / 2 + rnd(-1, 1) * (86 - up * 55), h * (.68 - up * flat), rnd(16, 40) * (1 - up * .3)]); }
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
          var u = x + (fbm(x / 22, y / 22) - .5) * 30, v = y + (fbm(x / 22 + 7, y / 22) - .5) * 30, d = 0;
          for (k = 0; k < L.length; k++) d = Math.max(d, 1 - Math.hypot(u - L[k][0], v - L[k][1]) / L[k][2]);
          den[y * w + x] = Math.max(0, d > 0 ? d + (fbm(x / 10, y / 10) - .5) * .5 * Math.min(1, d * 5) : 0) * Math.max(0, Math.min(1, (h * .77 - y) / 14));
        }
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
          k = y * w + x;
          var lit = Math.max(0, Math.min(1, (den[k] - den[Math.max(0, y - 9) * w + Math.max(0, x - 4)]) * 2 + .86 - Math.pow(y / h, 3) * 1.1)),
            m = mix(nat([142,168,206]), nat([255,253,246]), lit);
          im.data.set([m[0], m[1], m[2], Math.min(1, den[k] * 2.6) * 250], k * 4);
        }
        q.putImageData(im, 0, 0); return c;
      }
      var P = [puff(.4), puff(.3), puff(.22)];
      var clouds = [[.02, .06, 1.5, 0, 3], [.34, .2, .8, 1, 2], [.58, .03, 1.25, 2, 2.6], [.82, .25, .65, 0, 1.6], [.2, .4, .42, 2, 1], [.66, .42, .5, 1, 1.1], [.96, .1, 1, 1, 2.2]];
      function hill(pts, base, shade, detail) {
        function top(x) {
          var u = x / W, k = 1; while (k < pts.length - 1 && u > pts[k][0]) k++;
          var a = pts[k - 1], b = pts[k], f = Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0]))); f = f * f * (3 - 2 * f);
          return H * (a[1] + (b[1] - a[1]) * f) + (fbm(x / 90, pts[0][1] * 9) - .5) * 7;
        }
        l.save(); l.beginPath(); l.moveTo(0, H); for (var x = 0; x <= W + 4; x += 4) l.lineTo(x, top(x)); l.lineTo(W, H); l.closePath();
        var hi = H; pts.forEach(function (p) { hi = Math.min(hi, p[1] * H); });
        l.fillStyle = grad(l, 0, hi, 0, H, [col(base), col(mix(base, shade, .35)), col(shade)]); l.fill(); l.clip();
        for (var k = 0; k < W * H / 9000; k++) {   /* broad patches of sun and shade */
          var px = rnd(0, W), py = rnd(top(px), H);
          l.save(); l.translate(px, py); l.scale(3, 1); glow(l, 0, 0, rnd(12, 46), rnd(0, 1) < .55 ? shade : nat([176,206,58]), rnd(.1, .34)); l.restore();
        }
        for (k = 0; k < W * detail; k++) {   /* grass blades, longer as they get nearer */
          var gx = rnd(0, W), t = top(gx), d = Math.pow(rnd(0, 1), 1.4), gy = t + d * (H - t), len = 1.5 + d * 8 * gy / H;
          l.strokeStyle = col(mix(nat([38,84,14]), nat([190,214,70]), rnd(0, 1)), rnd(.25, .75)); l.lineWidth = .7 + d * .6; l.beginPath(); l.moveTo(gx, gy); l.lineTo(gx + rnd(-2, 3), gy - len); l.stroke();
        }
        l.restore();
      }
      ridge(l, H * .66, H * .09, 190, 8, col(nat([92,132,170])));
      hill([[0, .7], [.3, .64], [.55, .69], [.8, .61], [1, .65]], nat([104,152,62]), nat([52,96,44]), 3);
      hill([[0, .72], [.18, .63], [.34, .6], [.62, .78], [.82, .76], [1, .7]], nat([128,178,34]), nat([40,92,16]), 8);
      hill([[0, .93], [.3, .86], [.52, .84], [.74, .9], [1, .82]], nat([112,162,28]), nat([28,68,10]), 7);
      for (i = 0; i < W / 4; i++) { l.fillStyle = col(nat([250,220,60]), rnd(.4, .9)); l.fillRect(rnd(0, W), H - Math.pow(rnd(0, 1), 2) * H * .14, 2, 2); }
      var planes = [[.13, 1, 34, 0], [.3, -1, 26, 37]];
      return function (g, t) {
        g.drawImage(back, 0, 0);
        planes.forEach(function (p) {
          var span = W * 1.9, x = (t * p[2] + p[3] * p[2] + W * .5) % span - W * .2, y = H * p[0];
          function at(px) { return y - (px / W) * H * .06; }
          g.lineCap = 'round';
          for (var k = 0; k < 40; k++) {   /* older contrail is wider, fainter and more ragged */
            var a = x - 10 - k * W * .011, b = a - W * .011, age = k / 40, wob = (noise(k * .45 + p[3], 3) - .5) * age * 9;
            g.strokeStyle = col(nat([255,255,255]), .75 * Math.pow(1 - age, 1.5)); g.lineWidth = 1.2 + age * 9;
            if (b > -W && a < W * 1.2) { g.beginPath(); var xa = p[1] > 0 ? a : W - a, xb = p[1] > 0 ? b : W - b; g.moveTo(xa, at(a) + wob); g.lineTo(xb, at(b) + wob); g.stroke(); }
          }
          g.save(); g.translate(p[1] > 0 ? x : W - x, at(x)); g.scale(p[1], 1); g.fillStyle = col(nat([236,240,248]));
          g.beginPath(); g.ellipse(0, 0, 9, 1.5, -.03, 0, 7); g.moveTo(1, 0); g.lineTo(-5, 5); g.lineTo(-2, 0); g.lineTo(-4, -4); g.moveTo(-7, 0); g.lineTo(-10, -4); g.lineTo(-9, 0); g.fill(); g.restore();
        });
        clouds.forEach(function (c) {
          var w = c[2] * Math.min(420, W * .3), span = W + w * 2, x = (c[0] * W + (t - 20) * c[4] * 1.6 + w) % span - w;
          g.drawImage(P[c[3]], x, c[1] * H, w, w * .58);
        });
        g.drawImage(land, 0, 0);
      };
    },
    sunrise: function () {
      var back = layer(), g = back.g, sx = W * .64;
      sky(g, [nat([34,54,96]), nat([86,104,148]), nat([214,146,132]), nat([250,180,104]), nat([255,204,128])]);
      var layers = [0, 1, 2, 3, 4, 5].map(function (i) {
        var c = layer(), q = c.g, d = i / 5, base = H * (.62 + d * .34), amp = H * (.22 - d * .05), pts = [], x;
        var body = i < 3 ? mix(nat([226,146,118]), nat([128,104,136]), i / 2) : mix(nat([88,86,126]), nat([14,24,48]), (i - 3) / 2);
        for (x = 0; x <= W + 3; x += 3) { var n = 1 - Math.abs(fbm(x / (300 - i * 20) + i * 7, i) * 2 - 1); pts.push(base - Math.pow(n, 2.2) * amp * 1.5 - fbm(x / 36, i + 3) * amp * .14); }
        q.beginPath(); q.moveTo(0, H); pts.forEach(function (y, k) { q.lineTo(k * 3, y); }); q.lineTo(W, H); q.closePath();
        q.fillStyle = grad(q, 0, base - amp, 0, base + H * .12, [col(body), col(mix(body, nat([190,150,160]), .45 * (1 - d)))]); q.fill(); texture(q, .16);
        if (i > 2) pts.forEach(function (y, k) {   /* conifer fringe on the near ridges */
          if (hash(k, i) > .45) return;
          var h = 3 + hash(i, k) * (i - 2) * 9; q.fillStyle = col(body); q.beginPath(); q.moveTo(k * 3, y - h); q.lineTo(k * 3 + h * .24, y + 4); q.lineTo(k * 3 - h * .24, y + 4); q.fill();
        });
        return c;
      });
      var mist = cloud(nat([180,150,170]), nat([250,204,176]), .17, 91), wisps = cloud(nat([176,118,128]), nat([255,212,160]), .3, 47);
      return function (g, t) {
        var rise = .5 - .5 * Math.cos((t - 20) / 45), sy = H * (.47 - rise * .09);   /* slow dawn: about four and a half minutes per cycle */
        g.drawImage(back, 0, 0);
        glow(g, sx, sy, H * (.55 + rise * .2), nat([255,196,112]), .5 + rise * .25);
        g.fillStyle = col(nat([255,238,200])); g.beginPath(); g.arc(sx, sy, Math.min(W, H) * .03, 0, 7); g.fill();
        drift(g, wisps, H * .12, H * .34, 3, t + 80, .65);
        layers.forEach(function (c, i) { g.drawImage(c, 0, 0); if (i < 5) drift(g, mist, H * (.53 + i * .078), H * .2, 3 + i * 2, t + i * 170, .62 - i * .07); });
        glow(g, sx, H * .62, H * .5, nat([255,170,110]), rise * .12);
      };
    },
    rancho: function () {
      var back = layer(), land = layer(), g = back.g, l = land.g;
      sky(g, [nat([104,154,214]), nat([162,196,232]), nat([232,224,222]), nat([250,214,178])]);
      function shape(pts, top, bottom) {
        l.beginPath(); l.moveTo(0, H); l.lineTo(0, pts[0] * H);
        var step = W / (pts.length - 1), i;
        for (i = 1; i < pts.length; i++) l.bezierCurveTo((i - .55) * step, pts[i - 1] * H, (i - .45) * step, pts[i] * H, i * step, pts[i] * H);
        l.lineTo(W, H); l.closePath();
        l.fillStyle = grad(l, 0, Math.min.apply(null, pts) * H, 0, Math.min(H, Math.max.apply(null, pts) * H + H * .2), [col(top), col(bottom)]); l.fill();
      }
      function folds(n, light, dark, reach) {   /* soft spurs and gullies sculpting the slope just drawn */
        l.save(); l.clip();
        for (var k = 0; k < n; k++) {
          var x = rnd(-.05, 1.05) * W, y = rnd(.4, .95) * H, r = rnd(.35, 1) * H * reach;
          l.save(); l.translate(x, y); l.rotate(rnd(.35, .75) * (k % 4 < 2 ? 1 : -1)); l.scale(1, .28);
          glow(l, 0, 0, r, k % 2 ? light : dark, .55); l.restore();
        }
        l.restore();
      }
      shape([.56, .44, .47, .34, .4, .5, .45, .53], nat([120,142,192]), nat([196,196,220])); folds(40, nat([214,212,236]), nat([86,108,164]), .2);
      shape([.55, .58, .5, .56, .47, .57, .6, .55], nat([80,108,160]), nat([156,170,202])); folds(44, nat([170,178,214]), nat([52,76,128]), .18);
      shape([.66, .62, .67, .6, .66, .63, .68], nat([112,120,142]), nat([168,152,146]));
      shape([.75, .65, .68, .76, .7, .67], nat([226,172,84]), nat([156,100,52])); folds(36, nat([255,214,130]), nat([140,84,44]), .28);
      shape([.79, .83, .73, .77, .87, .8], nat([238,184,78]), nat([152,94,40])); folds(30, nat([255,222,138]), nat([132,76,32]), .32);
      shape([.93, .86, .93, .97, .88], nat([190,128,50]), nat([92,58,30])); folds(16, nat([238,176,86]), nat([82,48,24]), .24);
      var veil = cloud(nat([232,218,222]), nat([255,244,232]), .24, 37);
      return function (g, t) {
        g.drawImage(back, 0, 0);
        drift(g, veil, H * .03, H * .34, 2.5, t + 60, .55);
        g.drawImage(land, 0, 0);
        drift(g, veil, H * .52, H * .13, 4, t + 400, .2);
        glow(g, W * (.35 + .12 * Math.sin(t / 37)), H * .55, H * .55, nat([255,224,170]), .1 + .05 * Math.sin(t / 23));
      };
    },
    fungal: function () {
      var back = layer(), g = back.g, i, far = nat([46,84,88]), spr = sprite(nat([130,240,205])), caps = [];
      sky(g, C.dark ? [nat([5,12,14]), nat([20,42,44]), nat([10,20,18])] : [C.B, mix(C.B, C.H, .2), mix(C.B, C.A, .3)]); glow(g, W * .55, H * .28, H * .75, nat([120,170,165]), .45);
      for (i = 0; i < 22; i++) {   /* receding trunks with bark */
        var d = i / 22, x = rnd(0, W), w = (8 + 55 * d * d) * (Math.abs(x / W - .5) + .4);
        g.fillStyle = col(mix(far, nat([12,14,12]), .2 + d * .78)); g.beginPath(); g.moveTo(x - w * .4, 0); g.lineTo(x + w * .4, 0); g.quadraticCurveTo(x + w * .45, H * .75, x + w * 1.3, H); g.lineTo(x - w * 1.3, H); g.quadraticCurveTo(x - w * .45, H * .75, x - w * .4, 0); g.fill();
        g.strokeStyle = col(C.F, .04 + .03 * d); g.lineWidth = 1; for (var k = 0; k < 5; k++) { var bx = x + rnd(-.3, .3) * w, by = rnd(0, H * .7); g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + rnd(-6, 6), by + 60, bx + rnd(-5, 5), by + rnd(80, 180)); g.stroke(); }
      }
      ridge(g, H * .94, H * .13, 130, 3, col(nat([20,30,16])));
      function fern(x, y, len, dir) {
        g.strokeStyle = col(mix(nat([20,44,26]), nat([74,122,58]), rnd(0, 1))); g.lineCap = 'round';
        for (var k = 1; k < 22; k++) {
          var u = k / 22, px = x + dir * len * u * .8, py = y - len * Math.sin(u * 2.3) * .65, s = len * .2 * (1 - u);
          g.lineWidth = 3.5 * (1 - u) + .6; g.beginPath(); g.moveTo(px - dir * s * .4, py - s); g.quadraticCurveTo(px, py - s * .3, px, py); g.quadraticCurveTo(px + dir * s * .3, py + s * .3, px + dir * s * .2, py + s); g.stroke();
        }
      }
      for (i = 0; i < 46; i++) fern(rnd(0, W), H * rnd(.9, 1.02), rnd(45, 140), i % 2 ? 1 : -1);
      function shroom(x, y, s, lean) {
        var tx = x + lean * s, ty = y - s * 1.5, c = leaf(mix(nat([142,62,34]), nat([206,152,82]), rnd(0, 1))), cream = C.dark ? nat([226,214,184]) : mix(C.B, C.A, .35);
        g.fillStyle = grad(g, x - s * .2, 0, x + s * .2, 0, [col(nat([74,68,54])), col(cream), col(nat([96,86,66]))]);
        g.beginPath(); g.moveTo(x - s * .2, y); g.quadraticCurveTo(x - s * .02, y - s * .7, tx - s * .09, ty); g.lineTo(tx + s * .09, ty); g.quadraticCurveTo(x + s * .16, y - s * .7, x + s * .2, y); g.fill();
        g.save(); g.translate(tx, ty); g.rotate(lean * .3);
        g.fillStyle = col(mix(cream, nat([60,40,26]), .5)); g.beginPath(); g.ellipse(0, 0, s * .88, s * .19, 0, 0, 7); g.fill();
        g.strokeStyle = col(cream, .7); g.lineWidth = .8; for (var k = -13; k <= 13; k++) { g.beginPath(); g.moveTo(k * s * .006, s * .02); g.quadraticCurveTo(k * s * .04, s * .17, k * s * .064, s * .04 * (1 - Math.abs(k) / 13)); g.stroke(); }
        var q = g.createRadialGradient(-s * .25, -s * .5, 0, 0, -s * .2, s);
        q.addColorStop(0, col(mix(c, cream, .6))); q.addColorStop(.45, col(c)); q.addColorStop(1, col(mix(c, nat([30,14,10]), .7)));
        g.fillStyle = q; g.beginPath(); g.moveTo(-s * .92, 0); g.bezierCurveTo(-s * .85, -s * .55, -s * .42, -s * .8, 0, -s * .8); g.bezierCurveTo(s * .42, -s * .8, s * .85, -s * .55, s * .92, 0); g.quadraticCurveTo(0, -s * .2, -s * .92, 0); g.fill();
        g.save(); g.clip();   /* mottled skin and a cool rim light */
        for (k = 0; k < s * 7; k++) { g.fillStyle = col(k % 2 ? cream : nat([48,20,10]), rnd(.05, .24)); g.fillRect(rnd(-.92, .92) * s, rnd(-.82, 0) * s, rnd(.6, 2.4), rnd(.6, 2)); }
        g.strokeStyle = col(nat([150,220,205]), .4); g.lineWidth = s * .08; g.stroke(); g.restore();
        for (k = 0; k < 16; k++) { g.fillStyle = col(cream, rnd(.15, .55)); g.beginPath(); g.ellipse(rnd(-.6, .6) * s, rnd(-.68, -.25) * s, rnd(.015, .05) * s, rnd(.01, .03) * s, 0, 0, 7); g.fill(); }
        g.restore(); caps.push([tx, ty - s * .2, s]);
      }
      var u = Math.min(W / 1100, H / 650);
      [[.07, 96, .2], [.13, 58, .45], [.02, 40, -.3], [.19, 30, .2], [.91, 84, -.25], [.84, 48, -.45], [.97, 56, .15], [.78, 26, -.1], [.33, 17, -.2], [.355, 24, .15], [.64, 20, .25], [.665, 13, -.2]].forEach(function (m) { shroom(m[0] * W, H * .98 - rnd(0, 18), m[1] * u * 1.25, m[2]); });
      for (i = 0; i < 24; i++) { var side = i % 2 ? rnd(0, .25) : rnd(.75, 1); fern(side * W, H * 1.03, rnd(60, 120), side < .5 ? 1 : -1); }
      for (i = 0; i < W * 5; i++) { var mx = rnd(0, W), my = H - Math.pow(rnd(0, 1), 1.7) * H * (.05 + fbm(mx / 110, 8) * .09); g.fillStyle = col(mix(nat([20,34,14]), nat([112,142,54]), rnd(0, 1)), rnd(.35, .9)); g.fillRect(mx, my, rnd(1, 3), rnd(1, 3)); }
      var fog = cloud(far, mix(far, nat([190,220,210]), .25), .18, 77), spores = Array.from({ length: 90 }, function (_, i) { return { c: i % caps.length, o: rnd(0, 1), x: rnd(-1.4, 1.4), r: rnd(3, 9) }; });
      return function (g, t) {
        g.drawImage(back, 0, 0);
        drift(g, fog, H * .62, H * .42, 5, t, .3);
        caps.forEach(function (c, i) { g.globalAlpha = .13 + .06 * Math.sin(t * .6 + i); g.drawImage(spr, c[0] - c[2] * 1.8, c[1] - c[2] * 1.8, c[2] * 3.6, c[2] * 3.6); });
        spores.forEach(function (s) {
          var c = caps[s.c], u = (t * .035 + s.o) % 1;
          g.globalAlpha = Math.sin(u * Math.PI) * .75; g.drawImage(spr, c[0] + s.x * c[2] + Math.sin(t * .5 + s.o * 20) * 18 * u, c[1] - u * H * .35, s.r, s.r);
        });
        g.globalAlpha = 1;
      };
    }
  };

  /* ---------- engine ---------- */
  function build(s) {
    var k = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight; palette(); lightVariant(s.name); seed = s.seed;
    s.el.width = W * k; s.el.height = H * k; s.g.setTransform(k, 0, 0, k, 0, 0);
    s.draw = SCENES[s.name](s.keep);
    s.draw(s.g, s.t, 0);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    var s = cur; if (!s) return;
    if (now - s.last < 32) return;
    var dt = Math.min(.05, (now - s.last) / 1000); s.last = now;
    if (document.hidden || still.matches || root.classList.contains('fx-off')) return;
    s.t += dt; s.draw(s.g, s.t, dt);
  }
  var reT = 0;
  function rebuild(e) {
    clearTimeout(reT);
    reT = setTimeout(function () {
      if (!cur) return;
      if (e === 'resize') cur.keep = {};
      else {
        var ghost = canvas(cur.el.width, cur.el.height);
        ghost.getContext('2d').drawImage(cur.el, 0, 0);
        ghost.style.cssText = cur.el.style.cssText + ';opacity:1';
        cur.el.after(ghost);
        build(cur);
        void ghost.offsetWidth; ghost.style.opacity = 0;
        setTimeout(function () { ghost.remove(); }, 950);
        return;
      }
      build(cur);
    }, 150);
  }
  new MutationObserver(function () { rebuild('theme'); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('resize', function () { rebuild('resize'); });

  /* the finish uses fine grain only: soft mottling would show as a repeating tile over open sky */
  var fine = canvas(256, 256), fq = fine.getContext('2d'), fim = fq.createImageData(256, 256);
  for (var n = 0; n < 65536; n++) { var v = 128 + (Math.random() - .5) * 46; fim.data.set([v, v, v, 255], n * 4); }
  fq.putImageData(fim, 0, 0);
  var finish = document.createElement('div');
  finish.style.cssText = 'position:absolute;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity .9s;mix-blend-mode:soft-light;background:url(' + fine.toDataURL() + '),radial-gradient(ellipse at 50% 40%,#80808000 45%,#0007 100%)';
  scene.appendChild(finish);

  function set(next) {
    if (!SCENES[next]) next = 'original';
    if (next === mode) return;
    mode = next; cancelAnimationFrame(raf); clearTimeout(hideT);
    var old = cur; cur = null;
    if (old) { old.el.style.opacity = 0; setTimeout(function () { old.el.remove(); }, 950); }
    finish.style.opacity = next === 'original' ? 0 : .5;
    function originals(v) { ['space-back', 'space-astronaut', 'space-front'].forEach(function (id) { var n = document.getElementById(id); if (n) n.style.visibility = v; }); }
    if (next === 'original') { window.__wpOn = false; originals(''); return; }
    var el = canvas(1, 1);
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity ' + (still.matches ? 0 : .9) + 's';
    scene.appendChild(el);
    cur = { name: next, el: el, g: el.getContext('2d'), keep: {}, seed: 7919, t: 20, last: performance.now() };
    build(cur);
    void el.offsetWidth; el.style.opacity = 1;
    hideT = setTimeout(function () { originals('hidden'); window.__wpOn = true; }, 950);
    raf = requestAnimationFrame(loop);
  }
  window.Wallpapers = { set: set };
})();
