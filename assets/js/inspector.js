!(function () {
  "use strict";
  var t = document.documentElement;
  try {
    /[?&]embed=1(&|$)/.test(location.search) && t.classList.add("pi-embed");
  } catch (t) {}
  var e = Array.prototype.slice.call(document.querySelectorAll(".pi-item[data-view]")),
    r = Array.prototype.slice.call(document.querySelectorAll(".pi-view")),
    a = document.querySelector(".pi-scroll"),
    i = document.getElementById("pi-crumb-dir"),
    o = document.getElementById("pi-crumb-file"),
    n = document.getElementById("pi-meta");
  if (e.length && r.length) {
    var l = e[0].getAttribute("data-view"),
      c = {
        walkthrough: "Video demo",
        gallery: "Screenshots",
        overview: "Overview",
        implementation: "How it’s built",
        features: "Features",
        stack: "Details",
      };
    e.forEach(function (t) {
      var e = t.getAttribute("data-view") || "",
        r = c[e] || e.charAt(0).toUpperCase() + e.slice(1);
      t.getAttribute("aria-label") || (t.setAttribute("aria-label", r), (t.title = r));
    });
    var u = {
      video: "walkthrough",
      "portfolio-details": "walkthrough",
      details: "overview",
      "project-screenshots": "gallery",
    };
    (e.forEach(function (t) {
      t.addEventListener("click", function (e) {
        (e.preventDefault(), f(t.getAttribute("data-view"), { push: !0 }));
      });
    }),
      document.querySelector(".pi-tree").addEventListener("keydown", function (t) {
        var r = e.indexOf(document.activeElement);
        if (!(r < 0)) {
          var a = null;
          ("ArrowDown" === t.key || "ArrowRight" === t.key
            ? (a = (r + 1) % e.length)
            : "ArrowUp" === t.key || "ArrowLeft" === t.key
              ? (a = (r - 1 + e.length) % e.length)
              : "Home" === t.key
                ? (a = 0)
                : "End" === t.key && (a = e.length - 1),
            null !== a &&
              (t.preventDefault(), f(e[a].getAttribute("data-view"), { push: !0, focus: !0 })));
        }
      }),
      document.addEventListener("click", function (t) {
        var e = t.target.closest && t.target.closest("a[data-goto]");
        e && (t.preventDefault(), f(e.getAttribute("data-goto"), { push: !0 }));
      }));
    var s = Array.prototype.slice.call(document.querySelectorAll(".pi-filter[data-filter]"));
    if (s.length) {
      var d = Array.prototype.slice.call(
        document.querySelectorAll("#project-screenshots .pi-thumb"),
      );
      s.forEach(function (t) {
        t.addEventListener("click", function () {
          var e = t.getAttribute("data-filter");
          (s.forEach(function (e) {
            e.setAttribute("aria-pressed", e === t ? "true" : "false");
          }),
            d.forEach(function (t) {
              t.hidden = !("*" === e || t.matches(e));
            }),
            a && (a.scrollTop = 0));
        });
      });
    }
    /* Android: swipe left / right to the next / previous category (same order as the icons, no wrap-around) */
    var w = document.querySelector(".pi-content"),
      p = null,
      blocked = function (el) {
        if (el.closest("input,textarea,select,video,audio,iframe,[contenteditable]")) return true;
        for (; el && el !== w && !el.classList.contains("pi-scroll"); el = el.parentElement)
          if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX))
            return true; /* screenshot strip, wide table: it scrolls sideways itself */
        return false;
      };
    if (w) {
      var passive = { passive: true };
      w.addEventListener(
        "touchstart",
        function (ev) {
          var el = ev.target.nodeType === 1 ? ev.target : ev.target.parentElement;
          p =
            t.classList.contains("ref-droid") && ev.touches.length === 1 && !blocked(el)
              ? { x: ev.touches[0].clientX, y: ev.touches[0].clientY, at: Date.now() }
              : null;
        },
        passive,
      );
      w.addEventListener(
        "touchmove",
        function (ev) {
          ev.touches.length > 1 && (p = null);
        },
        passive,
      );
      w.addEventListener("touchcancel", function () { p = null; }, passive);
      w.addEventListener(
        "touchend",
        function (ev) {
          if (!p) return;
          var dx = ev.changedTouches[0].clientX - p.x,
            dy = ev.changedTouches[0].clientY - p.y,
            quick = Date.now() - p.at < 600;
          p = null;
          if (!quick || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
          var dir = dx < 0 ? 1 : -1,
            cur = e.findIndex(function (item) {
              return item.getAttribute("aria-selected") === "true";
            }),
            next = e[cur + dir];
          if (!next) return;
          f(next.getAttribute("data-view"), { push: !0 });
          var view = document.getElementById("view-" + next.getAttribute("data-view"));
          view &&
            view.animate &&
            !matchMedia("(prefers-reduced-motion: reduce)").matches &&
            view.animate(
              [
                { transform: "translateX(" + dir * 48 + "px)", opacity: 0.4 },
                { transform: "none", opacity: 1 },
              ],
              { duration: 240, easing: "cubic-bezier(.2,0,0,1)" },
            );
        },
        passive,
      );
    }
    (window.addEventListener("hashchange", function () {
      f(location.hash);
    }),
      f(location.hash, { initial: !0 }));
  }
  function f(t, c) {
    if (
      ((c = c || {}),
      (t = (function (t) {
        return (
          (t = (t || "").replace(/^#/, "")),
          (t = u[t] || t),
          e.some(function (e) {
            return e.getAttribute("data-view") === t;
          })
            ? t
            : l
        );
      })(t)),
      e.forEach(function (e) {
        var r = e.getAttribute("data-view") === t;
        if (
          (e.setAttribute("aria-selected", r ? "true" : "false"),
          (e.tabIndex = r ? 0 : -1),
          r &&
            (i && (i.textContent = e.getAttribute("data-dir") || ""),
            o && (o.textContent = e.getAttribute("data-file") || ""),
            n && (n.textContent = e.getAttribute("data-meta") || ""),
            c.focus && e.focus(),
            e.scrollIntoView && !c.initial))
        )
          try {
            e.scrollIntoView({ block: "nearest", inline: "nearest" });
          } catch (t) {}
      }),
      r.forEach(function (e) {
        e.hidden = e.id !== "view-" + t;
      }),
      a && (a.scrollTop = 0),
      c.push)
    )
      try {
        history.replaceState(null, "", "#" + t);
      } catch (t) {}
  }
})();
