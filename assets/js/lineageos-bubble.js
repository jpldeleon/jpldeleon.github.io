(() => {
  "use strict";
  const e = window.matchMedia(
      "(max-width:768px), (hover:none) and (pointer:coarse) and (orientation:portrait) and (max-width:1100px), (hover:none) and (pointer:coarse) and (max-height:500px)",
    ),
    t = () => window.matchMedia("(prefers-reduced-motion:reduce)").matches,
    s = /^(project|cert):/,
    a = 56,
    n = (e, t, s) => Math.max(t, Math.min(s, e)),
    o = () => window.innerWidth,
    i = () => window.innerHeight,
    r = new Map();
  let l, d, c;
  const p = () => {
      for (const e of r.values()) if (!e.collapsed && e.el.isConnected) return e;
      return null;
    },
    u = () => {
      const t = e.matches ? p() : null,
        s = [...r.values()].filter((e) => e.bub);
      if ((l.classList.toggle("row", !!t), t)) {
        const e = s.length + 1,
          a = Math.round((o() - (46 * e + 10 * (e - 1))) / 2);
        (s.forEach((e, s) => {
          ((e.tx = a + 56 * s), (e.ty = 40), (e.ts = 46));
          const n = e.bub;
          (n.classList.add("show", "inrow"),
            n.classList.toggle("active", e === t),
            (n.style.left = e.tx + "px"),
            (n.style.top = e.ty + "px"));
        }),
          (c.style.left = a + 56 * s.length + "px"),
          (c.style.top = "40px"),
          c.classList.add("show", "inrow"));
      } else
        (c.classList.remove("show", "inrow"),
          s.forEach((e) => {
            (e.placed ||
              ((e.y = ((e) => {
                const t = [...r.values()].filter((t) => t.placed && t.side === e).map((e) => e.y);
                let s = 150;
                for (; t.some((e) => Math.abs(e - s) < 64) && s < i() - a - 130;) s += 66;
                return s;
              })(e.side)),
              (e.placed = !0)),
              (e.ts = a),
              (e.tx = "l" === e.side ? 6 : o() - a - 6),
              (e.ty = n(e.y, 40, i() - a - 130)));
            const t = e.bub;
            (t.classList.remove("inrow", "active"),
              t.classList.toggle("show", e.collapsed),
              t.classList.toggle("l", "l" === e.side),
              t.classList.toggle("r", "r" === e.side),
              (t.style.left = e.tx + "px"),
              (t.style.top = e.ty + "px"));
          }));
    },
    m = (t) => {
      const s = t.el;
      if (!e.matches || !s.isConnected) return;
      const a = Math.max(240, i() - 126 - 106);
      let n = 106,
        o = a;
      if (s.classList.contains("is-lite")) {
        const e = parseFloat(s.style.height) || a;
        ((o = Math.min(e, a)), (n = Math.round(106 + (a - o) / 2)));
      }
      (s.style.getPropertyValue("--adr-top") !== n + "px" &&
        s.style.setProperty("--adr-top", n + "px"),
        s.style.getPropertyValue("--adr-h") !== o + "px" &&
          s.style.setProperty("--adr-h", o + "px"));
    },
    f = (s, a) => {
      if (s.collapsed || !e.matches || !s.el.isConnected) return;
      ((s.collapsed = !0), u());
      const n = s.el,
        o = n.getBoundingClientRect(),
        i = (e) => {
          (n.classList.add("adr-bubbled"),
            n.classList.remove("is-focused"),
            (n.style.transformOrigin = ""),
            e && e.cancel(),
            p() ||
              (s.bub.classList.add("tipon"),
              clearTimeout(s.tipT),
              (s.tipT = setTimeout(() => s.bub.classList.remove("tipon"), 1900))));
        };
      if (a || t()) return i();
      n.style.transformOrigin = s.tx + s.ts / 2 - o.left + "px " + (s.ty + s.ts / 2 - o.top) + "px";
      const r = n.animate(
        [
          { transform: "scale(1)", opacity: 1 },
          { transform: "scale(.06)", opacity: 0 },
        ],
        { duration: 260, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" },
      );
      ((r.onfinish = () => i(r)), (r.oncancel = () => i(null)));
    },
    y = (s, a) => {
      if (!s.collapsed || !s.el.isConnected) return;
      ((s.collapsed = !1),
        r.forEach((t) => {
          t !== s && !t.collapsed && e.matches && f(t);
        }),
        u(),
        m(s));
      const n = s.el;
      if ((n.classList.remove("adr-bubbled"), n.dispatchEvent(new Event("pointerdown")), a || t()))
        return;
      const o = n.getBoundingClientRect();
      n.style.transformOrigin = s.tx + s.ts / 2 - o.left + "px " + (s.ty + s.ts / 2 - o.top) + "px";
      const i = n.animate(
        [
          { transform: "scale(.06)", opacity: 0 },
          { transform: "scale(1)", opacity: 1 },
        ],
        { duration: 300, easing: "cubic-bezier(.2,.9,.3,1.1)" },
      );
      i.onfinish = i.oncancel = () => {
        n.style.transformOrigin = "";
      };
    },
    h = (e) => {
      const t = document.createElement("button");
      ((t.type = "button"),
        (t.className = "adr-bub"),
        (t.dataset.kind = e.kind),
        t.setAttribute("aria-label", e.title),
        (t.innerHTML =
          '<i class="' + e.icon + '" aria-hidden="true"></i><span class="tip"></span>'),
        (t.querySelector(".tip").textContent = e.title),
        l.insertBefore(t, c),
        (e.bub = t));
      let s = null;
      (t.addEventListener("pointerdown", (e) => {
        e.button > 0 ||
          ((s = {
            id: e.pointerId,
            sx: e.clientX,
            sy: e.clientY,
            ox: t.offsetLeft,
            oy: t.offsetTop,
            size: t.offsetWidth,
            moved: !1,
            near: !1,
            row: !!p(),
          }),
          t.setPointerCapture(e.pointerId));
      }),
        t.addEventListener("pointermove", (e) => {
          if (!s || e.pointerId !== s.id) return;
          const a = e.clientX - s.sx,
            r = e.clientY - s.sy,
            l = s.size;
          if (!s.moved) {
            if (Math.hypot(a, r) < 8) return;
            ((s.moved = !0),
              t.classList.add("drag"),
              t.classList.remove("tipon"),
              d.classList.add("show"));
          }
          let c = n(s.ox + a, 0, o() - l),
            p = n(s.oy + r, 32, i() - l);
          const u = o() / 2,
            m = i() - 100 - 30;
          ((s.near = Math.hypot(c + l / 2 - u, p + l / 2 - m) < 84),
            d.classList.toggle("near", s.near),
            s.near && ((c = u - l / 2), (p = m - l / 2)),
            (t.style.left = c + "px"),
            (t.style.top = p + "px"));
        }));
      const r = (r, l) => {
        if (!s || r.pointerId !== s.id) return;
        const c = s;
        ((s = null),
          t.classList.remove("drag"),
          d.classList.remove("show", "near"),
          c.moved
            ? !c.near || l
              ? (c.row ||
                  ((e.side = t.offsetLeft + 28 < o() / 2 ? "l" : "r"),
                  (e.y = n(t.offsetTop, 40, i() - a - 130)),
                  (e.placed = !0)),
                u())
              : ((e) => {
                  (e.bub.classList.add("dying"),
                    setTimeout(() => {
                      const t = e.el.querySelector(".wm-close");
                      t ? t.click() : e.close && e.close();
                    }, 180));
                })(e)
            : l || (e.collapsed ? y(e) : f(e)));
      };
      (t.addEventListener("pointerup", (e) => r(e, !1)),
        t.addEventListener("pointercancel", (e) => r(e, !0)),
        t.addEventListener("keydown", (t) => {
          ("Enter" !== t.key && " " !== t.key) || (t.preventDefault(), e.collapsed ? y(e) : f(e));
        }));
    },
    b = (t) => {
      const a = t.getAttribute("data-wm-app");
      if (!a || !s.test(a) || r.has(a)) return;
      const n = t.querySelector(".wm-title i"),
        o = {
          id: a,
          el: t,
          kind: a.split(":")[0],
          collapsed: !1,
          placed: !1,
          side: "r",
          y: 0,
          bub: null,
          tx: 0,
          ty: 0,
          ts: 46,
          icon: n ? n.className : "fa-solid fa-window-maximize",
          title: t.getAttribute("aria-label") || a,
        };
      (r.set(a, o),
        h(o),
        r.forEach((t) => {
          t !== o && !t.collapsed && e.matches && f(t);
        }),
        m(o),
        u(),
        new MutationObserver(() => m(o)).observe(t, {
          attributes: !0,
          attributeFilter: ["style"],
        }));
      const i = t.querySelector(".wm-titlebar");
      if (i) {
        let s = null;
        const a = () => {
          ((s = null), (t.style.translate = ""));
        };
        (i.addEventListener("pointerdown", (t) => {
          e.matches && !t.target.closest(".wm-btn") && (s = t.clientY);
        }),
          i.addEventListener("pointermove", (e) => {
            if (null == s) return;
            const n = e.clientY - s;
            ((t.style.translate = n > 0 ? "0 " + 0.6 * Math.min(n, 120) + "px" : ""),
              n > 70 && (a(), f(o)));
          }),
          i.addEventListener("pointerup", a),
          i.addEventListener("pointercancel", a));
      }
    },
    w = (t) => {
      ((l = document.createElement("div")),
        (l.id = "adr-bubbles"),
        (l.className = "adr-layer"),
        (l.innerHTML =
          '<div class="adr-bx" aria-hidden="true"><i class="fa-solid fa-xmark"></i></div><button type="button" class="adr-bub adr-plus" data-app="portfolio" aria-label="All projects"><i class="fa-solid fa-plus" aria-hidden="true"></i></button>'),
        document.body.appendChild(l),
        (d = l.children[0]),
        (c = l.children[1]),
        c.addEventListener("click", () => r.forEach((e) => f(e))),
        new MutationObserver((e) =>
          e.forEach((e) => {
            (e.addedNodes.forEach((e) => {
              1 === e.nodeType && e.matches(".wm-window") && b(e);
            }),
              e.removedNodes.forEach((e) => {
                1 === e.nodeType &&
                  e.matches(".wm-window") &&
                  ((e) => {
                    const t = r.get(e);
                    t && (clearTimeout(t.tipT), t.bub && t.bub.remove(), r.delete(e), u());
                  })(e.getAttribute("data-wm-app"));
              }));
          }),
        ).observe(t, { childList: !0 }),
        t.querySelectorAll(".wm-window").forEach(b),
        document.addEventListener(
          "click",
          (e) => {
            const t = e.target.closest && e.target.closest("[data-app]"),
              s = t && r.get(t.getAttribute("data-app"));
            s && s.collapsed && y(s);
          },
          !0,
        ),
        window.addEventListener("resize", () => {
          (r.forEach(m), u());
        }));
      const s = () => {
        (e.matches || r.forEach((e) => y(e, !0)), u());
      };
      e.addEventListener ? e.addEventListener("change", s) : e.addListener(s);
    },
    v = () => {
      if (
        (window.adrBubbles && window.adrBubbles.closeAll) ||
        document.getElementById("adr-bubbles")
      )
        return;
      const e = document.getElementById("wm-layer");
      e ? w(e) : setTimeout(v, 250);
    };
  window.adrBubbles = window.adrBubbles || {
    ready: () => !!l,
    has: (e) => r.has(e),
    isCollapsed: (e) => {
      const t = r.get(e);
      return !!(t && t.collapsed);
    },
    open: (e) => {
      const t = r.get(e);
      t && t.collapsed && y(t);
    },
    add: (o) => {
      if (!l || !o || !o.id || r.has(o.id)) return !1;
      const x = {
        id: o.id,
        el: o.el,
        kind: o.kind || "app",
        collapsed: !1,
        placed: !1,
        side: "r",
        y: 0,
        bub: null,
        tx: 0,
        ty: 0,
        ts: 46,
        icon: o.icon || "fa-solid fa-window-maximize",
        title: o.title || o.id,
        close: o.close,
      };
      (r.set(o.id, x),
        h(x),
        r.forEach((t) => {
          t !== x && !t.collapsed && e.matches && f(t);
        }),
        m(x),
        u(),
        new MutationObserver(() => m(x)).observe(o.el, {
          attributes: !0,
          attributeFilter: ["style"],
        }));
      const i = o.bar;
      if (i) {
        let t = null;
        const s = () => {
          ((t = null), (o.el.style.translate = ""));
        };
        (i.addEventListener("pointerdown", (e) => {
          !e.target.closest("button") && (t = e.clientY);
        }),
          i.addEventListener("pointermove", (e) => {
            if (null == t) return;
            const a = e.clientY - t;
            ((o.el.style.translate = a > 0 ? "0 " + 0.6 * Math.min(a, 120) + "px" : ""),
              a > 70 && (s(), f(x)));
          }),
          i.addEventListener("pointerup", s),
          i.addEventListener("pointercancel", s));
      }
      return !0;
    },
    remove: (e) => {
      const t = r.get(e);
      t && (clearTimeout(t.tipT), t.bub && t.bub.remove(), r.delete(e), u());
    },
  };
  const X = (n = 40) => {
    const t = document.getElementById("adr-top");
    if (!t) return void (n > 0 && setTimeout(() => X(n - 1), 250));
    if (t.querySelector(".adr-viz")) return;
    const z = document.createElement("span");
    ((z.className = "adr-viz"), z.setAttribute("aria-hidden", "true"));
    for (let i = 0; i < 10; i++) z.appendChild(document.createElement("i"));
    t.appendChild(z);
  };
  "loading" === document.readyState
    ? document.addEventListener("DOMContentLoaded", () => {
        (setTimeout(v, 400), X());
      })
    : (setTimeout(v, 400), X());
})();
