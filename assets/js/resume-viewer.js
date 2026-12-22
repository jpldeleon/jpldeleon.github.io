!(function () {
  "use strict";
  (() => {
    if (!window.fetch || !window.URL || !URL.createObjectURL) return;
    const e = "a.sidebar-cta[download], a.btn-live[download]",
      t = {},
      r = (e) =>
        t[e] ||
        (t[e] = fetch(e, { credentials: "same-origin" })
          .then((e) => {
            if (!e.ok) throw new Error(e.status);
            return e.blob();
          })
          .then((e) => URL.createObjectURL(new Blob([e], { type: "application/pdf" })))),
      n = (e, t) => {
        const r = document.createElement("a");
        ((r.href = e),
          (r.download = t),
          (r.hidden = !0),
          r.setAttribute("data-direct-dl", ""),
          document.body.appendChild(r),
          r.click(),
          r.remove());
      };
    document.addEventListener(
      "click",
      (a) => {
        if (a.button || a.metaKey || a.ctrlKey || a.shiftKey || a.altKey) return;
        const o = a.target.closest && a.target.closest(e);
        if (!o || o.hasAttribute("data-direct-dl")) return;
        a.preventDefault();
        const i = o.getAttribute("href"),
          l = ((e) => e.split("/").pop().split("?")[0] || "resume.pdf")(i);
        r(i)
          .then((e) => n(e + "#" + l, l))
          .catch(() => {
            (delete t[i], n(i, l));
          });
      },
      !0,
    );
  })();
  var e = document.getElementById("resume");
  if (e && e.classList.contains("rv")) {
    !(function () {
      var t = window.ToolboxManager,
        r = t && t.tools;
      if (r && r.length && !e.querySelector("#rv-view-tools")) {
        var n = e.querySelector(".rv-item[data-view]"),
          a = e.querySelectorAll(".rv-view"),
          o =
            e.querySelector('.rv-item[data-view="skills"]') ||
            Array.prototype.slice.call(e.querySelectorAll(".rv-item[data-view]")).pop(),
          i = e.querySelector("#rv-view-skills") || a[a.length - 1];
        if (n && i && o) {
          var l = n.cloneNode(!0);
          (l.removeAttribute("id"),
            l.setAttribute("data-view", "tools"),
            l.setAttribute("data-dir", "~/cv/"),
            l.setAttribute("data-file", "tools.md"),
            l.setAttribute("data-label", "Tools"),
            l.setAttribute("data-meta", r.length + " tools"),
            l.setAttribute("aria-selected", "false"),
            (l.tabIndex = -1),
            l.hasAttribute("aria-controls") && l.setAttribute("aria-controls", "rv-view-tools"),
            l.removeAttribute("aria-label"));
          var c = l.querySelector("i");
          c && (c.className = "fa-solid fa-toolbox");
          var d = l.querySelector(".rv-name");
          d && (d.textContent = "Tools");
          var u = l.querySelector(".rv-count");
          (u && (u.textContent = String(r.length)), o.parentNode.insertBefore(l, o.nextSibling));
          var s = i.cloneNode(!1);
          ((s.id = "rv-view-tools"), (s.hidden = !1));
          var v = document.createElement("h3");
          ((v.className = "rv-h"), (v.textContent = "Tools"), s.appendChild(v));
          var f = document.createElement("p");
          ((f.className = "rv-sub"),
            (f.textContent = "Software I use, grouped by area."),
            s.appendChild(f));
          var m = [];
          if (
            (r.forEach(function (e) {
              m.indexOf(e.cat) < 0 && m.push(e.cat);
            }),
            m.forEach(function (e) {
              var t = document.createElement("div");
              t.className = "rv-tool-group";
              var n = document.createElement("h3");
              ((n.className = "rv-tool-cat"), (n.textContent = e));
              var a = document.createElement("ul");
              ((a.className = "rv-tools"),
                r
                  .filter(function (t) {
                    return t.cat === e;
                  })
                  .forEach(function (e) {
                    var t = document.createElement("li");
                    t.className = "rv-tool";
                    var r = document.createElement("i");
                    ((r.className = e.ic[0]),
                      r.setAttribute("aria-hidden", "true"),
                      r.setAttribute("data-fb", e.ic.slice(1).join("|")));
                    var n = document.createElement("span");
                    ((n.textContent = e.name),
                      t.appendChild(r),
                      t.appendChild(n),
                      a.appendChild(t));
                  }),
                t.appendChild(n),
                t.appendChild(a),
                s.appendChild(t));
            }),
            i.parentNode.insertBefore(s, i.nextSibling),
            "IntersectionObserver" in window)
          ) {
            var p = new IntersectionObserver(function (e) {
              e.some(function (e) {
                return e.isIntersecting;
              }) && (h(), s.querySelector("i[data-fb]") || p.disconnect());
            });
            p.observe(s);
          } else setTimeout(h, 800);
        }
      }
      function h() {
        s.querySelectorAll("i[data-fb]").forEach(function (e) {
          if (e.getClientRects().length) {
            var t = e.getAttribute("data-fb").split("|").filter(Boolean);
            for (e.removeAttribute("data-fb"); 0 === e.getBoundingClientRect().width && t.length;)
              e.className = t.shift();
            0 === e.getBoundingClientRect().width && ((e.className = ""), (e.textContent = "◈"));
          }
        });
      }
    })();
    var t = Array.prototype.slice.call(e.querySelectorAll(".rv-item[data-view]")),
      r = Array.prototype.slice.call(e.querySelectorAll(".rv-view")),
      n = Array.prototype.slice.call(e.querySelectorAll(".rv-mode[data-mode]")),
      a = e.querySelector(".rv-scroll"),
      o = e.querySelector(".rv-pdf"),
      i = e.querySelector("#rv-crumb-dir"),
      l = e.querySelector("#rv-crumb-file"),
      c = e.querySelector("#rv-meta"),
      d = e.querySelector(".rv-tree");
    if (t.length && r.length && a && o) {
      (!(function () {
        var t = e.querySelector(".rv-typed-text");
        if (t) {
          var r = (t.getAttribute("data-items") || "").split("|").filter(Boolean);
          r.length &&
            ((t.textContent = r[0]),
            "undefined" != typeof Typed &&
              ((window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) ||
                new Typed(t, {
                  strings: r,
                  typeSpeed: 70,
                  backSpeed: 35,
                  backDelay: 1800,
                  startDelay: 400,
                  loop: !0,
                })));
        }
      })(),
        t.forEach(function (e) {
          var t =
            e.getAttribute("data-label") || (e.querySelector(".rv-name") || {}).textContent || "";
          t && !e.getAttribute("aria-label") && (e.setAttribute("aria-label", t), (e.title = t));
        }));
      var u = { view: t[0].getAttribute("data-view"), mode: "text" },
        s = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches,
        v = 0,
        f = 0;
      (r.forEach(function (e) {
        e.hidden = !1;
      }),
        document.addEventListener("devmode:change", h));
      var m = !1;
      (a.addEventListener(
        "scroll",
        function () {
          m ||
            ((m = !0),
            requestAnimationFrame(y),
            f > Date.now() && setTimeout(y, f - Date.now() + 30));
        },
        { passive: !0 },
      ),
        t.forEach(function (e) {
          e.addEventListener("click", function (t) {
            (t.preventDefault(), w(e.getAttribute("data-view")));
          });
        }),
        n.forEach(function (e) {
          e.addEventListener("click", function () {
            g(e.getAttribute("data-mode"));
          });
        }),
        d &&
          d.addEventListener("keydown", function (e) {
            var r = t.indexOf(document.activeElement);
            if (!(r < 0)) {
              var n = null;
              ("ArrowDown" === e.key || "ArrowRight" === e.key
                ? (n = (r + 1) % t.length)
                : "ArrowUp" === e.key || "ArrowLeft" === e.key
                  ? (n = (r - 1 + t.length) % t.length)
                  : "Home" === e.key
                    ? (n = 0)
                    : "End" === e.key && (n = t.length - 1),
                null !== n &&
                  (e.preventDefault(), w(t[n].getAttribute("data-view"), { focus: !0 })));
            }
          }),
        w(u.view, { initial: !0 }));
    }
  }
  function p(e) {
    for (var r = 0; r < t.length; r++) if (t[r].getAttribute("data-view") === e) return t[r];
    return t[0];
  }
  function h() {
    var e = p(u.view),
      t = document.documentElement.classList.contains("dev");
    "pdf" === u.mode
      ? (i && (i.textContent = t ? "~/cv/" : ""),
        l && (l.textContent = t ? "JohnPaulDeLeon.pdf" : "Resume (PDF)"),
        c && (c.textContent = "1 page"))
      : (i && (i.textContent = (t && e.getAttribute("data-dir")) || ""),
        l &&
          (l.textContent = t
            ? e.getAttribute("data-file") || ""
            : e.getAttribute("data-label") || e.getAttribute("data-file") || ""),
        c && (c.textContent = e.getAttribute("data-meta") || ""));
  }
  function b(e) {
    var r = p(e);
    return (
      (u.view = r.getAttribute("data-view")),
      t.forEach(function (e) {
        var t = e === r;
        (e.setAttribute("aria-selected", t ? "true" : "false"), (e.tabIndex = t ? 0 : -1));
      }),
      h(),
      r
    );
  }
  function g(e) {
    ("text" !== e && "pdf" !== e) ||
      (e !== u.mode &&
        ("text" === u.mode && (v = a.scrollTop),
        (u.mode = e),
        n.forEach(function (t) {
          t.setAttribute("aria-pressed", t.getAttribute("data-mode") === e ? "true" : "false");
        }),
        (a.hidden = "text" !== e),
        (o.hidden = "pdf" !== e),
        "text" === e && ((a.scrollTop = v), y()),
        h()));
  }
  function w(e, t) {
    t = t || {};
    var r = b(e);
    "text" !== u.mode && g("text");
    var n = document.getElementById("rv-view-" + u.view);
    if (n) {
      var o = parseFloat(getComputedStyle(a).paddingTop) || 0,
        i = a.scrollTop + n.getBoundingClientRect().top - a.getBoundingClientRect().top - o,
        l = !s && !t.initial;
      ((f = Date.now() + (l ? 700 : 0)),
        a.scrollTo({ top: Math.max(0, i), behavior: l ? "smooth" : "auto" }));
    }
    if ((t.focus && r.focus(), r.scrollIntoView && !t.initial))
      try {
        r.scrollIntoView({ block: "nearest", inline: "nearest" });
      } catch (e) {}
  }
  function y() {
    if (((m = !1), !("text" !== u.mode || a.hidden || Date.now() < f))) {
      for (
        var e = a.getBoundingClientRect().top + (parseFloat(getComputedStyle(a).paddingTop) || 0),
          t = r[0],
          n = 0;
        n < r.length;
        n++
      )
        r[n].getBoundingClientRect().top - e <= 48 && (t = r[n]);
      a.scrollTop + a.clientHeight >= a.scrollHeight - 2 && (t = r[r.length - 1]);
      var o = t.id.replace("rv-view-", "");
      if (o !== u.view) {
        var i = b(o);
        if (i.scrollIntoView)
          try {
            i.scrollIntoView({ block: "nearest", inline: "nearest" });
          } catch (e) {}
      }
    }
  }
})();
