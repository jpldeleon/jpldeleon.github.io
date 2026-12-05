/* ==========================================================================
   conky.js  (DESKTOP ONLY)
   Click-to-expand for the Conky widgets. No dependencies, no new windows.
   Load AFTER linux-mint.js:  <script src="assets/js/conky.js"></script>

   - Uses linux-mint.js's own ANDROID_MQ to decide desktop vs Android. In the Android
     view it adds no class, no attributes and no behavior.
   - Adds nothing to <html>/<body> and does nothing until the page has loaded.
   - Expanded content is read from the page's own Resume / Portfolio DOM
     (single source of truth), nothing is duplicated here.
   - Never calls stopPropagation: linux-mint.js handles [data-app] and <a> clicks on
     `document`, so real controls are simply skipped by the widget handler.
   ========================================================================== */
(function () {
  'use strict';

  /* Same query linux-mint.js uses (ANDROID_MQ). Keep in sync if you change it there. */
  var ANDROID_MQ = '(max-width: 768px), (hover: none) and (pointer: coarse) and (orientation: portrait) and (max-width: 1100px), (hover: none) and (pointer: coarse) and (max-height: 500px)';

  /* Optional extra Environment rows. Your site does not state browsers anywhere,
     so none are invented: add e.g. ['Firefox', 'Chromium'] and the row appears. */
  var CONFIG = { browsers: [] };

  var WIDGETS = '#exp-widget, #skills, .prj-widget, #conky';   /* #conky: not in the current index.html; wired only if present */

  /* Real controls: they keep their own behavior and never toggle the widget.
     Project rows need no special case: .prj-link::after stretches over the whole row, so a click anywhere
     on a row lands on the <a> (which is skipped here), while gaps and the heading expand the widget. */
  var INTERACTIVE = 'a, button, input, select, textarea, summary, label, [contenteditable="true"], [data-app], [data-open], [data-cx-link]';

  var DRAG_PX = 6;
  var root = document.documentElement;
  var mq = window.matchMedia(ANDROID_MQ);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var current = null, downX = 0, downY = 0;

  /* ------------------------------ small helpers ------------------------------ */

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function txt(n) { return n ? n.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function more(child) {
    var w = h('div', 'cx-more'), i = h('div', 'cx-more-inner');
    (Array.isArray(child) ? child : [child]).forEach(function (c) { i.appendChild(c); });
    w.appendChild(i);
    return w;
  }
  function chips(items) {
    var ul = h('ul', 'cx-chips');
    items.forEach(function (t) { ul.appendChild(h('li', null, t)); });
    return ul;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function labelRow(label, val, iconSrc) {
    var row = h('div', 'cky-row'), l = h('span', 'cky-label');
    if (iconSrc) { var i = iconSrc.cloneNode(false); i.setAttribute('aria-hidden', 'true'); l.appendChild(i); }
    l.appendChild(document.createTextNode(label));
    row.appendChild(l);
    row.appendChild(h('span', 'cky-val', val));
    return row;
  }

  /* ------------------- content, read from the page's own DOM ------------------- */

  function skillCards() {
    return Array.prototype.map.call(document.querySelectorAll('#rv-view-skills .rv-card'), function (c) {
      return {
        icon: c.querySelector('h3 i'),
        title: txt(c.querySelector('h3')),
        items: Array.prototype.map.call(c.querySelectorAll('.rv-chips li'), txt)
      };
    });
  }

  var BUILD = {
    /* Experience: each role's responsibilities, from the Resume app */
    'exp-widget': function (el) {
      var jobs = document.querySelectorAll('#rv-view-experience .rv-job');
      var blocks = el.querySelectorAll(':scope > .cky-block');
      blocks.forEach(function (b, i) {
        var job = jobs[i];
        if (!job) return;
        var parts = [];
        var place = Array.prototype.map.call(job.querySelectorAll('.rv-meta span'), txt).filter(Boolean).join(' · ');
        if (place) parts.push(h('p', 'cx-note', place));
        var ul = h('ul', 'cx-list');
        job.querySelectorAll('ul > li').forEach(function (li) { ul.appendChild(h('li', null, txt(li))); });
        parts.push(ul);
        b.appendChild(more(parts));
      });
    },

    /* Projects: per project, one detail sentence (data-details) and tech chips (data-tech) that add to the collapsed line, plus an "Open project" link.
       Optional extras, if you add them in the HTML on a project's <li>:
         data-details="one more sentence"      data-tech="HTML, CSS, Node.js"  (shown as chips) */
    'prj-widget': function (el) {
      el.querySelectorAll('.prj-list > li').forEach(function (li) {
        var link = li.querySelector('.prj-link');
        if (!link) return;
        var parts = [];
        var key = link.getAttribute('data-app');
        var card = key ? document.querySelector('.pj-card[data-app="' + key + '"]') : null;
        var short = txt(li.querySelector('.skl-desc'));
        var long = card ? txt(card.querySelector('.pj-sub')) : '';
        var extra = li.getAttribute('data-details');
        /* data-details replaces the Portfolio blurb; that blurb is only a fallback, and never shown if it just repeats the collapsed line */
        if (extra) parts.push(h('p', 'cx-note', extra));
        else if (long && long.toLowerCase() !== short.toLowerCase()) parts.push(h('p', 'cx-note', long));
        var tech = (li.getAttribute('data-tech') || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean);
        if (tech.length) parts.push(chips(tech));
        var open = h('a', 'cx-open', 'Open project');         /* same destination and window behaviour as the project name */
        open.setAttribute('href', link.getAttribute('href') || '#');
        if (key) open.setAttribute('data-app', key);
        parts.push(open);
        li.appendChild(more(parts));
      });
    },

    /* Skills: the six categories with their tools (descriptions already live in the collapsed rows) */
    skills: function (el) {
      var blocks = skillCards().map(function (c) {
        var b = h('div', 'cky-block');
        b.appendChild(labelRow(c.title, pad2(c.items.length), c.icon));
        b.appendChild(chips(c.items));
        return b;
      });
      if (blocks.length) el.appendChild(more(blocks));
    },

    /* Environment: OS / shell / stack from the neofetch panel, tools from the Skills data */
    conky: function (el) {
      var info = {};
      document.querySelectorAll('.pt-info dt').forEach(function (dt) {
        var dd = dt.nextElementSibling;
        if (dd && dd.tagName === 'DD') info[txt(dt)] = txt(dd);
      });
      var blocks = [], top = h('div', 'cky-block');
      [['OS', info.OS], ['Shell', info.Shell]].forEach(function (r) {
        if (r[1]) top.appendChild(labelRow(r[0], r[1]));
      });
      if (CONFIG.browsers.length) top.appendChild(labelRow('Browsers', CONFIG.browsers.join(', ')));
      if (top.childNodes.length) blocks.push(top);

      var stack = (info.Stack || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      if (stack.length) {
        var s = h('div', 'cky-block');
        s.appendChild(labelRow('Dev stack', pad2(stack.length)));
        s.appendChild(chips(stack));
        blocks.push(s);
      }
      skillCards().forEach(function (c) {
        if (!/wordpress|seo/i.test(c.title)) return;
        var b = h('div', 'cky-block');
        b.appendChild(labelRow(c.title, pad2(c.items.length)));
        b.appendChild(chips(c.items));
        blocks.push(b);
      });
      if (blocks.length) el.appendChild(more(blocks));
    }
  };

  function ensureBuilt(el) {
    if (el.__cxBuilt) return;
    el.__cxBuilt = true;
    var key = el.id || (el.classList.contains('prj-widget') ? 'prj-widget' : ''); /* exp-widget, skills, conky, prj-widget (class only) */
    try { if (BUILD[key]) BUILD[key](el); } catch (e) { /* never break the page for extra detail */ }
  }

  /* ------------------------------- geometry ------------------------------- */

  function taskbarSpace() {               /* same formula as linux-mint.js */
    var p = document.getElementById('top-panel');
    if (!p) return 56;
    var r = p.getBoundingClientRect();
    return r.height ? Math.max(0, Math.round(window.innerHeight - r.top)) + 8 : 56;
  }
  function maxHeightFor(el) {
    var r = el.getBoundingClientRect();
    var h = el.classList.contains('conky') ? r.bottom - 70 : window.innerHeight - r.top - taskbarSpace();
    return Math.max(180, Math.floor(h - 12));                         /* 12px breathing room above the taskbar */
  }

  /* -------------------------------- state -------------------------------- */

  function toggleOf(el) { return el.querySelector('[data-cx-toggle]'); }

  /* Projects is placed by linux-mint.js (inline top under Experience, shrunk with transform:scale), not pinned to a corner.
     Before it expands, measure where its text really is on screen and pin the full-size card to that spot. */
  function pinInPlace(el) {
    if (!el.classList.contains('prj-widget')) return;
    var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    var k = el.offsetHeight ? r.height / el.offsetHeight : 1;                      /* linux-mint.js fit scale */
    var t = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.borderTopWidth) || 0);
    var l = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.borderLeftWidth) || 0);
    el.__cxPin = { top: el.style.top, left: el.style.left };
    el.style.setProperty('top', Math.round(r.top + t * k) + 'px', 'important');
    el.style.setProperty('left', Math.round(r.left + l * k) + 'px', 'important');
  }
  function unpin(el) {
    if (!el.__cxPin) return;
    el.style.removeProperty('top');
    el.style.removeProperty('left');
    if (el.__cxPin.top) el.style.top = el.__cxPin.top;
    if (el.__cxPin.left) el.style.left = el.__cxPin.left;
    el.__cxPin = null;
  }

  function setExpanded(el, on, instant) {
    if (!el || el.classList.contains('is-expanded') === on) return;
    var anim = !instant && !reduce.matches;
    if (instant) el.classList.add('cx-instant');
    if (anim) el.classList.add('cx-animating');
    if (on) { ensureBuilt(el); el.style.setProperty('--cx-maxh', maxHeightFor(el) + 'px'); pinInPlace(el); }
    else unpin(el);
    el.classList.toggle('is-expanded', on);
    var t = toggleOf(el);
    if (t) t.setAttribute('aria-expanded', String(on));
    if (on) current = el; else if (current === el) current = null;
    window.setTimeout(function () {
      el.classList.remove('cx-animating', 'cx-instant');
      /* After a collapse, ask linux-mint.js to re-fit (scale + position) against the compact widgets.
         Without this, anything that measured the page while a widget was expanded stays shrunk. */
      if (!on && !refitting && !el.classList.contains('is-expanded')) refit();
    }, instant ? 30 : 400);
    if (!on) el.style.removeProperty('--cx-maxh');
  }

  var refitting = false;
  function refit() {
    refitting = true;
    try { window.dispatchEvent(new Event('resize')); } catch (e) { /* ignore */ }
    refitting = false;
  }

  function collapse(restoreFocus, instant) {
    var el = current;
    if (!el) return;
    var hadFocus = el.contains(document.activeElement);
    setExpanded(el, false, instant);
    if (restoreFocus && hadFocus) { var t = toggleOf(el); if (t) t.focus({ preventScroll: true }); }
  }

  function toggle(el) {
    if (current && current !== el) setExpanded(current, false);    /* clicking another widget switches focus */
    setExpanded(el, !el.classList.contains('is-expanded'));
  }

  /* ------------------------------ wiring ------------------------------ */

  function enable(el) {
    if (el.__cxOn) return;
    el.__cxOn = true;
    el.classList.add('cx');

    if (el.getAttribute('aria-hidden') === 'true') {                 /* #conky was decorative */
      el.__cxHidden = true;
      el.removeAttribute('aria-hidden');
      if (!el.getAttribute('role')) { el.setAttribute('role', 'region'); el.__cxRole = true; }
      if (!el.getAttribute('aria-label')) { el.setAttribute('aria-label', 'System environment'); el.__cxLabel = true; }
    }
    var t = el.querySelector('.cky-head');
    if (t) {
      t.setAttribute('data-cx-toggle', '');
      t.setAttribute('role', 'button');
      t.setAttribute('tabindex', '0');
      t.setAttribute('aria-expanded', String(el.classList.contains('is-expanded')));
      if (!t.__cxKey) {
        t.__cxKey = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(el); } };
        t.addEventListener('keydown', t.__cxKey);
      }
    }
  }

  function disable(el) {
    if (!el.__cxOn) return;
    el.__cxOn = false;
    el.classList.remove('cx', 'is-expanded', 'cx-animating', 'cx-instant');
    el.style.removeProperty('--cx-maxh');
    unpin(el);
    if (el.__cxHidden) {
      el.setAttribute('aria-hidden', 'true');
      if (el.__cxRole) el.removeAttribute('role');
      if (el.__cxLabel) el.removeAttribute('aria-label');
      el.__cxHidden = el.__cxRole = el.__cxLabel = false;
    }
    var t = toggleOf(el);
    if (t) ['data-cx-toggle', 'role', 'tabindex', 'aria-expanded'].forEach(function (a) { t.removeAttribute(a); });
  }

  function sync() {
    var desk = !mq.matches;
    var all = document.querySelectorAll(WIDGETS);
    if (desk) { all.forEach(enable); }
    else { current = null; all.forEach(disable); }
  }

  /* ------------------------------ global events ------------------------------ */

  document.addEventListener('pointerdown', function (e) { downX = e.clientX; downY = e.clientY; }, true);

  function inRect(n, e) {
    var r = n.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  }

  /* One handler for everything. The widgets are pointer-events:none in linux-mint.css, so clicks are matched by
     position (title row) instead of by event target. */
  document.addEventListener('click', function (e) {
    if (mq.matches) return;
    var hit = null;
    if (e.button === 0) {
      Array.prototype.some.call(document.querySelectorAll(WIDGETS), function (el) {
        if (!el.__cxOn) return false;
        var head = el.querySelector('.cky-head');
        if (head && inRect(head, e)) { hit = el; return true; }
        return false;
      });
    }
    if (hit) {
      if (e.target.closest && e.target.closest(INTERACTIVE) && !hit.querySelector('.cky-head').contains(e.target)) return;
      if (Math.abs(e.clientX - downX) > DRAG_PX || Math.abs(e.clientY - downY) > DRAG_PX) return;   /* a drag, not a click */
      toggle(hit);
      return;
    }
    /* click outside the open widget closes it */
    if (current && !current.contains(e.target) && !inRect(current, e)) collapse(false);
  });

  document.addEventListener('keydown', function (e) {                  /* Escape */
    if (e.key === 'Escape' && current) collapse(true);
  });

  /* linux-mint.js re-fits (scale + Conky position) on resize / theme change by measuring the widgets.
     Collapse first, synchronously, so it always measures the compact version. */
  window.addEventListener('resize', function () { if (!refitting) collapse(false, true); }, true);
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-theme-choice]')) collapse(false, true);
  }, true);
  document.addEventListener('desktop:restart', function () { collapse(false, true); });

  if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);

  /* Wait for the page (and linux-mint.js's boot) to finish before touching anything. */
  function init() { try { sync(); } catch (e) { /* never break the page */ } }
  if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
})();