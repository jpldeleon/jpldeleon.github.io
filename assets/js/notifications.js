!(function () {
  "use strict";
  if (window.top !== window.self) return;
  if (window.__notifCenterReady) return;
  const t = document.getElementById("panel-bell-btn"),
    e = document.getElementById("notif-pop");
  if (!t || !e) return;
  window.__notifCenterReady = !0;
  const n = "notif-center-v1",
    o = { theme: 1, phone: 1, email: 1, resume: 1, link: 1, social: 1, project: 1, restart: 1, message: 1 },
    i = {
      everforest: "Everforest",
      aurora: "Aurora",
      gruvbox: "Gruvbox",
      monokai: "Monokai Pro",
      draculapro: "Dracula Pro",
    },
    a = e.querySelector(".notif-list"),
    r = e.querySelector(".notif-empty"),
    s = t.querySelector(".notif-badge"),
    c = e.querySelector(".notif-announce"),
    d = e.querySelector('[data-act="read-all"]'),
    l = (e.querySelector('[data-act="clear-all"]'), e.querySelector(".notif-head-actions")),
    u = document.getElementById("panel-clock");
  if (u) {
    const t = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
      e = new MutationObserver(() => {
        const n = t();
        u.textContent !== n &&
          (e.disconnect(),
          (u.textContent = n),
          e.observe(u, { childList: !0, characterData: !0, subtree: !0 }));
      });
    (e.observe(u, { childList: !0, characterData: !0, subtree: !0 }), (u.textContent = t()));
  }
  const f = { notify: "", exit: "", welcome: "" },
    m = "notif-sound",
    p = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let h = !0;
  try {
    h = "off" !== localStorage.getItem(m);
  } catch (t) {}
  const g = document.createElement("style");
  function y() {
    if (p) return;
    const e = t.querySelector("i");
    e &&
      (e.classList.remove("is-ringing"),
      e.offsetWidth,
      e.classList.add("is-ringing"),
      e.addEventListener("animationend", () => e.classList.remove("is-ringing"), { once: !0 }));
  }
  ((g.textContent =
    '@keyframes notif-ring{0%{transform:rotate(0)}12%{transform:rotate(18deg)}24%{transform:rotate(-16deg)}36%{transform:rotate(12deg)}48%{transform:rotate(-9deg)}60%{transform:rotate(6deg)}72%{transform:rotate(-3deg)}100%{transform:rotate(0)}}#panel-bell-btn i.is-ringing{display:inline-block;transform-origin:50% 0;animation:notif-ring .9s ease-in-out}.notif-sound[aria-pressed="false"]{opacity:.6}'),
    document.head.appendChild(g));
  let b = null,
    w = null;
  function v() {
    if (b) return b;
    const t = window.AudioContext || window.webkitAudioContext;
    if (!t) return null;
    try {
      ((b = new t()), (w = b.createGain()), (w.gain.value = 0.2), w.connect(b.destination));
    } catch (t) {
      b = null;
    }
    return b;
  }
  function E() {
    const t = v();
    t && "suspended" === t.state && t.resume();
  }
  ["pointerdown", "keydown", "touchstart"].forEach((t) =>
    document.addEventListener(t, E, { capture: !0, passive: !0 }),
  );
  const k = { C3: 130.81, G3: 196, C4: 261.63, D4: 293.66, E4: 329.63, G4: 392, B4: 493.88 };
  function x(t, e, n, o) {
    const i = b.currentTime + e,
      a = b.createBiquadFilter();
    ((a.type = "lowpass"), (a.frequency.value = 1300), (a.Q.value = 0.5), a.connect(w));
    const r = b.createOscillator(),
      s = b.createGain();
    ((r.frequency.value = 0.9),
      (s.gain.value = 9),
      r.connect(s),
      r.start(i),
      r.stop(i + n + 0.05),
      [
        [1, 1, 0],
        [2, 0.18, 0],
        [1, 0.5, 6],
      ].forEach(([e, r, c], d) => {
        const l = b.createOscillator(),
          u = b.createGain();
        ((l.type = "sine"),
          (l.frequency.value = t * e),
          (l.detune.value = c),
          s.connect(l.detune),
          u.gain.setValueAtTime(1e-4, i),
          u.gain.exponentialRampToValueAtTime(o * r, i + 0.025),
          u.gain.exponentialRampToValueAtTime(1e-4, i + n / (1 + 0.3 * d)),
          l.connect(u),
          u.connect(a),
          l.start(i),
          l.stop(i + n + 0.05));
      }));
  }
  function L(t, e, n, o) {
    const i = b.currentTime + e;
    t.forEach((t) => {
      const e = b.createOscillator(),
        a = b.createGain(),
        r = b.createBiquadFilter();
      ((e.type = "triangle"),
        (e.frequency.value = t),
        (r.type = "lowpass"),
        (r.frequency.value = 600),
        a.gain.setValueAtTime(1e-4, i),
        a.gain.exponentialRampToValueAtTime(o, i + 0.4 * n),
        a.gain.exponentialRampToValueAtTime(1e-4, i + n),
        e.connect(r),
        r.connect(a),
        a.connect(w),
        e.start(i),
        e.stop(i + n + 0.05));
    });
  }
  const C = {
    notify: () => {
      (x(k.C4, 0, 1.3, 0.34),
        x(k.E4, 0.14, 1.3, 0.32),
        x(k.G4, 0.28, 1.6, 0.3),
        x(k.B4, 0.42, 1.9, 0.14),
        L([k.C3, k.G3], 0, 2, 0.06));
    },
    exit: () => {
      ([k.G4, k.E4, k.D4, k.C4].forEach((t, e) => x(t, 0.26 * e, 1.5, 0.3)),
        x(k.C3, 0.85, 2.2, 0.3),
        L([k.C3, k.G3], 0.3, 2.4, 0.06));
    },
    welcome: () => {
      (L([k.C3, k.G3, k.E4], 0, 2.8, 0.08),
        [k.C4, k.E4, k.G4, k.B4].forEach((t, e) =>
          x(t, 0.3 + 0.17 * e, 1.8, 3 === e ? 0.16 : 0.32),
        ));
    },
  };
  function S(t) {
    if (!h) return;
    const e = f[t],
      n = () => {
        const e = v();
        e && ("suspended" === e.state && e.resume(), C[t]());
      };
    if (e) {
      const t = new Audio(e);
      ((t.volume = 0.6), t.play().catch(n));
    } else n();
  }
  function A() {
    (y(), document.documentElement.classList.contains("ink-switching") || S("notify"));
  }
  const q = e.querySelector(".notif-head");
  if (q) {
    const t = j("button", "notif-act notif-sound");
    t.type = "button";
    const e = j("i", "fa-solid");
    (e.setAttribute("aria-hidden", "true"), t.appendChild(e));
    const n = () => {
      ((e.className = "fa-solid " + (h ? "fa-volume-high" : "fa-volume-xmark")),
        t.setAttribute("aria-pressed", String(h)),
        t.setAttribute("aria-label", h ? "Mute notification sounds" : "Unmute notification sounds"),
        (t.title = h ? "Sound on" : "Sound off"));
    };
    (t.addEventListener("click", (t) => {
      (t.stopPropagation(), (h = !h));
      try {
        localStorage.setItem(m, h ? "on" : "off");
      } catch (t) {}
      (n(), h && S("notify"));
    }),
      n(),
      q.insertBefore(t, q.querySelector(".notif-head-actions")));
  }
  (document.addEventListener("desktop:restart", () => S("exit")),
    document.addEventListener("desktop:restart", () => {
      ((R = []), P(), H(), O && O.querySelectorAll(".taskbar-pill").forEach(B));
    }));
  let T = !1;
  document.addEventListener("desktop:restart", () => {
    T = !1;
  });
  const D = () => {
    if (T) return;
    T = !0;
    const t = v();
    if (t && "running" === t.state) return void S("welcome");
    const e = Date.now();
    let n = !1;
    const o = () => {
      n || Date.now() - e > 2e4 || ((n = !0), S("welcome"));
    };
    ["pointerdown", "touchstart", "keydown"].forEach((t) =>
      document.addEventListener(t, o, { once: !0, capture: !0 }),
    );
  };
  (document.addEventListener("desktop:welcome", D), document.addEventListener("desktop:booted", D));
  const G = {
      theme: "fa-palette",
      phone: "fa-phone",
      email: "fa-envelope",
      resume: "fa-download",
      link: "fa-arrow-up-right-from-square",
      social: "fa-share-nodes",
      project: "fa-window-maximize",
      restart: "fa-rotate-right",
      message: "fa-paper-plane",
    },
    M = window.matchMedia ? matchMedia('(max-width: 768px), (hover: none) and (pointer: coarse) and (orientation: portrait) and (max-width: 1100px), (hover: none) and (pointer: coarse) and (max-height: 500px)') : { matches: !1 };
  let O = null;
  function N() {
    if (!O) return;
    const e = t.getBoundingClientRect();
    if (!e.width) return;
    const n = document.documentElement.clientWidth,
      o = Math.max(8, n - e.right - 2),
      i = Math.max(14, n - (e.left + e.width / 2) - o - 6);
    (O.style.setProperty("--pill-right", o + "px"),
      O.style.setProperty("--pill-bottom", window.innerHeight - e.top + 6 + "px"));
  }
  function B(t) {
    if (!t || t.classList.contains("is-leaving")) return;
    (t.classList.add("is-leaving"), clearTimeout(t._timer));
    const e = () => t.remove();
    p ? e() : (t.addEventListener("animationend", e, { once: !0 }), setTimeout(e, 400));
  }
  function I(t, e) {
    if (M.matches) return;
    const n =
      ((O && O.isConnected) ||
        ((O = j("div", "taskbar-pills")),
        O.setAttribute("aria-hidden", "true"),
        document.body.appendChild(O)),
      O);
    (N(),
      n.querySelectorAll(".taskbar-pill:not(.is-leaving)").forEach((t, n, o) => {
        (t.textContent === e || (o.length >= 3 && 0 === n)) && B(t);
      }));
    const o = j("div", "taskbar-pill taskbar-pill--" + t),
      i = j("span", "taskbar-pill-icon");
    i.appendChild(j("i", "fa-solid " + (G[t] || "fa-bell")));
    const a = j("span", "taskbar-pill-text", e);
    a.title = e;
    const r = j("button", "taskbar-pill-x");
    ((r.type = "button"),
      r.setAttribute("aria-label", "Dismiss"),
      r.appendChild(j("i", "fa-solid fa-xmark")),
      o.append(i, a, r),
      o.addEventListener("click", () => B(o)),
      n.appendChild(o));
    const s = () => {
      (clearTimeout(o._timer),
        (o._timer = setTimeout(() => B(o), 4200)),
        o.classList.remove("is-paused"));
    };
    (o.addEventListener("pointerenter", () => {
      (clearTimeout(o._timer), o.classList.add("is-paused"));
    }),
      o.addEventListener("pointerleave", s),
      s());
  }
  /* toast only: same pill as the bell's, but no history entry or sound */
  window.NotifToast = (type, text) => {
    if (c) c.textContent = text;
    M.matches
      ? document.dispatchEvent(new CustomEvent("notif:toast", { detail: { type, text } }))
      : I(type, text);
  };
  function P() {
    try {
      sessionStorage.setItem(n, JSON.stringify(R));
    } catch (t) {}
  }
  let pillPositionFrame = 0;
  function schedulePillPosition() {
    if (pillPositionFrame) return;
    pillPositionFrame = requestAnimationFrame(() => {
      pillPositionFrame = 0;
      N();
    });
  }
  (window.addEventListener("resize", schedulePillPosition),
    document.addEventListener("keydown", (t) => {
      "Escape" === t.key && O && O.querySelectorAll(".taskbar-pill").forEach(B);
    }));
  let R = (function () {
      try {
        const t = JSON.parse(sessionStorage.getItem(n));
        return Array.isArray(t)
          ? t
              .filter(
                (t) =>
                  t &&
                  "number" == typeof t.id &&
                  "string" == typeof t.text &&
                  "number" == typeof t.ts &&
                  Object.prototype.hasOwnProperty.call(o, t.type),
              )
              .map((t) => ({ id: t.id, type: t.type, text: t.text, ts: t.ts, read: !!t.read }))
              .slice(0, 50)
          : [];
      } catch (t) {
        return [];
      }
    })(),
    _ = R.reduce((t, e) => Math.max(t, e.id), 0),
    V = "",
    W = 0;
  function F(t, e, n, o) {
    const i = Date.now(),
      a = t + "|" + (n || e);
    (a === V && i - W < 500) ||
      ((V = a),
      (W = i),
      R.unshift({ id: ++_, type: t, text: e, ts: i, read: !1 }),
      R.length > 50 && (R.length = 50),
      P(),
      H(),
      (function (t) {
        if (!c) return;
        ((c.textContent = ""),
          setTimeout(() => {
            c.textContent = "Notification: " + t;
          }, 50));
      })(e),
      I(t, e),
      (o && o.silent) || (o && o.quiet ? y() : o && o.sound ? (y(), S(o.sound)) : A()),
      document.dispatchEvent(
        new CustomEvent("notif:added", {
          detail: { type: t, text: e, key: n || e, quiet: !(!o || (!o.quiet && !o.silent)) },
        }),
      ));
  }
  function j(t, e, n) {
    const o = document.createElement(t);
    return (e && (o.className = e), null != n && (o.textContent = n), o);
  }
  function U(t, e, n) {
    const o = j("button", "notif-act");
    ((o.type = "button"),
      o.setAttribute("data-act", t),
      o.setAttribute("aria-label", n),
      (o.title = n));
    const i = j("i", "fa-solid " + e);
    return (i.setAttribute("aria-hidden", "true"), o.appendChild(i), o);
  }
  function z(t) {
    const e = j("li", "notif-item" + (t.read ? "" : " is-unread"));
    e.setAttribute("data-id", String(t.id));
    const n = j("div", "notif-main");
    n.appendChild(j("p", "notif-msg", t.text));
    const o = j(
      "time",
      "notif-time",
      (function (t) {
        const e = new Date(t),
          n = e.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        return (
          (o = e),
          (i = new Date()),
          o.toDateString() === i.toDateString()
            ? n
            : e.toLocaleDateString([], { month: "short", day: "numeric" }) + ", " + n
        );
        var o, i;
      })(t.ts),
    );
    (o.setAttribute("datetime", new Date(t.ts).toISOString()),
      (o.title = new Date(t.ts).toLocaleString()),
      n.appendChild(o));
    const i = j("div", "notif-actions");
    return (
      t.read || i.appendChild(U("read", "fa-check", "Mark as read")),
      i.appendChild(U("dismiss", "fa-xmark", "Dismiss notification")),
      e.append(n, i),
      e
    );
  }
  function H() {
    const e = R.reduce((t, e) => t + (e.read ? 0 : 1), 0);
    (s &&
      ((s.hidden = 0 === e),
      s.classList.toggle("is-dot", 1 === e),
      (s.textContent = e > 1 ? (e > 9 ? "9+" : String(e)) : "")),
      t.setAttribute("aria-label", e ? "Notifications, " + e + " unread" : "Notifications"),
      (t.title = e ? e + " unread notification" + (e > 1 ? "s" : "") : "Notifications"),
      (a.textContent = ""),
      R.forEach((t) => a.appendChild(z(t))),
      (a.hidden = !R.length),
      (r.hidden = R.length > 0),
      (l.hidden = !R.length),
      (d.disabled = 0 === e));
  }
  function J(e, n) {
    const o = a.children[Math.min(e, a.children.length - 1)];
    (
      (o && (o.querySelector('[data-act="' + n + '"]') || o.querySelector("[data-act]"))) ||
      t
    ).focus();
  }
  e.addEventListener("click", (e) => {
    e.stopPropagation();
    const n = e.target.closest("[data-act]"),
      o = e.target.closest(".notif-item"),
      i = n && n.getAttribute("data-act");
    if ("read-all" === i)
      (R.forEach((t) => {
        t.read = !0;
      }),
        P(),
        H());
    else if ("clear-all" === i) ((R = []), P(), H(), t.focus());
    else if (o) {
      const e = R.find((t) => t.id === Number(o.getAttribute("data-id")));
      if (!e) return;
      const n = (function (t) {
        return Array.prototype.indexOf.call(a.children, t);
      })(o);
      "dismiss" === i
        ? ((R = R.filter((t) => t !== e)), P(), H(), R.length ? J(n, "dismiss") : t.focus())
        : ("read" !== i && (i || e.read)) ||
          ((e.read = !0), P(), H(), "read" === i && J(n, "dismiss"));
    }
  });
  const Q = (t, e) => (t.target && t.target.closest ? t.target.closest(e) : null),
    $ = () => document.documentElement.getAttribute("data-theme") || "everforest";
  let K = null;
  (document.addEventListener(
    "click",
    (t) => {
      Q(t, "[data-theme-choice]") && (K = { from: $(), at: Date.now() });
    },
    !0,
  ),
    new MutationObserver(() => {
      if (!K) return;
      if (Date.now() - K.at > 3e3) return void (K = null);
      const t = $();
      t !== K.from && ((K = null), F("theme", "Theme changed to " + (i[t] || t), t, { quiet: !0 }));
    }).observe(document.documentElement, { attributes: !0, attributeFilter: ["data-theme"] }),
    document.addEventListener("quick-message:sent", () => {
      F("message", "Message sent", "quick-message", { quiet: !0 });
    }),
    document.addEventListener("copy:result", (t) => {
      const e = t.detail || {},
        n = "phone" === e.type || "email" === e.type ? e.type : "link",
        o =
          "phone" === e.type
            ? "Phone number"
            : "email" === e.type
              ? "Email address"
              : e.label || "Link";
      F(
        n,
        e.success ? o + " copied" + (n === "link" ? "" : ": " + (document.querySelector('.js-copy-trigger[data-copy-type="'+n+'"]')?.dataset.copyValue||"")) : "Could not copy " + (e.custom ? o : o.toLowerCase()),
        "copy-" + n + "-" + o,
      );
    }),
    document.addEventListener(
      "click",
      (t) => {
        const e = Q(t, "a[download]");
        e &&
          /\.pdf([?#]|$)/i.test(e.getAttribute("href") || "") &&
          F("resume", "Resume download started", "resume");
      },
      !0,
    ));
  const X = [
    ["github.com", "GitHub"],
    ["linkedin.com", "LinkedIn"],
  ];
  function Y(t) {
    if ("auxclick" === t.type && 1 !== t.button) return;
    const e = (function (t) {
      if (!t || t.hasAttribute("download")) return null;
      const e = t.getAttribute("href");
      if (!e || "#" === e.charAt(0)) return null;
      let n;
      try {
        n = new URL(t.href);
      } catch (t) {
        return null;
      }
      return ("http:" !== n.protocol && "https:" !== n.protocol) ||
        n.origin === window.location.origin
        ? null
        : n;
    })(Q(t, "a[href]"));
    if (!e) return;
    const n = e.hostname.replace(/^www\./, ""),
      o = X.find((t) => n === t[0] || n.endsWith("." + t[0]));
    t.defaultPrevented ||
      (o ? F("social", "Opened " + o[1], e.href) : F("link", "Opened " + n, e.href));
  }
  (document.addEventListener("click", Y, !0), document.addEventListener("auxclick", Y, !0));
  const Z = new WeakSet(),
    tt = new WeakSet();
  function et(t) {
    try {
      const e = t.contentDocument;
      if (!e || Z.has(e)) return;
      (Z.add(e), e.addEventListener("click", Y, !0), e.addEventListener("auxclick", Y, !0));
    } catch (t) {}
  }
  function nt(t) {
    tt.has(t) || (tt.add(t), t.addEventListener("load", () => et(t)), et(t));
  }
  (document.querySelectorAll("iframe").forEach(nt),
    new MutationObserver((t) => {
      t.forEach((t) =>
        t.addedNodes.forEach((t) => {
          1 === t.nodeType &&
            ("IFRAME" === t.tagName
              ? nt(t)
              : t.querySelector && t.querySelectorAll("iframe").forEach(nt));
        }),
      );
    }).observe(document.body, { childList: !0, subtree: !0 }),
    H());
})();
