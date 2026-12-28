/**
 * Dynamic Island (desktop only)
 * Expands and collapses the #dyn-island element in place. Markup is in index.html,
 * styles are in assets/css/top-notch.min.css.
 *
 * - Clicking the island (anywhere that is not a shortcut) or its chevron toggles it.
 *   The chevron (.di-toggle) is the visible expand button in the collapsed notch and the
 *   collapse button in the expanded one; it is a real <button>, so Enter / Space work too.
 * - Every shortcut (.di-act) does its own job and never toggles the island:
 *   Email / Phone use the site's existing copy system (.js-copy-trigger in main.js),
 *   Portfolio opens the existing Projects window (data-app, handled by app.js),
 *   the rest are plain links.
 * - Outside click, Escape, clicking into a project iframe, a desktop restart,
 *   or switching to the phone layout all collapse it.
 * Vanilla JS, no dependencies. Load after main.js and app.js.
 */
(function () {
  'use strict';

  const island = document.getElementById('dyn-island');
  if (!island) return;

  const toggle = island.querySelector('.di-toggle');
  const mini = island.querySelector('.di-mini');
  const body = island.querySelector('.di-body');
  const nameShort = island.querySelector('.di-name-short');
  const nameFull = island.querySelector('.di-name-full');

  /* Collapsed notch: the short name is replaced by a compact Fastfetch x CAVA bar visualizer (purely visual): 10 bars, mirrored around the centre.
     The bars live inside .di-name-short, so they follow the same show / hide transition as the name did, and the
     name text stays in the DOM for assistive tech (CSS hides it visually). Styles: top-notch.min.css, "collapsed visualizer". */
  if (nameShort && !nameShort.querySelector('.di-viz')) {
    const viz = document.createElement('span');
    viz.className = 'di-viz';
    viz.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 10; i++) viz.appendChild(document.createElement('i'));
    nameShort.appendChild(viz);
  }

  /* Quick Connect: the quick-message module injects its expanded Message button (.qm-notch-expanded).
     If it ever lands outside the Quick Connect row (e.g. appended to the body instead of .di-grid),
     move it in. Moving a node keeps its event listeners, so the module's behaviour is untouched. */
  const quick = island.querySelector('.di-quick');
  if (quick && window.MutationObserver) {
    const adoptMessage = function () {
      const msg = island.querySelector('.qm-notch-expanded');
      if (msg && !quick.contains(msg)) quick.insertBefore(msg, quick.firstChild);
    };
    adoptMessage();
    new MutationObserver(adoptMessage).observe(island, { childList: true, subtree: true });
  }

  /* ANDROID MODE: must stay identical to ANDROID_MQ in app.js and the query at the top of lineageos.min.css
     (and the last block of top-notch.min.css). The island never exists on that layout. */
  const ANDROID_MQ = '(max-width: 768px), (hover: none) and (pointer: coarse) and (orientation: portrait) and (max-width: 1100px), (hover: none) and (pointer: coarse) and (max-height: 500px)';
  const phoneLayout = window.matchMedia(ANDROID_MQ);

  let open = false;

  function setOpen(next) {
    next = !!next;
    open = next;
    island.setAttribute('data-state', next ? 'expanded' : 'collapsed');

    if (toggle) {
      toggle.setAttribute('aria-expanded', String(next));
      const label = next ? 'Collapse contact island' : 'Expand contact island';
      toggle.setAttribute('aria-label', label);
      toggle.setAttribute('title', label);
    }

    /* only the visible name is exposed to assistive tech */
    if (nameShort) nameShort.setAttribute('aria-hidden', String(next));
    if (nameFull) nameFull.setAttribute('aria-hidden', String(!next));

    /* the hidden shortcut set is not focusable or clickable (CSS visibility covers browsers without inert) */
    if (mini) mini.inert = next;
    if (body) body.inert = !next;
  }

  /* Click on the island: shortcuts handle themselves, everything else toggles.
     The quick Message buttons (.qm-notch-mini collapsed, .qm-notch-expanded open) belong to the
     quick-message module and carry no .di-act, so they are listed here too; without this the click
     bubbled up and also expanded / collapsed the notch. */
  const SHORTCUT = '.di-act, .di-mini-btn, .di-chip, .qm-notch-mini, .qm-notch-expanded, .di-photo, .di-eq';
  island.addEventListener('click', function (e) {
    if (e.target.closest(SHORTCUT)) return;
    setOpen(!open);
  });

  /* Outside click collapses */
  document.addEventListener('pointerdown', function (e) {
    if (open && !island.contains(e.target) && !e.target.closest('#hyper')) setOpen(false);
    /* the bottom (chat) notch collapses too; its own window, menu and launcher are excluded */
    if (window.jptClose && document.querySelector('.jpt.open:not(.jpt-closing)') && !e.target.closest('.jpt-win, .jpt-menu, #taskbar-ask')) window.jptClose();
  }, true);

  /* Escape collapses; if focus was inside, hand it back to the chevron */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !open) return;
    const hadFocus = island.contains(document.activeElement);
    setOpen(false);
    if (hadFocus && toggle) toggle.focus();
  });

  /* Clicks inside a project iframe never reach this document, but they move focus to the iframe */
  window.addEventListener('blur', function () {
    setTimeout(function () {
      if (open && document.activeElement && document.activeElement.tagName === 'IFRAME') setOpen(false);
    }, 0);
  });

  /* Restart: collapse before the desktop reboots */
  document.addEventListener('desktop:restart', function () { setOpen(false); });

  /* Switching to the phone layout: collapse, the CSS hides the island */
  const onLayoutChange = function () { if (phoneLayout.matches) setOpen(false); };
  if (phoneLayout.addEventListener) phoneLayout.addEventListener('change', onLayoutChange);
  else if (phoneLayout.addListener) phoneLayout.addListener(onLayoutChange);

  setOpen(false);
})();
/* Hover expands the Notch (mouse only) and leaving collapses it. Hyper Expand still opens only from its button. */
;(function () {
  var i = document.getElementById('dyn-island');
  if (!i) return;
  var t = 0, byHover = false, SHORTCUT = '.di-act, .di-mini-btn, .di-chip, .qm-notch-mini, .qm-notch-expanded, .di-photo, .di-eq';
  function isOpen() { return i.getAttribute('data-state') === 'expanded'; }
  i.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(t);
    /* resting on a collapsed shortcut must not expand, or the shortcut would move before it is clicked */
    if (isOpen() || e.target.closest(SHORTCUT) || document.querySelector('#hyper.is-open, body.hx-closing')) return;
    t = setTimeout(function () { if (!isOpen()) { i.click(); byHover = true; } }, 140);
  });
  i.addEventListener('pointerleave', function () {
    clearTimeout(t);
    if (byHover) t = setTimeout(function () {
      if (isOpen() && !i.querySelector(':focus-visible')) i.click();
      byHover = false;
    }, 250);
  });
  /* a real click while hover-opened keeps the Notch open instead of closing it */
  i.addEventListener('click', function (e) {
    if (!e.isTrusted || !byHover) return;
    byHover = false;
    if (!e.target.closest(SHORTCUT)) e.stopImmediatePropagation();
  }, true);
})();
