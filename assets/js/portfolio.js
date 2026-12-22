!(function () {
  "use strict";
  var t = document.getElementById("portfolio");
  if (t && t.classList.contains("pj")) {
    var e = Array.prototype.slice.call(t.querySelectorAll(".pj-chip")),
      i = Array.prototype.slice.call(t.querySelectorAll(".pj-card"));
    e.forEach(function (t) {
      t.addEventListener("click", function () {
        var n;
        ((n = t.getAttribute("data-filter")),
          e.forEach(function (t) {
            t.setAttribute("aria-pressed", t.getAttribute("data-filter") === n ? "true" : "false");
          }),
          i.forEach(function (t) {
            var e = (t.getAttribute("data-cats") || "").split(" ");
            t.hidden = !("all" === n || e.indexOf(n) > -1);
          }));
      });
    });
    var n = document.createElement("div");
    ((n.className = "pj-peek"),
      n.setAttribute("aria-hidden", "true"),
      document.body.appendChild(n),
      i.forEach(function (t) {
        (t.addEventListener("pointerenter", function (e) {
          if ("touch" !== e.pointerType) {
            var i = (function (t) {
              var e = t.getAttribute("data-shot");
              if (e) return e;
              var i = t.querySelector("img");
              return i ? i.currentSrc || i.src : "";
            })(t);
            i &&
              ((n.style.backgroundImage = 'url("' + i.replace(/"/g, "%22") + '")'),
              r(e),
              n.classList.add("is-on"));
          }
        }),
          t.addEventListener("pointermove", function (t) {
            n.classList.contains("is-on") && r(t);
          }),
          t.addEventListener("pointerleave", function () {
            n.classList.remove("is-on");
          }));
      }));
  }
  function r(t) {
    var e = 220,
      i = 137.5,
      r = t.clientX + 16,
      a = t.clientY + 16;
    (r + e > window.innerWidth - 8 && (r = t.clientX - e - 16),
      a + i > window.innerHeight - 8 && (a = t.clientY - i - 16),
      (n.style.left = Math.max(8, r) + "px"),
      (n.style.top = Math.max(8, a) + "px"));
  }
})();
