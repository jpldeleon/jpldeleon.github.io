/* Clock: the top-bar time pill shows the viewer's own time only; the separate zones applet shows the viewer's
   zone and Asia/Manila side by side. Updates itself every minute, no refresh needed. */
(function () {
  'use strict';
  var viewerTz;
  try { viewerTz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { }

  var zones = [
    { el: document.getElementById('wbc-local'), tz: viewerTz },                          /* time pill (viewer only) */
    { el: document.getElementById('wbz-local'), tz: viewerTz },                          /* zones applet */
    { el: document.getElementById('wbz-manila'), tz: 'Asia/Manila', abbr: 'PHT' }        /* Intl gives "GMT+8" for Manila in en-US */
  ].filter(function (z) { return z.el; });
  if (!zones.length) return;

  function fmt(tz, opts) {
    var o = {}; for (var k in opts) o[k] = opts[k];
    if (tz) o.timeZone = tz;
    try { return new Intl.DateTimeFormat(undefined, o); } catch (e) { return new Intl.DateTimeFormat(undefined, opts); }
  }
  function abbrOf(tz, now) {
    try {
      var parts = new Intl.DateTimeFormat('en-US', tz ? { timeZone: tz, timeZoneName: 'short' } : { timeZoneName: 'short' }).formatToParts(now);
      for (var i = 0; i < parts.length; i++) if (parts[i].type === 'timeZoneName') return parts[i].value;
    } catch (e) { }
    return '';
  }
  function set(node, text) { if (node && node.textContent !== text) node.textContent = text; }

  zones.forEach(function (z) {
    z.time = z.el.querySelector('.wbc-time');
    z.abbrEl = z.el.querySelector('.wbc-abbr');
    z.tf = fmt(z.tz, { hour: 'numeric', minute: '2-digit' });
    z.df = fmt(z.tz, { weekday: 'short', month: 'short', day: 'numeric' });
  });

  function tick() {
    var now = new Date();
    zones.forEach(function (z) {
      var abbr = z.abbr || abbrOf(z.tz, now);
      var name = z.tz ? z.tz.replace(/_/g, ' ') : abbr;
      var t = z.tf.format(now), d = z.df.format(now);
      set(z.time, t);
      if (z.time) z.time.setAttribute('datetime', now.toISOString());
      set(z.abbrEl, abbr);
      z.el.setAttribute('aria-label', name + (abbr ? ' (' + abbr + ')' : '') + ': ' + t + ', ' + d);
    });
  }
  function schedule() {
    setTimeout(function () { tick(); schedule(); }, 60000 - (Date.now() % 60000) + 50);   /* next minute boundary */
  }
  tick();
  schedule();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
  window.addEventListener('focus', tick);
})();