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
  function stars(g, n, maxY) { for (var i = 0; i < n; i++) { g.fillStyle = col(C.F, rnd(.1, .7)); g.beginPath(); g.arc(rnd(0, W), rnd(0, maxY), rnd(.3, 1.2), 0, 7); g.fill(); } }
  function ridge(g, base, amp, scale, off, color) { g.fillStyle = color; g.beginPath(); g.moveTo(0, H); for (var x = 0; x <= W + 4; x += 4) g.lineTo(x, base - fbm(x / scale + off, off) * amp); g.lineTo(W, H); g.fill(); }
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
      return function (g, t) {
        g.drawImage(back, 0, 0);
        g.fillStyle = col(mix(C.B, C.deep, .5)); g.fillRect(0, hz, W, H - hz);
        g.globalCompositeOperation = C.dark ? 'lighter' : 'source-over';
        for (var k = 0; k < 3; k++) for (var x = 0; x < W; x += 4) {
          var y = H * (.34 + k * .08) + (fbm(x / 340 + t * .025 + k * 7, k) - .5) * H * .5,
            h = H * (.18 + .3 * fbm(x / 120 - t * .04, k + 3)), ray = fbm(x / 26 + t * .12, k + 11),
            a = Math.max(0, fbm(x / 260 - t * .02, k * 5) - .22) * ray * 2.1;
          g.globalAlpha = Math.min(.8, a); g.drawImage(strips[k], x, y - h, 4.6, h);
          if (x % 8 === 0) { g.globalAlpha = Math.min(.25, a * .3); g.drawImage(strips[k], x + Math.sin(t + y / 9) * 3, hz + (hz - y) * .45, 8, h * .4); }
        }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        g.drawImage(front, 0, 0);
      };
    },
    topography: function () {
      var cell = 10, nx = Math.ceil(W / cell) + 1, ny = Math.ceil(H / cell) + 1, f = new Float32Array(nx * ny), tint = canvas(nx, ny), tg = tint.getContext('2d'), acc = 9, cache = layer();
      function render(t) {
        var g = cache.g, x, y, im = tg.createImageData(nx, ny);
        for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) f[y * nx + x] = fbm(x / 34 + t * .006, y / 34 + t * .003);
        for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) {
          var i = y * nx + x, v = f[i], shade = (v - f[i + (x < nx - 1 ? 1 : 0) + (y < ny - 1 ? nx : 0)]) * 9,
            c = mix(mix(C.B, C.A, Math.max(0, v - .25) * .3), shade > 0 ? C.F : C.deep, Math.min(.09, Math.abs(shade) * .5));
          im.data.set([c[0], c[1], c[2], 255], i * 4);
        }
        tg.putImageData(im, 0, 0); g.drawImage(tint, 0, 0, nx * cell, ny * cell);
        for (var n = 4; n < 36; n++) {
          var L = n / 40, major = n % 5 === 0;
          g.beginPath();
          for (y = 0; y < ny - 1; y++) for (x = 0; x < nx - 1; x++) {
            var k = y * nx + x, a = f[k], b = f[k + 1], c2 = f[k + nx + 1], d = f[k + nx], p = [];
            if (a < L !== b < L) p.push([x + (L - a) / (b - a), y]);
            if (b < L !== c2 < L) p.push([x + 1, y + (L - b) / (c2 - b)]);
            if (d < L !== c2 < L) p.push([x + (L - d) / (c2 - d), y + 1]);
            if (a < L !== d < L) p.push([x, y + (L - a) / (d - a)]);
            for (var q = 0; q + 1 < p.length; q += 2) { g.moveTo(p[q][0] * cell, p[q][1] * cell); g.lineTo(p[q + 1][0] * cell, p[q + 1][1] * cell); }
          }
          g.lineWidth = major ? 1.5 : .7; g.strokeStyle = col(major ? C.H : C.A, major ? .5 : .28); g.stroke();
        }
      }
      return function (g, t, dt) { acc += dt; if (acc > .25) { acc = 0; render(t); } g.drawImage(cache, 0, 0); };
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
      return function (g, t) {
        g.drawImage(back, 0, 0);
        drift(g, L[0], H * .02, H * .55, 4, t + 40, .75);
        drift(g, L[1], H * .3, H * .6, 8, t + 130, .9);
        drift(g, L[2], H * .58, H * .6, 13, t + 260, 1);
        ridge(g, H * .97, H * .12, 260, 6, col(C.deep));
      };
    },
    jellyfish: function (keep) {
      var back = layer(), g = back.g, i;
      sky(g, [mix(C.B, C.A, .2), C.B, C.deep]);
      for (i = 0; i < 6; i++) { var x = rnd(0, W); g.fillStyle = grad(g, x, 0, x - H * .2, H * .8, [col(C.lit, .09), col(C.lit, 0)]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rnd(30, 110), 0); g.lineTo(x - H * .1, H * .85); g.lineTo(x - H * .35, H * .85); g.fill(); }
      var J = keep.j || (keep.j = [[.14, .4, 1], [.82, .3, 1.25], [.68, .72, .65], [.3, .8, .5], [.5, .18, .35]].map(function (p, k) { return { x: p[0] * W, y: p[1] * H, s: p[2] * Math.min(70, W / 11), p: k * 1.7, c: k % 2 }; }));
      var snow = keep.s || (keep.s = Array.from({ length: 130 }, function () { return [rnd(0, W), rnd(0, H), rnd(.4, 1.6)]; }));
      return function (g, t, dt) {
        g.drawImage(back, 0, 0);
        g.fillStyle = col(C.F, .22);
        snow.forEach(function (s) { g.fillRect((s[0] + Math.sin(t * .2 + s[1]) * 9), (s[1] + t * s[2] * 4) % H, s[2], s[2]); });
        J.forEach(function (j) {
          var w = t * 1.5 + j.p, squeeze = Math.pow(Math.max(0, Math.sin(w)), 2), s = j.s, rx = s * (1 - .2 * squeeze), ry = s * (.72 + .2 * squeeze), c = j.c ? C.H : C.A, i, k;
          j.y -= (4 + 20 * Math.max(0, Math.cos(w))) * dt * s / 70; if (j.y < -s * 4) j.y = H + s * 2;
          g.save(); g.translate(j.x + Math.sin(t * .13 + j.p) * 30, j.y); g.rotate(Math.sin(t * .17 + j.p) * .15);
          glow(g, 0, 0, s * 2.2, c, .16);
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
          g.strokeStyle = col(C.F, .16); g.lineWidth = 1;
          for (i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(0, -ry * .9); g.quadraticCurveTo(i * rx * .24, -ry * .75, i * rx * .31, 0); g.stroke(); }
          for (i = 0; i < 4; i++) { g.beginPath(); g.ellipse((i - 1.5) * rx * .24, -ry * .46, rx * .09, ry * .15, (i - 1.5) * .35, 0, 7); g.strokeStyle = col(C.lit, .55); g.lineWidth = 2; g.stroke(); }
          g.restore();
        });
      };
    },
    seaweed: function () {
      var back = layer(), g = back.g, i;
      sky(g, [mix(C.B, C.A, .22), C.B, C.deep]);
      for (i = 0; i < 7; i++) { var x = rnd(0, W); g.fillStyle = grad(g, x, 0, x + H * .15, H, [col(C.lit, .1), col(C.lit, 0)]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rnd(30, 100), 0); g.lineTo(x + H * .4, H); g.lineTo(x + H * .15, H); g.fill(); }
      ridge(g, H * .97, H * .09, 190, 2, col(mix(C.deep, C.H, .12)));
      var plants = Array.from({ length: W / 16 | 0 }, function (_, i) {
        var x = rnd(0, W), side = Math.abs(x / W - .5) * 2;   /* taller toward the edges, open water in the middle */
        return { x: x, z: i % 3, h: H * rnd(.12, .3) * (.6 + side * 1.3), kind: rnd(0, 1) < .45, w: rnd(5, 12), p: rnd(0, 9), c: rnd(0, 1) };
      }).sort(function (a, b) { return a.z - b.z; });
      var bubbles = Array.from({ length: 28 }, function () { return [rnd(0, W), rnd(0, H), rnd(1, 3.5)]; });
      return function (g, t) {
        g.drawImage(back, 0, 0);
        plants.forEach(function (p) {
          var N = 22, pts = [], k, depth = .3 + p.z * .35, c = mix(C.B, mix(C.A, C.H, p.c), depth * (C.dark ? .55 : .5));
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
      return function (g, t) {
        g.drawImage(back, 0, 0);
        layers.forEach(function (c, i) { g.drawImage(c, 0, 0); if (i < 4) drift(g, fog, H * (.45 + i * .11), H * .34, 5 + i * 4, t + i * 190, .75 - i * .1); });
        drift(g, fog, H * .82, H * .3, 11, t + 60, .3);
      };
    },
    kelp: function () {
      var back = layer(), g = back.g, i;
      sky(g, [mix(C.B, C.lit, .4), mix(C.B, C.A, .2), C.deep]);
      for (i = 0; i < 9; i++) { var x = rnd(-100, W); g.fillStyle = grad(g, x, 0, x + H * .2, H * .9, [col(C.lit, .14), col(C.lit, 0)]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rnd(20, 90), 0); g.lineTo(x + H * .48, H); g.lineTo(x + H * .22, H); g.fill(); }
      ridge(g, H * .96, H * .16, 150, 5, col(mix(C.deep, C.A, .14)));
      var plants = [], n = Math.max(9, W / 85 | 0);
      for (i = 0; i < n; i++) { var u = (i + rnd(.1, .9)) / n; plants.push({ x: u * W, z: i % 3, h: H * rnd(.6, 1.05) * (.55 + Math.abs(u - .5)), p: rnd(0, 9) }); }
      plants.sort(function (a, b) { return a.z - b.z; });
      var motes = Array.from({ length: 150 }, function () { return [rnd(0, W), rnd(0, H), rnd(.5, 1.8)]; });
      return function (g, t) {
        g.drawImage(back, 0, 0);
        plants.forEach(function (p) {
          var d = .45 + p.z * .28, c = mix(mix(C.B, C.A, .25), mix(C.deep, mix(C.A, C.H, .3), .42), d), k, pts = [];
          for (k = 0; k <= 26; k++) { var u = k / 26; pts.push([p.x + Math.sin(t * .45 + p.p - u * 4) * 38 * u * d + Math.sin(u * 7 + p.p) * 10, H - u * p.h]); }
          g.strokeStyle = g.fillStyle = col(c); g.lineWidth = 5 * d; g.beginPath(); pts.forEach(function (q) { g.lineTo(q[0], q[1]); }); g.stroke();
          for (k = 2; k < 26; k++) {
            var q = pts[k], side = k % 2 ? 1 : -1, len = (50 + 45 * hash(k, p.p)) * d, a = Math.sin(t * .6 + k * .7 + p.p) * .18 + .5 + hash(p.p, k) * .5,
              ex = q[0] + side * len * Math.cos(a), ey = q[1] - len * Math.sin(a), w = len * .15;
            g.beginPath(); g.moveTo(q[0], q[1]);
            g.bezierCurveTo(q[0] + side * len * .15, q[1] - w * 2.2, ex - side * len * .35, ey - w, ex, ey);
            g.bezierCurveTo(ex - side * len * .2, ey + w * 1.7, q[0] + side * len * .35, q[1] + w * .7, q[0], q[1]); g.fill();
            g.beginPath(); g.ellipse(q[0] + side * 5 * d, q[1] - 3, 5 * d, 3.5 * d, side * -.6, 0, 7); g.fill();
          }
        });
        g.fillStyle = col(C.F, .28);
        motes.forEach(function (m) { g.fillRect((m[0] + Math.sin(t * .25 + m[1]) * 14 + W) % W, (m[1] + t * m[2] * 3) % H, m[2], m[2]); });
      };
    },
    arctic: function () {
      var back = layer(), land = layer(), g = back.g, l = land.g, i, snowC = mix(C.B, C.F, C.dark ? .8 : .05);
      sky(g, [C.deep, C.B, mix(C.B, C.A, .24)]); stars(g, W * H / 3500, H * .65);
      function range(base, amp, scale, off, snow, rock) {
        var x, y = [], N = Math.ceil(W / 6) + 1, peaks = [], i, k;
        for (i = 0; i < N; i++) { x = i * 6; y.push(base - Math.pow(1 - Math.abs(fbm(x / scale + off, off) * 2 - 1), 2.4) * amp - fbm(x / 34, off) * amp * .08); }
        function outline() { l.beginPath(); l.moveTo(0, H); y.forEach(function (v, i) { l.lineTo(i * 6, v); }); l.lineTo(W, H); l.closePath(); }
        l.save(); outline(); l.fillStyle = grad(l, 0, base - amp, 0, base + 40, [col(mix(rock, snow, .55)), col(mix(rock, snow, .25)), col(rock)]); l.fill(); l.clip();
        for (i = 0; i < N; i++) {
          var from = Math.max(0, i - 14), near = y.slice(from, i + 15);
          if (y[i] === Math.min.apply(null, near)) peaks.push(i);
        }
        peaks.forEach(function (p) {
          [-1, 1].forEach(function (side) {   /* one lit face and one shaded face, split by a jagged spine */
            var j = p, sx = p * 6, sy = y[p];
            l.beginPath(); l.moveTo(sx, sy);
            while (y[j + side] !== undefined && y[j + side] >= y[j] - 4 && Math.abs(j - p) < 45) { j += side; l.lineTo(j * 6, y[j]); }
            var foot = y[p] + amp * .75;
            for (k = 1; k <= 6; k++) l.lineTo(j * 6 + (sx - j * 6) * (.45 + .5 * k / 6) + rnd(-12, 12), y[j] + (foot - y[j]) * (1 - Math.abs(k - 3) / 7));
            for (k = 7; k >= 1; k--) l.lineTo(sx + rnd(-9, 9) + k * 3, sy + (foot - sy) * k / 8);
            l.closePath();
            l.fillStyle = grad(l, 0, sy, 0, foot, [col(mix(rock, snow, side < 0 ? .95 : .42)), col(mix(rock, snow, side < 0 ? .6 : .25), .5), col(rock, 0)]); l.fill();
          });
          for (k = 0; k < 26; k++) {   /* rock gullies and snow streaks */
            var gx = p * 6 + rnd(-90, 90), gy = y[Math.max(0, Math.min(N - 1, gx / 6 | 0))] + rnd(8, amp * .4);
            l.strokeStyle = col(k % 3 ? rock : snow, rnd(.15, .45)); l.lineWidth = rnd(.6, 2.4); l.beginPath(); l.moveTo(gx, gy); l.lineTo(gx + (gx - p * 6) * .2 + rnd(-6, 6), gy + rnd(14, 50)); l.stroke();
          }
        });
        l.fillStyle = grad(l, 0, base - amp * .3, 0, base + 30, [col(C.B, 0), col(mix(C.B, C.A, .2), .75)]); l.fillRect(0, 0, W, H);   /* valley haze */
        l.restore();
      }
      range(H * .76, H * .5, 250, 3, mix(snowC, C.A, .18), mix(C.B, C.deep, .35));
      range(H * .88, H * .28, 170, 11, snowC, C.deep);
      ridge(l, H * .9, H * .07, 260, 4, grad(l, 0, H * .82, 0, H, [col(mix(C.B, snowC, .55)), col(mix(C.B, C.deep, .4))]));
      var strip = canvas(1, 256), q = strip.getContext('2d');
      q.fillStyle = grad(q, 0, 0, 0, 256, [col(C.H, 0), col(C.H, .1), col(mix(C.H, C.A, .5), .4), col(mix(C.A, C.F, .35), .65), col(C.A, 0)]); q.fillRect(0, 0, 1, 256);
      var flakes = Array.from({ length: Math.min(260, W / 5 | 0) }, function () { return [rnd(0, W), rnd(0, H), rnd(.3, 1)]; });
      return function (g, t) {
        g.drawImage(back, 0, 0);
        for (var k = 0; k < 2; k++) for (var x = 0; x < W; x += 4) {
          var y = H * (.27 + k * .11) + (fbm(x / 420 + t * .018 + k * 6, k) - .5) * H * .55;
          g.globalAlpha = Math.min(.55, Math.max(0, fbm(x / 300 - t * .015, k * 5 + 2) - .25) * fbm(x / 28 + t * .09, k + 8) * 1.7);
          g.drawImage(strip, x, y - H * .28, 4.6, H * .3);
        }
        g.globalAlpha = 1; g.drawImage(land, 0, 0);
        flakes.forEach(function (f) { g.fillStyle = col(C.lit, .2 + .45 * f[2]); g.beginPath(); g.arc((f[0] + Math.sin(t * .4 + f[1]) * 22 + t * 5 * f[2] + 30) % W, (f[1] + t * 22 * f[2]) % H, f[2] * 1.7, 0, 7); g.fill(); });
      };
    },
    storm: function () {
      var back = layer(), g = back.g;
      sky(g, [C.deep, C.B, mix(C.B, C.A, .2)]);
      var tone = mix(C.B, C.F, .28), lit = mix(C.B, C.lit, .75),
        L = [cloud(mix(C.B, C.A, .15), lit, .2, 31), cloud(tone, lit, .25, 41), cloud(mix(C.B, C.deep, .5), tone, .2, 53), cloud(C.deep, mix(C.B, C.F, .1), .24, 67)];
      var flash = { at: 3, x: .5, y: .4, seed: 1 };
      return function (g, t) {
        g.drawImage(back, 0, 0);
        if (t - flash.at > 1.6 || flash.at - t > 20) flash = { at: t + 5 + Math.random() * 9, x: .15 + Math.random() * .7, y: .3 + Math.random() * .25, seed: Math.random() * 99 };
        var a = t - flash.at, f = a > 0 && a < 1.6 ? Math.sin(Math.min(1, a / .25) * Math.PI / 2) * Math.pow(1 - a / 1.6, 2) : 0;   /* one soft swell, never a strobe */
        drift(g, L[0], -H * .05, H * .7, 3, t + 90, .9);
        drift(g, L[1], H * .08, H * .65, 6, t + 300, .85);
        if (f) {
          glow(g, flash.x * W, flash.y * H, H * .55, C.lit, f * .38);
          g.strokeStyle = col(C.lit, f * .55); g.lineWidth = 1.3; g.beginPath();
          for (var i = 0, x = flash.x * W, y = flash.y * H; i < 14; i++) { g.lineTo(x, y); x += (hash(i, flash.seed) - .5) * 34; y += H * .026; }
          g.stroke();
        }
        drift(g, L[2], H * .22, H * .62, 10, t + 40, .92);
        drift(g, L[3], -H * .2, H * .55, 14, t + 500, .95);
        drift(g, L[3], H * .62, H * .42, 8, t + 170, .7);
        ridge(g, H * .93, H * .09, 280, 7, col(mix(C.B, C.deep, .7)));
        ridge(g, H * .99, H * .07, 140, 12, col(C.deep));
      };
    },
    fungal: function () {
      var back = layer(), g = back.g, i, far = mix(C.B, C.A, .22), spr = sprite(C.H), caps = [];
      sky(g, [C.deep, mix(C.B, far, .6), C.B]); glow(g, W * .5, H * .4, H * .7, far, .5);
      for (i = 0; i < 22; i++) {   /* receding trunks with bark */
        var d = i / 22, x = rnd(0, W), w = (8 + 55 * d * d) * (Math.abs(x / W - .5) + .4);
        g.fillStyle = col(mix(far, C.deep, .25 + d * .7)); g.beginPath(); g.moveTo(x - w * .4, 0); g.lineTo(x + w * .4, 0); g.quadraticCurveTo(x + w * .45, H * .75, x + w * 1.3, H); g.lineTo(x - w * 1.3, H); g.quadraticCurveTo(x - w * .45, H * .75, x - w * .4, 0); g.fill();
        g.strokeStyle = col(C.F, .04 + .03 * d); g.lineWidth = 1; for (var k = 0; k < 5; k++) { var bx = x + rnd(-.3, .3) * w, by = rnd(0, H * .7); g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + rnd(-6, 6), by + 60, bx + rnd(-5, 5), by + rnd(80, 180)); g.stroke(); }
      }
      ridge(g, H * .94, H * .13, 130, 3, col(mix(C.deep, C.A, .12)));
      function fern(x, y, len, dir) {
        g.strokeStyle = col(mix(C.deep, C.A, rnd(.22, .42))); g.lineCap = 'round';
        for (var k = 1; k < 22; k++) {
          var u = k / 22, px = x + dir * len * u * .8, py = y - len * Math.sin(u * 2.3) * .65, s = len * .2 * (1 - u);
          g.lineWidth = 3.5 * (1 - u) + .6; g.beginPath(); g.moveTo(px - dir * s * .4, py - s); g.quadraticCurveTo(px, py - s * .3, px, py); g.quadraticCurveTo(px + dir * s * .3, py + s * .3, px + dir * s * .2, py + s); g.stroke();
        }
      }
      for (i = 0; i < 46; i++) fern(rnd(0, W), H * rnd(.9, 1.02), rnd(45, 140), i % 2 ? 1 : -1);
      function shroom(x, y, s, lean) {
        var tx = x + lean * s, ty = y - s * 1.5, c = mix(C.A, C.H, rnd(0, 1));
        g.fillStyle = grad(g, x - s * .2, 0, x + s * .2, 0, [col(mix(C.deep, C.F, .22)), col(mix(C.B, C.F, .55)), col(mix(C.deep, C.F, .18))]);
        g.beginPath(); g.moveTo(x - s * .2, y); g.quadraticCurveTo(x - s * .02, y - s * .7, tx - s * .09, ty); g.lineTo(tx + s * .09, ty); g.quadraticCurveTo(x + s * .16, y - s * .7, x + s * .2, y); g.fill();
        g.save(); g.translate(tx, ty); g.rotate(lean * .3);
        g.fillStyle = col(mix(C.deep, c, .5)); g.beginPath(); g.ellipse(0, 0, s * .88, s * .19, 0, 0, 7); g.fill();
        g.strokeStyle = col(C.lit, .35); g.lineWidth = .8; for (var k = -13; k <= 13; k++) { g.beginPath(); g.moveTo(k * s * .006, s * .02); g.quadraticCurveTo(k * s * .04, s * .17, k * s * .064, s * .04 * (1 - Math.abs(k) / 13)); g.stroke(); }
        var q = g.createRadialGradient(-s * .25, -s * .5, 0, 0, -s * .2, s);
        q.addColorStop(0, col(mix(c, C.lit, .55))); q.addColorStop(.5, col(mix(c, C.deep, .2))); q.addColorStop(1, col(mix(c, C.deep, .65)));
        g.fillStyle = q; g.beginPath(); g.moveTo(-s * .92, 0); g.bezierCurveTo(-s * .85, -s * .55, -s * .42, -s * .8, 0, -s * .8); g.bezierCurveTo(s * .42, -s * .8, s * .85, -s * .55, s * .92, 0); g.quadraticCurveTo(0, -s * .2, -s * .92, 0); g.fill();
        for (k = 0; k < 16; k++) { g.fillStyle = col(C.lit, rnd(.15, .5)); g.beginPath(); g.ellipse(rnd(-.6, .6) * s, rnd(-.68, -.25) * s, rnd(.015, .05) * s, rnd(.01, .03) * s, 0, 0, 7); g.fill(); }
        g.restore(); caps.push([tx, ty - s * .2, s]);
      }
      var u = Math.min(W / 1100, H / 650);
      [[.07, 96, .2], [.13, 58, .45], [.02, 40, -.3], [.19, 30, .2], [.91, 84, -.25], [.84, 48, -.45], [.97, 56, .15], [.78, 26, -.1], [.33, 17, -.2], [.355, 24, .15], [.64, 20, .25], [.665, 13, -.2]].forEach(function (m) { shroom(m[0] * W, H * .98 - rnd(0, 18), m[1] * u * 1.25, m[2]); });
      for (i = 0; i < 24; i++) { var side = i % 2 ? rnd(0, .25) : rnd(.75, 1); fern(side * W, H * 1.03, rnd(60, 120), side < .5 ? 1 : -1); }
      var fog = cloud(far, mix(far, C.F, .2), .18, 77), spores = Array.from({ length: 90 }, function (_, i) { return { c: i % caps.length, o: rnd(0, 1), x: rnd(-1.4, 1.4), r: rnd(3, 9) }; });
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
    W = innerWidth; H = innerHeight; palette(); seed = s.seed;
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
      build(cur);
    }, 150);
  }
  new MutationObserver(function () { rebuild('theme'); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('resize', function () { rebuild('resize'); });

  /* readability: an even dim plus a soft, eased fade behind each side column. Follows the theme's background */
  function bg(p) { return 'color-mix(in srgb,var(--background-color) ' + p + '%,transparent)'; }
  var side = [bg(68) + ' 0', bg(62) + ' 12%', bg(45) + ' 21%', bg(22) + ' 29%', bg(6) + ' 35%', 'transparent 40%'];
  var far = [bg(6) + ' 65%', bg(22) + ' 71%', bg(45) + ' 79%', bg(62) + ' 88%', bg(68) + ' 100%'];
  var scrim = document.createElement('div');
  scrim.style.cssText = 'position:absolute;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity .9s;background:linear-gradient(90deg,' + side.concat('transparent 60%', far).join() + '),' + bg(25);
  scene.appendChild(scrim);

  function set(next) {
    if (!SCENES[next]) next = 'original';
    if (next === mode) return;
    mode = next; cancelAnimationFrame(raf); clearTimeout(hideT);
    var old = cur; cur = null;
    if (old) { old.el.style.opacity = 0; setTimeout(function () { old.el.remove(); }, 950); }
    scrim.style.opacity = next === 'original' ? 0 : 1;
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
