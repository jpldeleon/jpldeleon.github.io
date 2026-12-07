(() => {
  "use strict";
  if (window.__inkTheme) return;
  const t = document.documentElement,
    e = 2 * Math.PI,
    n = (t, e = 0, n = 1) => (t < e ? e : t > n ? n : t),
    i = (t, e, i) => {
      const o = n((i - t) / (e - t));
      return o * o * (3 - 2 * o);
    },
    o = "function" == typeof document.startViewTransition,
    a = () => {
      try {
        return "1" === localStorage.getItem("ink-force");
      } catch (t) {
        return !1;
      }
    },
    r = () =>
      !a() && !(!window.matchMedia || !matchMedia("(prefers-reduced-motion: reduce)").matches),
    c = document.createElement("style");
  function s(t, i, o, a, r) {
    const c =
      ((s = (4294967296 * Math.random()) >>> 0),
      () => {
        s = (1831565813 + (s |= 0)) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        return (
          (t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t),
          ((t ^ (t >>> 14)) >>> 0) / 4294967296
        );
      });
    var s;
    const l = r ? 4 : 6,
      u = Math.min(t, i),
      h = [[n(o, 0, t), n(a, 0, i)]];
    for (let e = 0; h.length < l && e < 80; e++) {
      const e = t * (0.08 + 0.84 * c()),
        n = i * (0.08 + 0.84 * c());
      h.every((t) => Math.hypot(t[0] - e, t[1] - n) > 0.34 * u) && h.push([e, n]);
    }
    return {
      drops: h.map(([n, o], a) => {
        const r = Math.max(
            Math.hypot(n, o),
            Math.hypot(t - n, o),
            Math.hypot(n, i - o),
            Math.hypot(t - n, i - o),
          ),
          s = 0 === a,
          l = [];
        for (let t = 2; t <= 8; t++)
          l.push({ k: t, a: 1 / Math.pow(t, 0.8), ph: c() * e, w: 2.2 * (2 * c() - 1) });
        const u = [];
        for (let t = 0; t < 5; t++)
          u.push({
            th: c() * e,
            w: 0.12 + 0.2 * c(),
            h: 0.25 + 0.45 * c(),
            drift: 0.5 * (2 * c() - 1),
            start: 0.1 + 0.3 * c(),
          });
        return {
          x: n,
          y: o,
          harm: l,
          tend: u,
          sat: {
            ang: c() * e,
            lead: 0.2 + 0.25 * c(),
            size: 0.07 + 0.08 * c(),
            start: 0.05 + 0.4 * c(),
            ph: c() * e,
          },
          delay: s ? 0 : 0.07 + 0.3 * c(),
          rmax: r * (s ? 1.25 : 0.6 + 0.45 * c()),
        };
      }),
      W: t,
      H: i,
      minDim: u,
      ph: [c() * e, c() * e, c() * e, c() * e],
    };
  }
  function l(t, e, n, o) {
    let a = 0;
    for (const n of t.harm) a += n.a * Math.sin(n.k * e + n.ph + n.w * o);
    a /= 1.6;
    let r = 0;
    for (const a of t.tend) {
      let t = e - (a.th + a.drift * o);
      ((t = Math.atan2(Math.sin(t), Math.cos(t))),
        (r += a.h * Math.exp((-t * t) / (a.w * a.w)) * i(a.start, a.start + 0.5, n)));
    }
    return 1 + (0.12 + 0.26 * i(0, 1, n)) * a + r;
  }
  ((c.id = "ink-transition-css"),
    (c.textContent =
      "\nhtml.ink-switching *,html.ink-switching *::before,html.ink-switching *::after{transition:none!important}\nhtml.ink-switching::view-transition{pointer-events:none}\nhtml.ink-switching::view-transition-group(root),\nhtml.ink-switching::view-transition-image-pair(root),\nhtml.ink-switching::view-transition-old(root),\nhtml.ink-switching::view-transition-new(root){animation:none;mix-blend-mode:normal}"),
    (document.head || t).appendChild(c));
  const u = 128;
  function h(t, e, n, i, o) {
    let a = 1e9,
      r = 0;
    for (let t = 0; t < u; t++) (n[t] < a && (a = n[t]), n[t] > r && (r = n[t]));
    const c = 0.2 * a,
      s = r + i;
    return { x: t, y: e, L: n, w: i, den: o, inner2: c > 0 ? c * c : -1, outer2: s * s };
  }
  function d(t, o) {
    const a = [],
      r = 1 + 2.4 * Math.pow(n((o - 0.66) / 0.34), 2);
    for (const c of t.drops) {
      const s = n((o - c.delay) / (1 - c.delay)),
        d = c.rmax * Math.pow(i(0, 1, s), 0.7) * r;
      if (d < 0.5) continue;
      const m = new Float32Array(129);
      for (let t = 0; t < u; t++) m[t] = d * l(c, (e * t) / u, s, o);
      m[u] = m[0];
      const p = d * (0.1 + 0.2 * s) + 0.012 * t.minDim;
      a.push(h(c.x, c.y, m, p, 0.6 + 0.4 * i(0, 1, s)));
      const f = c.sat,
        w = n((s - f.start) / (1 - f.start)),
        y = f.size * d * i(0, 0.45, w) * (1 - 0.6 * i(0.6, 1, w));
      if (y > 0.5) {
        const n = d * l(c, f.ang, s, o) * (1 + f.lead * (1 - w)),
          i = new Float32Array(129);
        for (let t = 0; t < u; t++) {
          const n = (e * t) / u;
          i[t] =
            y * (1 + 0.16 * Math.sin(2 * n + f.ph + 3 * o) + 0.09 * Math.sin(3 * n + 2 * f.ph));
        }
        ((i[u] = i[0]),
          a.push(
            h(
              c.x + n * Math.cos(f.ang),
              c.y + n * Math.sin(f.ang),
              i,
              0.3 * y + 0.006 * t.minDim,
              0.55,
            ),
          ));
      }
    }
    return a;
  }
  function m(t, n, o, a) {
    const { W: r, H: c, minDim: s } = t,
      l = r / n,
      h = c / o,
      m = 1 / e,
      p = new Uint8ClampedArray(n * o * a * 4),
      f = new Float32Array(o),
      w = new Float32Array(n),
      y = e / (0.62 * s),
      g = e / (0.8 * s),
      k = e / (0.27 * s),
      M = e / (0.33 * s);
    for (let r = 0; r < a; r++) {
      const c = r / (a - 1),
        v = d(t, c),
        x = v.length,
        b = i(0.9, 1, c),
        A = s * (0.018 + 0.05 * c),
        T = 0.45 * A,
        E = 2.4 * c,
        C = t.ph[0],
        H = t.ph[1],
        q = t.ph[2],
        D = t.ph[3];
      let I = r * o * n * 4 + 3;
      for (let t = 0; t < o; t++) {
        const e = (t + 0.5) * h;
        f[t] = A * Math.sin(e * y + E + C) + T * Math.sin(e * k - 1.3 * E + q);
      }
      for (let t = 0; t < n; t++) {
        const e = (t + 0.5) * l;
        w[t] = A * Math.sin(e * g - 0.8 * E + H) + T * Math.sin(e * M + 1.1 * E + D);
      }
      for (let t = 0; t < o; t++) {
        const o = (t + 0.5) * h;
        for (let a = 0; a < n; a++, I += 4) {
          const n = (a + 0.5) * l + f[t],
            r = o + w[a];
          let c = 1;
          for (let t = 0; t < x; t++) {
            const o = v[t],
              a = n - o.x,
              s = r - o.y,
              l = a * a + s * s;
            if (l > o.outer2) continue;
            let h;
            if (l < o.inner2) h = o.den;
            else {
              const t = Math.sqrt(l);
              let n = Math.atan2(s, a);
              (n < 0 && (n += e), (n *= m * u));
              const r = 0 | n,
                c = n - r,
                d = o.L[r] * (1 - c) + o.L[r + 1] * c;
              h = o.den * (1 - i(0.2 * d, d + o.w, t));
            }
            c *= 1 - h;
          }
          let s = 1 - c;
          (b > s && (s = b), (p[I] = 255 * s + 0.5));
        }
      }
    }
    return p;
  }
  let p = null,
    f = null,
    w = 0;
  const y = () => {
      try {
        return (
          "1" !== localStorage.getItem("ink-mute") && "off" !== localStorage.getItem("notif-sound")
        );
      } catch (t) {
        return !0;
      }
    },
    g = () => performance.now() < w;
  function k() {
    if (!p) {
      const t = window.AudioContext || window.webkitAudioContext;
      if (!t) return null;
      ((p = new t()), (f = p.createGain()), (f.gain.value = 0.6));
      const e = p.createDynamicsCompressor();
      (f.connect(e), e.connect(p.destination));
    }
    return ("suspended" === p.state && p.resume().catch(() => {}), p);
  }
  try {
    const t = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      return g() && this instanceof HTMLAudioElement ? Promise.resolve() : t.apply(this, arguments);
    };
    const e = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (t) {
      if (g() && p && t instanceof AudioDestinationNode && t.context !== p) {
        const n = t.context.createGain();
        return ((n.gain.value = 0), e.call(n, t), e.call(this, n), t);
      }
      return e.apply(this, arguments);
    };
  } catch (t) {}
  function M(t, e) {
    const i = p;
    if (!i || "running" !== i.state) return;
    const o = i.currentTime + 0.02;
    let a = 0;
    for (const t of String(e)) a = (31 * a + t.charCodeAt(0)) >>> 0;
    const r = (e, o) => {
        const a =
          null == o
            ? null
            : ((e) => {
                if (!i.createStereoPanner) return null;
                const o = i.createStereoPanner();
                return ((o.pan.value = 0.7 * n((e / t.W) * 2 - 1, -1, 1)), o);
              })(o);
        a ? (e.connect(a), a.connect(f)) : e.connect(f);
      },
      c = [261.63, 293.66, 329.63, 392, 440],
      s = [
        [0, 2, 3, 2],
        [0, 3, 2, 4],
        [1, 2, 4, 3],
      ];
    (s[a % s.length].forEach((e, n) =>
      ((t, e, n, o, a) => {
        const c = i.createBiquadFilter();
        ((c.type = "lowpass"), (c.frequency.value = 850), (c.Q.value = 0.4));
        const s = i.createOscillator(),
          l = i.createGain();
        ((s.frequency.value = 0.7),
          (l.gain.value = 7),
          s.connect(l),
          s.start(t),
          s.stop(t + n + 0.05),
          [
            [1, 1, 0],
            [2, 0.08, 0],
            [1, 0.45, 5],
          ].forEach(([a, r, s], u) => {
            const h = i.createOscillator(),
              d = i.createGain();
            ((h.type = "sine"),
              (h.frequency.value = e * a),
              (h.detune.value = s),
              l.connect(h.detune),
              d.gain.setValueAtTime(1e-4, t),
              d.gain.exponentialRampToValueAtTime(o * r, t + 0.07),
              d.gain.exponentialRampToValueAtTime(1e-4, t + n / (1 + 0.25 * u)),
              h.connect(d),
              d.connect(c),
              h.start(t),
              h.stop(t + n + 0.05));
          }),
          r(c, a));
      })(o + 0.1 + 0.42 * n, c[e], 1.5, 2 === n ? 0.07 : 0.085, t.W * (0.35 + (n / 3) * 0.3)),
    ),
      [130.81, 196].forEach((t) => {
        const e = i.createOscillator(),
          n = i.createGain(),
          a = i.createBiquadFilter();
        ((e.type = "triangle"),
          (e.frequency.value = t),
          (a.type = "lowpass"),
          (a.frequency.value = 450),
          n.gain.setValueAtTime(1e-4, o),
          n.gain.exponentialRampToValueAtTime(0.022, o + 0.7),
          n.gain.exponentialRampToValueAtTime(1e-4, o + 2.2),
          e.connect(a),
          a.connect(n),
          r(n),
          e.start(o),
          e.stop(o + 2.25));
      }));
  }
  let v = null;
  const x = [],
    b = () => {
      for (; x.length;)
        try {
          x.shift()();
        } catch (t) {
          console.warn("[ink] queued callback failed", t);
        }
    };
  function A(e, n) {
    if (!o || r() || document.hidden) return (e(), b(), Promise.resolve());
    const i = innerWidth,
      a = innerHeight,
      c = matchMedia("(max-width:768px)").matches || (navigator.hardwareConcurrency || 8) <= 4,
      l = n && isFinite(n.x) ? n.x : i / 2,
      u = n && isFinite(n.y) ? n.y : a / 2;
    let h = null,
      d = null,
      p = null,
      f = "";
    const g = y();
    var x;
    (g && (k(), (x = 2600), (w = performance.now() + x)), t.classList.add("ink-switching"));
    const A = document.startViewTransition(async () => {
      const n = new Promise((e) => {
        const n = new MutationObserver(() => {
          (n.disconnect(), clearTimeout(i), e());
        });
        n.observe(t, { attributes: !0, attributeFilter: ["data-theme"] });
        const i = setTimeout(() => {
          (n.disconnect(), e());
        }, 120);
      });
      (e(), await n, b());
      try {
        ((p = s(i, a, l, u, c)),
          (f = t.getAttribute("data-theme") || ""),
          (h = await (async function (t, e) {
            const n = e ? 96 : 112,
              i = t.W >= t.H ? n : Math.max(8, Math.round((n * t.W) / t.H)),
              o = t.W >= t.H ? Math.max(8, Math.round((n * t.H) / t.W)) : n,
              a = Math.max(12, Math.min(e ? 30 : 40, Math.floor(4e3 / o))),
              r = m(t, i, o, a),
              c = document.createElement("canvas");
            ((c.width = i),
              (c.height = o * a),
              c.getContext("2d").putImageData(new ImageData(r, i, o * a), 0, 0));
            const s = c.toDataURL("image/png"),
              l = new Image();
            l.src = s;
            try {
              await l.decode();
            } catch (t) {}
            return { url: s, K: a };
          })(p, c)));
        const e = 'url("' + h.url + '")',
          n = "100% " + 100 * h.K + "%";
        ((d = document.createElement("style")),
          (d.textContent =
            "html.ink-switching::view-transition-new(root){-webkit-mask-image:" +
            e +
            ";mask-image:" +
            e +
            ";-webkit-mask-size:" +
            n +
            ";mask-size:" +
            n +
            ";-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:0% 0%;mask-position:0% 0%}"),
          document.head.appendChild(d));
      } catch (t) {
        ((h = null), console.warn("[ink] mask failed, switching instantly", t));
      }
    });
    return (
      (v = A),
      A.ready
        .then(() => {
          if (h) {
            if (g)
              try {
                M(p, f);
              } catch (t) {
                console.warn("[ink] sound failed", t);
              }
            t.animate(
              [
                { maskPosition: "0% 0%", webkitMaskPosition: "0% 0%" },
                { maskPosition: "0% 100%", webkitMaskPosition: "0% 100%" },
              ],
              {
                duration: 1800,
                easing: "steps(" + h.K + ", jump-none)",
                fill: "forwards",
                pseudoElement: "::view-transition-new(root)",
              },
            );
          }
        })
        .catch(() => {}),
      A.updateCallbackDone.catch(() => {}),
      A.finished
        .catch(() => {})
        .then(() => {
          (d && d.remove(), v === A && ((v = null), t.classList.remove("ink-switching")));
        })
    );
  }
  let T = !1,
    E = { x: 0, y: 0, t: -1e9 };
  (addEventListener(
    "pointerdown",
    (t) => {
      E = { x: t.clientX, y: t.clientY, t: performance.now() };
    },
    { capture: !0, passive: !0 },
  ),
    document.addEventListener(
      "click",
      (e) => {
        if (T) return;
        const n = e.target && e.target.closest && e.target.closest("[data-theme-choice]");
        if (!n) return;
        if (!o || r())
          return void console.info(
            "[ink] not animating:",
            o
              ? 'prefers-reduced-motion is on (run localStorage.setItem("ink-force","1") to override)'
              : "View Transitions API unsupported in this browser",
          );
        if (n.getAttribute("data-theme-choice") === (t.getAttribute("data-theme") || "everforest"))
          return;
        let i, a;
        if ((e.preventDefault(), e.stopImmediatePropagation(), e.clientX || e.clientY))
          ((i = e.clientX), (a = e.clientY));
        else if (performance.now() - E.t < 2e3) ((i = E.x), (a = E.y));
        else {
          const t = n.getBoundingClientRect();
          t.width || t.height
            ? ((i = t.left + t.width / 2), (a = t.top + t.height / 2))
            : ((i = innerWidth / 2), (a = innerHeight / 2));
        }
        A(
          () => {
            T = !0;
            try {
              n.dispatchEvent(
                new MouseEvent("click", {
                  bubbles: !0,
                  cancelable: !0,
                  composed: !0,
                  view: window,
                  clientX: e.clientX,
                  clientY: e.clientY,
                  ctrlKey: e.ctrlKey,
                  shiftKey: e.shiftKey,
                  altKey: e.altKey,
                  metaKey: e.metaKey,
                }),
              );
            } finally {
              T = !1;
            }
          },
          { x: i, y: a },
        );
      },
      !0,
    ));
  window.__inkTheme = window.InkTheme = {
    run: A,
    queue: (t) => {
      x.push(t);
    },
    active: () => t.classList.contains("ink-switching"),
    setSound: (t) => {
      try {
        localStorage.setItem("ink-mute", t ? "0" : "1");
      } catch (t) {}
    },
    why: () => {
      const e = {
        loaded: !0,
        viewTransitionsSupported: o,
        reducedMotionBlocking: r(),
        forcedOverride: a(),
        soundOn: y(),
        audioContext: p ? p.state : "not created yet",
        tabHidden: document.hidden,
        themeDotsFound: document.querySelectorAll("[data-theme-choice]").length,
        currentTheme: t.getAttribute("data-theme"),
      };
      return (console.table(e), e);
    },
    test: (e) => {
      if (!e) {
        const n = [...document.querySelectorAll("[data-theme-choice]")].map((t) =>
          t.getAttribute("data-theme-choice"),
        );
        e = n.find((e) => e !== t.getAttribute("data-theme")) || "nordfrost";
      }
      return A(() => t.setAttribute("data-theme", e), { x: innerWidth / 2, y: innerHeight / 2 });
    },
    _plan: s,
    _sprite: m,
    _audio: k,
    _play: M,
  };
})();
