(function () {
  "use strict";
  const y = document.querySelector(".typed");
  y &&
    typeof Typed < "u" &&
    new Typed(".typed", {
      strings: y.getAttribute("data-typed-items").split(","),
      loop: !0,
      typeSpeed: 100,
      backSpeed: 50,
      backDelay: 2e3,
    });
  const l =
    typeof GLightbox == "function"
      ? GLightbox({
          selector: ".glightbox",
          draggable: !1,
          touchNavigation: !1,
          touchFollowAxis: !1,
          dragAutoSnap: !1,
          dragToleranceX: 0,
          dragToleranceY: 0,
          openEffect: "fade",
          closeEffect: "fade",
          slideEffect: "fade",
          zoomable: !1,
        })
      : { on() {}, close() {}, settings: {} };
  typeof GLightbox != "function" && console.warn("GLightbox failed to load: lightbox disabled.");
  function m() {
    document.querySelectorAll(".glightbox-container .gslide").forEach(function (t) {
      const e = t.querySelector(".gslide-image, .gslide-video"),
        n = t.querySelector(".gslide-description.description-bottom");
      e &&
        n &&
        (n.parentElement !== e && e.insertBefore(n, e.firstChild),
        n.classList.add("lightbox-terminal-mounted"),
        n.querySelectorAll(".gclose:not([data-glightbox-close])").forEach(function (o) {
          o.remove();
        }));
    });
  }
  (["open", "slide_before_load", "slide_after_load", "slide_changed"].forEach(function (t) {
    l.on(t, function () {
      (requestAnimationFrame(m), setTimeout(m, 60), setTimeout(m, 220));
    });
  }),
    window.addEventListener("load", function () {
      window.location.hash &&
        document.querySelector(window.location.hash) &&
        setTimeout(function () {
          const t = document.querySelector(window.location.hash),
            e = getComputedStyle(t).scrollMarginTop;
          window.scrollTo({ top: t.offsetTop - parseInt(e), behavior: "smooth" });
        }, 100);
    }));
  const u = document.querySelectorAll(".theme-dot");
  if (u.length) {
    let t = function (e) {
      (e === "everforest"
        ? document.documentElement.removeAttribute("data-theme")
        : document.documentElement.setAttribute("data-theme", e),
        localStorage.setItem("site-theme", e),
        u.forEach(function (i) {
          const s = i.getAttribute("data-theme-choice") === e;
          (i.classList.toggle("active", s), i.setAttribute("aria-pressed", s ? "true" : "false"));
        }));
      const n = Array.from(u).find(function (i) {
          return i.getAttribute("data-theme-choice") === e;
        }),
        o = n ? getComputedStyle(n) : null,
        c = o ? o.getPropertyValue("--dot-hi").trim() || o.backgroundColor : "";
      c && c !== "transparent" && c !== "rgba(0, 0, 0, 0)"
        ? document.documentElement.style.setProperty("--sb-thumb", c)
        : document.documentElement.style.removeProperty("--sb-thumb");
    };
    (t(document.documentElement.getAttribute("data-theme") || "everforest"),
      u.forEach(function (e) {
        e.addEventListener("click", function () {
          t(e.getAttribute("data-theme-choice"));
        });
      }),
      u[0].parentElement.addEventListener("keydown", function (e) {
        const n = Array.from(u),
          o = n.indexOf(document.activeElement);
        if (o < 0) return;
        const c = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key];
        let i = -1;
        if (c) i = o + c;
        else if (e.key === "Home") i = 0;
        else if (e.key === "End") i = n.length - 1;
        else return;
        (e.preventDefault(), i >= 0 && i < n.length && n[i].focus());
      }));
  }
  function h(t, e, n, o) {
    const c = o || (t === "phone" ? "Phone" : "Email");
    document.dispatchEvent(
      new CustomEvent("copy:result", { detail: { type: t, success: e, label: c, custom: !!o } }),
    );
  }
  document.querySelectorAll(".js-copy-trigger").forEach(function (t) {
    t.addEventListener("click", function (e) {
      e.preventDefault();
      const n = t.getAttribute("data-copy-value"),
        o = t.getAttribute("data-copy-type"),
        c = t.getAttribute("data-copy-label");
      navigator.clipboard && navigator.clipboard.writeText
        ? navigator.clipboard
            .writeText(n)
            .then(function () {
              h(o, !0, c);
            })
            .catch(function () {
              h(o, !1, c);
            })
        : h(o, !1, c);
    });
  });
  const a = document.getElementById("taskbar-menu-btn"),
    r = document.getElementById("app-menu");
  function p() {
    if (!a || !r) return;
    const t = a.getBoundingClientRect(),
      e = r.getBoundingClientRect();
    let n = t.left + t.width / 2 - e.width / 2;
    const o = window.innerWidth - e.width - 14;
    (n < 14 && (n = 14),
      n > o && (n = Math.max(14, o)),
      (r.style.left = n + "px"),
      (r.style.bottom =
        window.innerHeight -
        (document.getElementById("top-panel") || a).getBoundingClientRect().top +
        "px"));
  }
  function b() {
    r &&
      (r.classList.remove("open"),
      r.setAttribute("aria-hidden", "true"),
      a.setAttribute("aria-expanded", "false"),
      a.classList.remove("active"));
  }
  function f() {
    return r && r.classList.contains("open");
  }
  let menuFrame = 0;
  function scheduleMenuPosition() {
    if (menuFrame) return;
    menuFrame = requestAnimationFrame(function () {
      menuFrame = 0;
      f() && p();
    });
  }
  a &&
    r &&
    (a.addEventListener("click", function (t) {
      (t.stopPropagation(),
        f()
          ? b()
          : (r.classList.add("open"),
            r.setAttribute("aria-hidden", "false"),
            a.setAttribute("aria-expanded", "true"),
            a.classList.add("active"),
            p()));
    }),
    document.addEventListener("click", function (t) {
      f() && !r.contains(t.target) && t.target !== a && b();
    }),
    window.addEventListener("resize", scheduleMenuPosition),
    window.addEventListener("scroll", scheduleMenuPosition, { passive: true }),
    document.addEventListener("keydown", function (t) {
      t.key === "Escape" && f() && b();
    }));
  const w = function () {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    },
    x = "cubic-bezier(.2, .8, .2, 1)";
  function A(t, e) {
    return (
      (e = e || 220),
      new Promise(function (n) {
        if (!t || w()) return n([]);
        const o = t.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: e,
          easing: "ease-out",
          fill: "forwards",
        });
        o.finished
          .then(function () {
            n([o]);
          })
          .catch(function () {
            n([o]);
          });
      })
    );
  }
  let d = null,
    g = !1;
  function E(t, e) {
    const n = t.target && t.target.closest ? t.target.closest("[" + e + "]") : null;
    if (n) return n;
    if (!t.clientX && !t.clientY) return null;
    const o = document.querySelectorAll(".glightbox-container [" + e + "]");
    for (const c of o) {
      const i = c.getBoundingClientRect();
      if (
        i.width &&
        i.height &&
        t.clientX >= i.left &&
        t.clientX <= i.right &&
        t.clientY >= i.top &&
        t.clientY <= i.bottom
      )
        return c;
    }
    return null;
  }
  function v(t) {
    if (t.type === "pointerup" && t.button !== 0) return;
    const e = document.querySelector(".glightbox-container");
    if (!e) return;
    const n = E(t, "data-glightbox-minimize"),
      o = n ? null : E(t, "data-glightbox-close");
    if ((!n && !o) || (t.preventDefault(), t.stopPropagation(), g)) return;
    g = !0;
    const c = function () {
      try {
        const i = l.settings.closeEffect;
        l.settings.closeEffect = "none";
        try {
          l.close();
        } finally {
          l.settings.closeEffect = i;
        }
      } catch {}
      setTimeout(function () {
        if (document.querySelector(".glightbox-container")) {
          (document.querySelectorAll(".glightbox-container").forEach(function (i) {
            i.remove();
          }),
            ["glightbox-open", "glightbox-mobile", "gscrollbar-fixer"].forEach(function (i) {
              (document.body.classList.remove(i), document.documentElement.classList.remove(i));
            }),
            (document.body.style.overflow = ""),
            (document.documentElement.style.overflow = ""));
          try {
            ((l.closing = null), (l.lightboxOpen = !1), (l.built = !1));
          } catch {}
        }
        g = !1;
      }, 300);
    };
    (o || t.key === "Escape") && A(e, 220).then(c).catch(c);
  }
  (document.addEventListener(
    "click",
    function (t) {
      const e = t.target.closest(".portfolio-image-link.glightbox, a.glightbox");
      if (!e) return;
      const n = e.closest(".portfolio-wrap") || e.closest(".portfolio-item");
      d = n ? n.getBoundingClientRect() : null;
    },
    !0,
  ),
    l.on("slide_after_load", function (t) {
      if (!d) return;
      const e = d;
      if (w()) {
        d = null;
        return;
      }
      const n = t && t.slideNode,
        o = document.querySelector(".glightbox-container .gslide.current");
      if (!o || (n && !o.contains(n) && o !== n)) return;
      const c = o.querySelector(".gslide-media"),
        i = o.querySelector(".gslide-image, .gslide-video");
      if (!c || !i) return;
      ((d = null), m(), (c.style.transformOrigin = "50% 50%"));
      const s = i.getBoundingClientRect();
      if (!s.width || !s.height) return;
      const L = e.left + e.width / 2 - (s.left + s.width / 2),
        S = e.top + e.height / 2 - (s.top + s.height / 2),
        k = Math.max(e.width / s.width, 0.05),
        q = Math.max(e.height / s.height, 0.05);
      c.animate(
        [
          {
            transform: "translate(" + L + "px, " + S + "px) scale(" + k + ", " + q + ")",
            opacity: 0.2,
          },
          { transform: "translate(0, 0) scale(1, 1)", opacity: 1 },
        ],
        { duration: 340, easing: x },
      );
    }),
    l.on("open", function () {
      ((g = !1),
        setTimeout(function () {
          d = null;
        }, 900));
    }),
    l.on("close", function () {
      g = !1;
    }),
    [
      "touchstart",
      "touchmove",
      "touchend",
      "touchcancel",
      "mousedown",
      "mousemove",
      "mouseup",
      "dragstart",
    ].forEach(function (t) {
      window.addEventListener(
        t,
        function (e) {
          const n = e.target;
          if (n && n.closest && n.closest(".glightbox-container")) {
            if (
              n.closest(
                "[data-glightbox-close], [data-glightbox-minimize], .lightbox-window-controls",
              )
            )
              return;
            (e.stopPropagation(), (t === "dragstart" || t === "touchmove") && e.preventDefault());
          }
        },
        { capture: !0, passive: !1 },
      );
    }),
    window.addEventListener("pointerup", v, !0),
    window.addEventListener("click", v, !0));
})();
