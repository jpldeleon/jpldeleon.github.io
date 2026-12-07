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
