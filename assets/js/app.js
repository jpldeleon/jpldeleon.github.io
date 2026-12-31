/**
 * Window Manager
 * One reusable system for every app window (Resume, Portfolio, each project).
 * Vanilla JS, no dependencies. Load AFTER main.js (needs the existing taskbar/theme).
 */
(function () {
  'use strict';

  /* =====================================================================
   * 1. CONFIG: the only part you normally need to edit
   * ===================================================================== */

  /* Apps (Resume, Portfolio). Hobbies & Interests is no longer a window:
     it is a tab of the clock applet (#clock-popover, assets/js/min/wall.min.js).
     `adopt` = an existing <section> on the page that is moved
     into the window (so your current Resume/Portfolio markup is reused as-is).
     `url` = optional iframe fallback if that section isn't on the page. */
  const APPS = {
    resume: {
      title: 'Resume', icon: 'fa-solid fa-timeline',
      adopt: '#resume'
    },
    portfolio: {
      title: 'Projects', icon: 'fa-solid fa-flask',
      adopt: '#portfolio'
    }
  };

  /* Portfolio projects. Each opens in its own window (iframe of the project page).
     `url` is the project page. Links on the site pointing to this url are
     intercepted automatically, so existing sidebar/portfolio links just work. */
  const PROJECTS = [
    { id: 'auditkit', title: 'AuditKit', barTitle: 'AuditKit: Technical SEO Audit Tool', sub: 'API Capstone Project',
      icon: 'fa-solid fa-magnifying-glass-chart', url: 'auditkit/index.html' },
    { id: 'nothingtechblob', title: 'NothingTechBlob', barTitle: 'NothingTechBlob: Technical & On-Page SEO + WordPress', sub: 'Case Study',
      icon: 'fa-solid fa-mobile-screen', url: 'nothingtechblob/' },
    { id: 'badlands-ink', title: 'Badlands Ink', barTitle: 'Badlands Ink: Local & E-Commerce SEO + WordPress', sub: 'Case Study',
      icon: 'fa-solid fa-pen-nib', url: 'badlands-ink/' },
    { id: 'johnoffthewall', title: 'John Off the Wall', barTitle: 'John Off the Wall: Personal Website', sub: 'API Capstone Project',
      icon: 'fa-solid fa-fire-flame-curved', url: 'johnoffthewall/' },
    { id: 'pixellog', title: 'PixelLog', barTitle: 'PixelLog: Full-Stack Node.js, Express & PostgreSQL', sub: 'API Capstone Project',
      icon: 'fa-brands fa-mintbit', url: 'pixellog/' },
    { id: 'jamporudex', title: 'JamporuDEX', barTitle: 'JamporuDEX: Full-Stack Node.js & Express', sub: 'API Capstone Project',
      icon: 'fa-brands fa-leanpub', url: 'jamporudex/' },
    { id: 'route196', title: 'Route 196', barTitle: 'Route 196: Full-Stack Node.js & Express', sub: 'API Capstone Project',
      icon: 'fa-solid fa-shield', url: 'route196/' },
    { id: 'superbdan', title: 'SuperbDan Audit', barTitle: 'SuperbDan: Technical SEO Audit', sub: 'Case Study',
      icon: 'fa-solid fa-clipboard-check', url: 'superbdan/' }
  ];

  /* Certificates: each opens in the SAME window system as the projects
     (drag, resize, minimize, close, taskbar button). `image` is the full certificate. */
  const CERTS = [
    { id: 'fullstack', title: 'Full Stack Certificate',
      sub: 'The Complete Full-Stack Web Development Bootcamp',
      image: 'assets/img/certifications/cert-fullstack-bootcamp_F.webp' },
    { id: 'techseo', title: 'Technical SEO Certificate',
      sub: 'Technical SEO and SEO Sprint',
      image: 'assets/img/certifications/cert_techseosprint_F.webp' }
  ];

  /* Injected into every project iframe so the project pages need NO edits:
     hides the page's own dock / theme dots / breadcrumbs / footer. */
  const EMBED_CSS = `
    .linux-dock:not(.side-nav),.theme-dots,.app-menu,.terminal-overlay,.scroll-top,
    .breadcrumbs,.page-title,#footer,footer,#preloader{display:none!important}
    main,#footer{padding-bottom:0!important}
    html{scroll-behavior:auto}
    *{scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--accent-highlight,var(--accent-color,#888)) 40%,transparent) transparent}
    *:hover{scrollbar-color:color-mix(in srgb,var(--accent-highlight,var(--accent-color,#888)) 65%,transparent) transparent}
    /* translucent: the window glass shows through the project page */
    html,body,main,section,.section,.light-background,.dark-background{background:transparent!important}
    /* no divider lines */
    hr{display:none!important}
    section,.section,header,footer,.section-title,.page-title .container{border-top:0!important;border-bottom:0!important}
    /* generic fallback for pages that use plain .card / *-card markup: filled surface, no outline */
    [class~="card"],[class*="-card "],[class$="-card"]{border:0!important;border-radius:12px!important;box-shadow:none!important;background:var(--surface-color,#222)!important}
    /* project-page layout (inspector.css): no card outlines, no divider lines. Buttons and filter chips keep their own borders. */
    html.wm-embedded .pi-feature,html.wm-embedded .pi-chapters li,html.wm-embedded .pi-tools li,html.wm-embedded a.pi-thumb,html.wm-embedded .pi-props{border:0!important}
    html.wm-embedded .pi-props dd,html.wm-embedded .pi-props dt{border-bottom:0!important}
    html.wm-embedded .pi-side,html.wm-embedded .pi-tree{border-right:0!important}
    html.wm-embedded .pi-head{border-bottom:0!important}
    html.wm-embedded .pi-actions{border-top:0!important}`;

  /* =====================================================================
   * 2. HELPERS
   * ===================================================================== */
  /* Motion: Material 3 / LineageOS curves. EASE = emphasized, POP = emphasized decelerate (enter), EXIT = emphasized accelerate (leave) */
  const EASE = 'cubic-bezier(.2, 0, 0, 1)';
  const POP = 'cubic-bezier(.05, .7, .1, 1)';
  const EXIT = 'cubic-bezier(.3, 0, .8, .15)';
  /* ANDROID MODE: must stay identical to the query at the top of lineageos.min.css.
     Phones, phones in landscape and touch-only tablets in portrait. Everything else (laptops, touch laptops, tablets in landscape) is desktop. */
  const ANDROID_MQ = '(max-width: 768px), (hover: none) and (pointer: coarse) and (orientation: portrait) and (max-width: 1100px), (hover: none) and (pointer: coarse) and (max-height: 500px)';
  const isMobile = () => window.matchMedia(ANDROID_MQ).matches;
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  const MIN_W = 380, MIN_H = 260;      // smallest a desktop window can be resized to
  /* Resume, Projects and every individual project share one default size. Each kind opens in its own spot:
     the two numbers are the share of the free horizontal / vertical space left of / above the window. */
  const STD_SIZE = [960, 680];
  const SPOTS = { resume: [.08, .3], portfolio: [.92, .55], project: [.5, .9] };
  const HANDLES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

  function el(tag, attrs, html) {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    if (html != null) n.innerHTML = html;
    return n;
  }

  const SVG = {
    close: '<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 2l6 6M8 2l-6 6"/></svg>',
    min: '<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 5h6"/></svg>',
    expand: '<svg class="ico-expand" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M2 2h6v6H2z"/></svg>',
    restore: '<svg class="ico-restore" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3.5 3.5h4.5v4.5H3.5zM2 6.5V2h4.5"/></svg>'
  };

  function normPath(url) {
    try {
      const u = new URL(url, location.href);
      if (u.origin !== location.origin) return null;
      return u.pathname.replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
    } catch (e) { return null; }
  }

  /* =====================================================================
   * 3. STATE + DOM SCAFFOLDING
   * ===================================================================== */
  const layer = el('div', { id: 'wm-layer' });
  const store = el('div', { id: 'wm-store', 'aria-hidden': 'true' });
  const wins = new Map();      // id -> window record
  const defs = new Map();      // id -> app definition
  const taskbarBtns = new Map();  // id -> taskbar <button>
  const frames = new Set();    // live iframes (for theme sync)
  let zTop = 1, focused = null, cascade = 0;
  let panel, taskbarApps;

  Object.entries(APPS).forEach(([id, d]) => defs.set(id, Object.assign({ id }, d)));
  CERTS.forEach(c => defs.set('cert:' + c.id, Object.assign({}, c, {
    id: 'cert:' + c.id, icon: 'fa-solid fa-file-pdf',
    size: [940, 680]
  })));
  PROJECTS.forEach(p => defs.set('project:' + p.id, Object.assign({}, p, {
    id: 'project:' + p.id
  })));

  /* ---------- Taskbar (the bottom panel) ----------
     One button per open window, inside #taskbar-apps. The active window's button is highlighted,
     minimized windows are dimmed. Nothing is pinned: the Menu button launches apps. */
  const TOP_INSET = 0;   // nothing sits along the top edge any more, windows may use the full height

  function makeTaskbarBtn(def) {
    const b = el('button', {
      type: 'button', class: 'taskbar-item',
      'data-app': def.id, 'aria-label': def.title, title: def.title
    });
    b.innerHTML = '<i aria-hidden="true" class="' + def.icon + '"></i><span class="taskbar-label"></span>';
    b.querySelector('.taskbar-label').textContent = def.title;
    return b;
  }

  function buildTaskbar() {
    panel = document.getElementById('top-panel');
    if (!panel) return;
    taskbarApps = document.getElementById('taskbar-apps');
    if (!taskbarApps) {
      taskbarApps = el('div', { class: 'taskbar-apps', id: 'taskbar-apps', role: 'toolbar', 'aria-label': 'Open applications' });
      (panel.querySelector('.panel-center') || panel).appendChild(taskbarApps);
    }
  }

  /* Tell the CSS how much space the taskbar takes at the bottom */
  function syncTaskbarVar() {
    document.documentElement.style.setProperty('--taskbar-space', taskbarSpace() + 'px');
  }

  /* Scroll the taskbar strip so the given app's button is fully visible */
  function revealTaskbarBtn(btn) {
    if (!btn || !taskbarApps || btn.parentNode !== taskbarApps) return;
    if (taskbarApps.scrollWidth <= taskbarApps.clientWidth) return;
    const l = btn.offsetLeft, r = l + btn.offsetWidth;
    if (l < taskbarApps.scrollLeft) taskbarApps.scrollTo({ left: l - 4, behavior: 'smooth' });
    else if (r > taskbarApps.scrollLeft + taskbarApps.clientWidth) taskbarApps.scrollTo({ left: r - taskbarApps.clientWidth + 4, behavior: 'smooth' });
  }

  function refreshTaskbar() {
    taskbarBtns.forEach((btn, id) => {
      const w = wins.get(id);
      const active = !!w && w === focused && w.state !== 'min';
      btn.classList.toggle('is-active', active);
      btn.classList.toggle('is-minimized', !!w && w.state === 'min');
      btn.setAttribute('aria-pressed', String(active));
    });
    syncTaskbarVar();
    if (focused && focused.taskbarBtn) revealTaskbarBtn(focused.taskbarBtn);
    document.dispatchEvent(new Event('wm:change'));
    const anyVisible = Array.from(wins.values()).some(w => w.state !== 'min');
    document.body.classList.toggle('wm-has-window', anyVisible);
  }

  /* Vertical space to keep clear along the bottom edge for the taskbar */
  function taskbarSpace() {
    if (isMobile()) return 122;   // phones: keep the floating icon dock + search bar (lineageos.js) clear
    if (!panel) return 56;
    const r = panel.getBoundingClientRect();
    if (!r.height) return 56;
    return Math.max(0, Math.round(window.innerHeight - r.top)) + 8;
  }

  /* Height of the top edge (Waybar pills and the collapsed Notch), which a maximized window leaves uncovered */
  let topSpaceSeen = 0;
  function topSpace() {
    const bar = document.getElementById('waybar'), notch = document.getElementById('dyn-island');
    const bottom = el => el ? el.getBoundingClientRect().bottom : 0;
    const h = Math.max(bottom(bar), notch && notch.dataset.state !== 'expanded' ? bottom(notch) : 0);
    if (h) topSpaceSeen = Math.ceil(h);
    return topSpaceSeen;
  }

  /* The desktop inside the frame: below the top bar, above the taskbar, between the side borders.
     Desktop windows are dragged, resized and maximized within it. */
  const FRAME = 5;
  function desktopArea() {
    return { left: FRAME, top: topSpace(), right: window.innerWidth - FRAME, bottom: window.innerHeight - taskbarSpace() };
  }
  window.desktopArea = desktopArea;   // quick-message.js keeps its window inside the same box

  /* =====================================================================
   * 4. GEOMETRY
   * ===================================================================== */
  function targetRect(w) {
    const vw = window.innerWidth, vh = window.innerHeight, ds = taskbarSpace(), ts = TOP_INSET;
    /* phones: a floating window with a visible margin, never edge-to-edge */
    if (isMobile()) return mobileRect(w, vw, vh, ds, ts);
    if (w.state === 'max') { const a = desktopArea(); return { x: a.left, y: a.top, w: a.right - a.left, h: a.bottom - a.top }; }
    return w.rect;
  }

  /* Phones. Every window sits in the same slot above the taskbar:
     - screenshot windows shrink-wrap the image (title bar + small padding + image)
     - project windows (iframe pages) are ~62% of the screen, centred in the slot
     - everything else (Resume, Portfolio, ...) keeps the full-height slot */
  const MOBILE_PROJECT_H = 0.95;   // project pages get (almost) the whole slot above the taskbar
  function mobileRect(w, vw, vh, ds, ts) {
    const L = 8, top = 44;   // phones: start below the status bar
    const availW = vw - L * 2, availH = Math.max(240, vh - ds - top - 4);

    if (w.def.lite) {
      const nat = w.def.natural, cert = w.body && w.body.querySelector('.wm-cert');
      const bar = w.el.querySelector('.wm-titlebar');
      if (nat && cert && bar) {
        const cs = getComputedStyle(cert);
        const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
        const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
        const extraW = (w.el.offsetWidth - w.el.clientWidth) + padX;                    // borders + padding
        const extraH = (w.el.offsetHeight - w.el.clientHeight) + bar.offsetHeight + padY; // + title bar
        const k = Math.min(1, (availW - extraW) / nat.w, (availH - extraH) / nat.h);
        const W = Math.round(nat.w * k + extraW), H = Math.round(nat.h * k + extraH);
        return { x: Math.round(L + (availW - W) / 2), y: Math.round(top + (availH - H) / 2), w: W, h: H };
      }
    }

    if (w.frame) {
      const h = Math.round(Math.min(availH, Math.max(300, vh * MOBILE_PROJECT_H)));
      return { x: L, y: Math.round(top + (availH - h) / 2), w: availW, h };
    }

    const h = availH;   // phones: use the whole slot between the status bar and the dock
return { x: L, y: Math.round(top + (availH - h) / 2), w: availW, h };
  }

  function applyRect(w) {
    const r = targetRect(w);
    const s = w.el.style;
    const own = w.natural && !w.tile && w.state !== 'max';     // untiled Quick Message keeps its stylesheet size
    if (w.natural) {
      s.position = 'fixed'; s.margin = '0';
      s.maxWidth = own ? '' : 'none'; s.maxHeight = own ? '' : 'none'; s.minHeight = own ? '' : '0';
    }
    w.el.classList.toggle('wm-tiled', !own && !!w.natural);
    s.left = r.x + 'px'; s.top = r.y + 'px';
    s.width = own ? '' : r.w + 'px'; s.height = own ? '' : r.h + 'px';
  }

  /* Space taken by the notification panel on the right (0 when it is hidden or on small screens) */
  function sidebarW() { return 0; }   // the hero panel is on the left and windows float above it

  /* Space taken by the desktop icons on the left (desktop only) */
  function iconsW() { return 0; }     // desktop icons were removed

  /* Wallpaper first: hero, right column and the Portfolio window are hidden (html.desk-pre) until the
     wallpaper has been on screen for a moment; then they fade in one after another. */
  const WALLPAPER_MS = 1400, PORTFOLIO_AFTER_MS = 900;
  function revealDesktop(instant) {
    if (instant) {                                          // first load: no wallpaper pause, no staggered fade (speed / LCP)
      document.documentElement.classList.remove('desk-pre', 'desk-restart', 'desk-reveal');
      return Promise.resolve();
    }
    return new Promise(res => setTimeout(() => {
      const de = document.documentElement;
      de.classList.remove('desk-pre', 'desk-restart');
      de.classList.add('desk-reveal');                       // CSS animations (staggered)
      /* replay the Experience bars' own grow animation so it plays now, as the column appears */
      document.querySelectorAll('.desk-right .cky-bar > i').forEach(i => { i.style.animation = 'none'; void i.offsetWidth; i.style.animation = ''; });
      setTimeout(() => de.classList.remove('desk-reveal'), 2400);
      res();
    }, WALLPAPER_MS));
  }

  /* Restart: close every window, reset the About card, then reveal the desktop again */
  let restarting = false;
  /* Boot screen shown on Restart: LineageOS-style on phones, KDE Plasma logo on desktop.
     Colours come from the theme variables (see "Boot sequence" in hyprland.min.css). */
  const BOOT_LINEAGE = '<svg class="boot-logo" viewBox="0 0 24 24" aria-hidden="true">' +
    '<defs><linearGradient id="boot-glow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="24" y2="0" gradientTransform="translate(-24 0)"><stop offset="0" class="bg-a"/><stop offset=".4" class="bg-a"/><stop offset=".5" class="bg-b"/><stop offset=".6" class="bg-a"/><stop offset="1" class="bg-a"/><animateTransform attributeName="gradientTransform" type="translate" from="-24 0" to="24 0" dur="2.2s" repeatCount="indefinite"/></linearGradient></defs>' +
    '<path d="M21.64526 12.05735a2.40391 2.40391 0 0 0-1.80293.7993l-.13823-.0541a17.80096 17.80096 0 0 0-2.86666-.8594 4.80782 4.80782 0 0 0-9.61565 0h-.13221a17.74687 17.74687 0 0 0-2.7645.83537l-.13822.05409a2.40391 2.40391 0 1 0 .5589 1.06974 16.599 16.599 0 0 1 2.5782-.77526 4.80782 4.80782 0 0 0 9.35722 0 16.55693 16.55693 0 0 1 2.5782.76925 2.40391 2.40391 0 1 0 2.38588-1.839zM2.41397 15.6632a1.20196 1.20196 0 1 1 1.20196-1.20195 1.20196 1.20196 0 0 1-1.20196 1.20195zm9.61565 0a3.60587 3.60587 0 1 1 3.60586-3.60586 3.60587 3.60587 0 0 1-3.60586 3.60586zm9.61564 0a1.20196 1.20196 0 1 1 1.20196-1.20195 1.20196 1.20196 0 0 1-1.20196 1.20195zm-7.81271-3.60586a1.80293 1.80293 0 1 1-1.80293-1.80294 1.80293 1.80293 0 0 1 1.80293 1.80294z"/>' +
    '</svg>';
  const BOOT_PLASMA = '<svg class="boot-logo" viewBox="0 0 24 24" aria-hidden="true">' +
    '<defs><linearGradient id="boot-glow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="24" y2="0" gradientTransform="translate(-24 0)"><stop offset="0" class="bg-a"/><stop offset=".4" class="bg-a"/><stop offset=".5" class="bg-b"/><stop offset=".6" class="bg-a"/><stop offset="1" class="bg-a"/><animateTransform attributeName="gradientTransform" type="translate" from="-24 0" to="24 0" dur="2.2s" repeatCount="indefinite"/></linearGradient></defs>' +
    '<path d="M6 0c-.831 0-1.5.669-1.5 1.5S5.169 3 6 3s1.5-.669 1.5-1.5S6.831 0 6 0m10.5 0-3 3L18 7.5 13.5 12l3 3 4.5-4.5 3-3zM2.25 9A2.245 2.245 0 0 0 0 11.25a2.245 2.245 0 0 0 2.25 2.25 2.245 2.245 0 0 0 2.25-2.25A2.245 2.245 0 0 0 2.25 9M9 18c-1.662 0-3 1.338-3 3s1.338 3 3 3 3-1.338 3-3-1.338-3-3-3"/>' +
    '</svg><div class="boot-bar"><i></i></div>';

  function bootSequence(label, fast) {
    const mobile = isMobile(), still = reduceMotion();
    const ms = still ? 1200 : fast ? 2200 : (mobile ? 3600 : 3400);   // fast = first load: a shorter boot
    const box = document.createElement('div');
    box.id = 'boot-screen';
    box.className = 'boot-screen ' + (mobile ? 'boot-lineage' : 'boot-plasma');
    box.setAttribute('role', 'status');
    box.setAttribute('aria-label', label || 'Restarting');
    box.style.setProperty('--boot-ms', ms + 'ms');
    box.innerHTML = mobile ? BOOT_LINEAGE : BOOT_PLASMA;
    if (still) box.querySelectorAll('animateTransform').forEach(a => a.remove());   // no sweep for reduced motion
    document.body.appendChild(box);
    void box.offsetWidth;
    box.classList.add('is-on');
    const wait = t => new Promise(r => setTimeout(r, t));
    return {
      covered: wait(still ? 0 : 350),                          // fully faded in
      done: async (hold) => {
        await Promise.all([wait(ms), hold ? Promise.race([hold, wait(ms + 800)]) : hold]);   // never wait on slow images for more than 0.8s past the boot time                    // at least the boot time, and not before the page has loaded
        box.classList.remove('is-on');
        await wait(still ? 0 : 450);
        box.remove();
      }
    };
  }

  /* Session state that Restart returns to default. Sound and motion-consent choices are kept. */
  const SESSION_LOCAL = ['site-theme', 'wallpaper', 'site-contrast', 'jp-contrast', 'wm-zones', 'reader-mode', 'fx-off'];
  const SESSION_TEMP = ['notif-center-v1', 'notif-stack-v1'];
  async function restartDesktop() {
    if (restarting) return;
    restarting = true;
    const boot = bootSequence();
    await boot.covered;
    await new Promise(r => setTimeout(r, reduceMotion() ? 600 : 2200));
    try { SESSION_LOCAL.forEach(k => localStorage.removeItem(k)); } catch (e) { /* storage blocked */ }
    try { SESSION_TEMP.forEach(k => sessionStorage.removeItem(k)); } catch (e) { /* storage blocked */ }
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    history.replaceState(null, '', location.pathname);   // a #resume style deep link must not reopen its window
    try { sessionStorage.setItem('skip-logo', '1'); } catch (e) { /* storage blocked */ }   // Restart already showed the logo
    location.reload();                                   // fresh document: no leftover windows, timers or listeners
  }

  function initialRect(def) {
    if (!def.size) return standardRect(def);
    const vw = window.innerWidth, vh = window.innerHeight, ds = taskbarSpace(), ts = isMobile() ? TOP_INSET : topSpace();
    const left = iconsW(), right = sidebarW();   // centre in the free area between icons and panel
    const w = Math.min(def.size[0], vw - left - right - 24);
    const h = Math.min(def.size[1], vh - ds - ts - 20);
    const still = def.lite;
    const off = still ? 0 : (cascade++ % 6) * 28;
    const sh = still ? 0 : 56;                    // lite + centred windows sit dead centre
    return {
      w, h,
      x: clamp(left + (vw - left - right - w) / 2 + off - sh, 8, vw - w - 8),
      y: clamp(ts + (vh - ds - ts - h) / 2 + off - sh, ts + 8, vh - ds - h)
    };
  }

  function standardRect(def) {
    const a = desktopArea(), aw = a.right - a.left, ah = a.bottom - a.top;
    const k = Math.min(1, (aw - 48) / STD_SIZE[0], (ah - 48) / STD_SIZE[1]);     // one scale: the aspect ratio never changes
    const w = Math.round(STD_SIZE[0] * k), h = Math.round(STD_SIZE[1] * k);
    const kind = def.id.split(':')[0], spot = SPOTS[kind] || SPOTS.project;
    const off = kind === 'project' ? (cascade++ % 5) * 22 : 0;
    return {
      w, h,
      x: Math.round(clamp(a.left + (aw - w) * spot[0] + off, a.left, a.right - w)),
      y: Math.round(clamp(a.top + (ah - h) * spot[1] - off, a.top, a.bottom - h))
    };
  }

  /* While dragging: the whole window stays inside the desktop frame */
  function keepInView(w) {
    if (isMobile() || w.state === 'max') return;
    const a = desktopArea(), r = w.rect;
    r.x = clamp(r.x, a.left, a.right - r.w);
    r.y = clamp(r.y, a.top, a.bottom - r.h);
  }

  /* When the browser is resized: shrink a window that no longer fits and pull
     it fully back inside the frame so content is never cut off. */
  function fitToViewport(w) {
    if (isMobile() || w.state === 'max') return;
    if (w.tile) { w.rect = tiledRect(w); return; }
    if (w.natural) { measureNatural(w); keepInView(w); return; }
    const a = desktopArea(), aw = a.right - a.left, ah = a.bottom - a.top, r = w.rect;
    r.w = clamp(r.w, Math.min(MIN_W, aw), aw);
    r.h = clamp(r.h, Math.min(MIN_H, ah), ah);
    keepInView(w);
  }

  /* =====================================================================
   * 5. ANIMATION  (Web Animations API, like main.js)
   * ===================================================================== */
  function taskbarDelta(w) {
    const btn = w.taskbarBtn;
    const d = btn.getBoundingClientRect();
    const r = w.el.getBoundingClientRect();
    return {
      dx: d.left + d.width / 2 - (r.left + r.width / 2),
      dy: d.top + d.height / 2 - (r.top + r.height / 2)
    };
  }

  /* Grow out of the taskbar button (open / restore) */
  function flyIn(w) {
    if (reduceMotion()) return Promise.resolve();
    const { dx, dy } = taskbarDelta(w);
    const a = w.el.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(.08)`, opacity: 0 },
      { transform: 'translate(0, 0) scale(1)', opacity: 1 }
    ], { duration: 400, easing: POP });
    return a.finished.catch(() => {});
  }

  /* Shrink into the taskbar button (minimize). Returns the animation so the caller
     can commit the hidden state first, then cancel it (no flash). */
  function flyOut(w) {
    if (reduceMotion()) return Promise.resolve(null);
    const { dx, dy } = taskbarDelta(w);
    const a = w.el.animate([
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(.08)`, opacity: 0 }
    ], { duration: 300, easing: EXIT, fill: 'forwards' });
    return a.finished.then(() => a).catch(() => a);
  }

  function fadeOut(w) {
    if (reduceMotion()) return Promise.resolve(null);
    const a = w.el.animate([
      { opacity: 1, transform: 'scale(1)' },
      { opacity: 0, transform: 'scale(.92)' }
    ], { duration: 180, easing: EXIT, fill: 'forwards' });
    return a.finished.then(() => a).catch(() => a);
  }

  /* =====================================================================
   * 6. WINDOW LIFECYCLE
   * ===================================================================== */
  function createWindow(def) {
    const root = el('section', {
      class: 'wm-window', role: 'dialog', tabindex: '-1',
      'aria-label': def.title, 'data-wm-app': def.id
    });
    root.innerHTML =
      '<header class="wm-titlebar">' +
        '<span class="wm-title"><i class="' + def.icon + '"></i><span></span></span>' +
        '<div class="wm-controls" role="group" aria-label="Window controls">' +
          (def.lite ? '' :
            '<button type="button" class="wm-btn wm-min" aria-label="Minimize" title="Minimize">' + SVG.min + '</button>' +
            '<button type="button" class="wm-btn wm-max" aria-label="Maximize" title="Maximize">' + SVG.expand + SVG.restore + '</button>') +
          '<button type="button" class="wm-btn wm-close" aria-label="Close" title="Close">' + SVG.close + '</button>' +
        '</div>' +
      '</header>' +
      '<div class="wm-body"></div>' +
      (def.lite ? '' : HANDLES.map(d => '<span class="wm-resize" data-dir="' + d + '" aria-hidden="true"></span>').join(''));
    root.querySelector('.wm-title span').textContent = def.barTitle || def.title;   // project windows: "Name: short description"
    if (def.lite) root.classList.add('is-lite');   // close-only window: fixed position and size

    const w = {
      id: def.id, def, el: root, body: root.querySelector('.wm-body'),
      state: 'normal', rect: initialRect(def), busy: false, taskbarBtn: null, adopted: null
    };

    /* Controls */
    root.querySelector('.wm-close').addEventListener('click', () => closeWindow(w));
    const bar = root.querySelector('.wm-titlebar');

    /* Focus on any press (capture: works before inner handlers) */
    root.addEventListener('pointerdown', () => focusWindow(w), true);
    if (!def.lite) {                       // lite windows: no minimize, maximize, drag or resize
      root.querySelector('.wm-min').addEventListener('click', () => minimize(w));
      root.querySelector('.wm-max').addEventListener('click', () => toggleMaximize(w));
      bar.addEventListener('dblclick', e => { if (!e.target.closest('.wm-btn')) toggleMaximize(w); });
      enableDrag(w, bar);
      enableResize(w);
    }

    fillBody(w);
    return w;
  }

  /* --- Content sources: adopt an existing section, iframe, or fallback --- */
  function fillBody(w) {
    const d = w.def;
    if (d.adopt) {
      const node = document.querySelector(d.adopt);
      if (node) {
        prepareAdopted(node);
        w.adopted = node;
        w.body.appendChild(node);
        return;
      }
    }
    if (d.image) { renderCert(w); return; }
    if (d.url) { mountFrame(w, d.url); return; }
    if (d.id === 'portfolio') { renderProjectList(w); return; }
    w.body.innerHTML = '<div class="wm-loading">Nothing to show for “' + d.title + '” yet.</div>';
  }

  /* Sections were designed for page scrolling: AOS would leave them invisible
     inside a window, and progress bars wait for a scroll trigger. */
  function prepareAdopted(node) {
    if (node.dataset.wmPrepared) return;
    node.dataset.wmPrepared = '1';
    node.querySelectorAll('[data-aos]').forEach(n => {
      n.removeAttribute('data-aos');
      n.removeAttribute('data-aos-delay');
      n.classList.remove('aos-init', 'aos-animate');
    });
    node.querySelectorAll('.progress .progress-bar[aria-valuenow]').forEach(bar => {
      bar.style.width = bar.getAttribute('aria-valuenow') + '%';
    });
  }

  /* Layout libraries measured the section while it was hidden: nudge them. */
  function refreshLayout(w) {
    const run = () => {
      if (window.Isotope) {
        w.el.querySelectorAll('.isotope-container').forEach(c => {
          const inst = Isotope.data(c);
          if (inst) inst.layout();
        });
      }
      w.el.querySelectorAll('.swiper').forEach(s => s.swiper && s.swiper.update());
      window.dispatchEvent(new Event('resize'));
    };
    run();
    setTimeout(run, 450);
  }

  /* Re-flow Isotope/Swiper when a window's width changes (resize, maximize,
     restore). Instant, so it follows the pointer while a handle is dragged. */
  function relayout(w) {
    if (window.Isotope) {
      w.el.querySelectorAll('.isotope-container').forEach(c => {
        const inst = Isotope.data(c);
        if (!inst) return;
        inst.options.layoutInstant = true;
        try { inst.layout(); } finally { inst.options.layoutInstant = undefined; }
      });
    }
    w.el.querySelectorAll('.swiper').forEach(s => s.swiper && s.swiper.update());
  }

  function watchLayout(w) {
    if (!w.def.adopt || !('ResizeObserver' in window)) return;
    let raf = 0, lastW = 0;
    w.ro = new ResizeObserver(entries => {
      const cw = entries[0].contentRect.width;
      if (!cw || Math.abs(cw - lastW) < 1) return;   // hidden, or only the height changed
      lastW = cw;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => relayout(w));
    });
    w.ro.observe(w.body);
  }

  /* Certificate window: the whole certificate, fitted to the window */
  function renderCert(w) {
    w.body.classList.add('is-cert');
    const wrap = el('div', { class: 'wm-cert' });
    const img = el('img', { class: 'wm-cert-img', alt: w.def.sub || w.def.title, src: w.def.image, draggable: 'false' });
    wrap.appendChild(img);
    w.body.appendChild(wrap);
  }

  function renderProjectList(w) {
    const wrap = el('div', { class: 'wm-projects' });
    PROJECTS.forEach(p => {
      const card = el('button', { type: 'button', class: 'wm-project-card', 'data-app': 'project:' + p.id });
      card.innerHTML = '<i class="' + p.icon + '"></i><h4></h4><p></p>';
      card.querySelector('h4').textContent = p.title;
      card.querySelector('p').textContent = p.sub || '';
      wrap.appendChild(card);
    });
    w.body.appendChild(wrap);
  }

  /* --- Project pages -------------------------------------------------- */
  function withEmbed(url) {
    return url + (url.indexOf('?') > -1 ? '&' : '?') + 'embed=1';
  }

  function currentTheme() { return document.documentElement.getAttribute('data-theme'); }

  function syncTheme(doc) {
    const t = currentTheme();
    if (t) doc.documentElement.setAttribute('data-theme', t);
    else doc.documentElement.removeAttribute('data-theme');
  }

  function mountFrame(w, url) {
    w.body.classList.add('is-frame');
    /* LineageOS-style wavy progress bar: the filled part is a moving wave, the rest a flat track.
       The frame reports no real progress, so it eases toward 90% and snaps to 100% when the page is ready. */
    const loader = el('div', { class: 'wm-loading', role: 'progressbar', 'aria-label': 'Loading ' + w.def.title });
    /* inline SVG (no CSS masks, so it renders the same in every browser): 16 sine periods, scrolled by CSS */
    let wd = 'M0 6Q5.5 -1 11 6';
    for (let k = 1; k < 32; k++) wd += 'T' + (11 * (k + 1)) + ' 6';
    const wv = cls => '<svg class="wm-wv ' + cls + '" width="352" height="12" viewBox="0 0 352 12" aria-hidden="true"><path d="' + wd + '"/></svg>';
    loader.innerHTML = '<div class="wm-wave" style="--p:4">' +
      '<div class="wm-wave-clip">' + wv('') + '</div><b class="wm-wave-dot"></b></div><span class="wm-load-label"></span>';
    loader.querySelector('.wm-load-label').textContent = w.def.title;
    const wave = loader.querySelector('.wm-wave');
    let prog = 4;
    const tickP = setInterval(() => { prog += (90 - prog) * 0.07; wave.style.setProperty('--p', prog.toFixed(1)); }, 120);
    const f = el('iframe', { class: 'wm-frame', title: w.def.title });
    w.body.append(f, loader);
    frames.add(f);
    w.frame = f;

    let injected = false, revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      f.classList.add('is-ready');
      clearInterval(tickP);
      wave.style.setProperty('--p', 100);
      loader.classList.add('is-done');
      setTimeout(() => loader.remove(), reduceMotion() ? 0 : 320);
    };

    /* Same-origin: inject the embed CSS as soon as the frame's <head> exists,
       so the page's dock/footer never flash. Cross-origin: just show the page. */
    const poll = setInterval(() => {
      try {
        const d = f.contentDocument;
        if (d && d.head && d.location.href !== 'about:blank') {
          if (!injected) {
            injected = true;
            const s = d.createElement('style');
            s.textContent = EMBED_CSS;
            d.head.appendChild(s);
            d.documentElement.classList.add('wm-embedded');
            if (w.el && w.el.classList && w.el.classList.contains('wm-window')) d.documentElement.classList.add('wm-titled');   // the window's title bar shows the project title
            syncTheme(d);
            if (window.refSkin && /^project:/.test(w.id)) window.refSkin(f);
            bindShots(d, w);
          }
          if (d.readyState !== 'loading') { clearInterval(poll); reveal(); }
        }
      } catch (e) { clearInterval(poll); reveal(); }
    }, 60);
    f.addEventListener('load', () => {
      clearInterval(poll); reveal();
      try { bindShots(f.contentDocument, w); } catch (e) { /* cross-origin */ }
    });
    setTimeout(() => { clearInterval(poll); reveal(); }, 7000);

    f.src = withEmbed(url);
  }

  /* Keep project windows in step with the site's theme dots */
  new MutationObserver(() => {
    frames.forEach(f => {
      try { if (f.contentDocument) syncTheme(f.contentDocument); } catch (e) { /* cross-origin */ }
    });
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* --- Open / focus / close --------------------------------------------- */
  function ensureTaskbarBtn(w) {
    if (!taskbarApps) return;
    if (taskbarBtns.has(w.id)) { w.taskbarBtn = taskbarBtns.get(w.id); return; }
    const b = makeTaskbarBtn(w.def);
    taskbarApps.appendChild(b);
    taskbarBtns.set(w.id, b);
    w.taskbarBtn = b;
  }

  function openWindow(def, rect, origin) {
    if (typeof def === 'string') def = defs.get(def);
    if (!def) return null;
    let w = wins.get(def.id);
    if (w) {                              // already open: never duplicate
      if (w.state === 'min') restore(w); else focusWindow(w);
      return w;
    }
    defs.set(def.id, def);
    w = createWindow(def);
    if (rect) w.rect = rect;
    else if (preferred.has(def.id)) { w.rect = Object.assign({}, preferred.get(def.id)); w.userPlaced = true; }
    if (!def.lite) fitToViewport(w);
    wins.set(def.id, w);
    layer.appendChild(w.el);
    if (!def.lite) ensureTaskbarBtn(w);         // lite windows have no taskbar button
    applyRect(w);
    focusWindow(w);
    if (def.adopt) { refreshLayout(w); watchLayout(w); }
    if (def.lite) { fitLite(w); popIn(w, origin); } else { flyIn(w); retile(); }
    return w;
  }

  function focusWindow(w) {
    if (!w || w.state === 'min') return;
    if (focused && focused !== w) focused.el.classList.remove('is-focused');
    w.el.style.zIndex = ++zTop;
    w.el.classList.add('is-focused');
    focused = w;
    refreshTaskbar();
    if (!w.el.contains(document.activeElement)) w.el.focus({ preventScroll: true });
  }

  function focusNext() {
    let next = null;
    wins.forEach(w => {
      if (w.state !== 'min' && (!next || +w.el.style.zIndex > +next.el.style.zIndex)) next = w;
    });
    focused = null;
    if (next) focusWindow(next); else refreshTaskbar();
  }

  async function minimize(w) {
    if (w.busy || w.state === 'min') return;
    w.busy = true;
    const anim = await flyOut(w);
    w.state = w.state === 'max' ? 'max' : 'normal';
    w.wasMax = w.state === 'max';
    w.state = 'min';
    w.el.classList.add('is-minimized');
    w.el.classList.remove('is-focused');
    if (anim) anim.cancel();
    w.busy = false;
    if (focused === w) focusNext(); else refreshTaskbar();
    pulse(w.taskbarBtn);
    retile();
  }

  function restore(w) {
    if (w.state !== 'min') return;
    w.state = w.wasMax ? 'max' : 'normal';
    w.el.classList.remove('is-minimized');
    applyRect(w);
    fitToViewport(w);
    applyRect(w);
    focusWindow(w);
    flyIn(w);
    retile();
  }

  /* Taskbar button leaving after its window closed: a quick press, then it shrinks and fades
     while its width collapses, so the neighbouring buttons glide together instead of jumping.
     Resolves true when the animation is running (the button removes itself when it ends). */
  function dismissTaskbarBtn(btn) {
    if (!btn || !btn.isConnected || reduceMotion()) return false;
    const cs = getComputedStyle(btn);
    const gap = parseFloat(getComputedStyle(btn.parentNode).columnGap) || 0;
    const width = btn.getBoundingClientRect().width;
    btn.style.pointerEvents = 'none';
    btn.style.overflow = 'hidden';
    btn.style.whiteSpace = 'nowrap';
    btn.setAttribute('aria-hidden', 'true');
    btn.tabIndex = -1;
    const a = btn.animate([
      { opacity: 1, transform: 'scale(1)', width: width + 'px', minWidth: width + 'px',
        paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight, marginRight: '0px', offset: 0 },
      { opacity: 1, transform: 'scale(.86)', width: width + 'px', minWidth: width + 'px',
        paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight, marginRight: '0px', offset: 0.22 },
      { opacity: 0, transform: 'scale(.3)', width: '0px', minWidth: '0px',
        paddingLeft: '0px', paddingRight: '0px', marginRight: (-gap) + 'px', offset: 1 }
    ], { duration: 280, easing: EASE, fill: 'forwards' });
    const done = () => btn.remove();
    a.finished.then(done).catch(done);
    return true;
  }

  async function closeWindow(w, instant) {
    if (w.busy) return;
    w.busy = true;
    if (!w.def.lite && w.userPlaced) preferred.set(w.id, Object.assign({}, w.pref || w.rect));
    let anim = null;
    let leaving = false;
    if (!instant) {
      leaving = dismissTaskbarBtn(w.taskbarBtn);   // starts together with the window fade
      anim = await fadeOut(w);                     // instant = no await, so the swap is synchronous
    }
    if (w.frame) frames.delete(w.frame);
    if (w.ro) w.ro.disconnect();
    if (w.adopted) store.appendChild(w.adopted);    // keep Resume/Portfolio state for next open
    w.el.remove();
    if (anim) anim.cancel();
    wins.delete(w.id);
    taskbarBtns.delete(w.id);                      // the taskbar button goes away with the window
    if (w.taskbarBtn && !leaving) w.taskbarBtn.remove();
    if (focused === w) { focused = null; focusNext(); } else refreshTaskbar();
    retile();
  }

  /* Small press pulse on the taskbar button (after a minimize) */
  function pulse(btn) {
    if (!btn || reduceMotion()) return;
    btn.animate([{ scale: '1' }, { scale: '.88' }, { scale: '1' }], { duration: 260, easing: EASE });
  }

  function syncMaxUI(w) {
    const max = w.state === 'max';
    const b = w.el.querySelector('.wm-max');
    w.el.classList.toggle('is-maximized', max);
    b.setAttribute('aria-label', max ? 'Restore' : 'Maximize');
    b.title = max ? 'Restore Down' : 'Maximize';
  }

  /* Maximize / restore: FLIP on the real geometry */
  function toggleMaximize(w) {
    if (isMobile() || w.busy || w.state === 'min') return;
    const first = w.el.getBoundingClientRect();
    w.state = w.state === 'max' ? 'normal' : 'max';
    syncMaxUI(w);
    fitToViewport(w);
    applyRect(w);
    if (reduceMotion()) return;
    const last = w.el.getBoundingClientRect();
    const box = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    w.el.animate([box(first), box(last)], { duration: 360, easing: EASE });
  }

  /* =====================================================================
   * 7. DRAGGING (desktop only)
   * ===================================================================== */
  function enableDrag(w, bar) {
    bar.addEventListener('pointerdown', e => {
      if (isMobile() || e.button !== 0 || e.target.closest('button')) return;
      if (w.state === 'max') return;      // a maximized window stays maximized: restore it with the button or a double-click
      const sx = e.clientX, sy = e.clientY;
      let started = false, offX = 0, offY = 0, drop = null, before = null;
      try { bar.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }

      const move = ev => {
        if (!started) {
          if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
          started = true;
          layer.classList.add('wm-dragging');
          if (w.natural) measureNatural(w);
          before = Object.assign({}, w.pref || w.rect);
          offX = sx - w.rect.x;
          offY = sy - w.rect.y;
        }
        const x = ev.clientX, y = ev.clientY;
        /* Focus Mode: a snapped window moves inside its zone; leaving the zone floats it again at its old size */
        if (w.tile && mode === 'focus') {
          const z = zonePx(w.tile);
          if (!ev.shiftKey && inside(z, x, y) && (w.rect.w < z.w - 1 || w.rect.h < z.h - 1)) {
            w.rect.x = clamp(x - offX, z.x, z.x + z.w - w.rect.w);
            w.rect.y = clamp(y - offY, z.y, z.y + z.h - w.rect.h);
            w.inner = innerOf(w.rect, z);
            applyRect(w);
            return;
          }
          offX = Math.min(offX * before.w / w.rect.w, before.w - 40);
          w.tile = w.inner = w.pref = null;
          w.rect = Object.assign({}, before);
        }
        w.rect.x = x - offX;
        w.rect.y = y - offY;
        keepInView(w);
        applyRect(w);
        drop = dropTarget(w, x, y, ev.shiftKey);
        showPreview(drop && zonePx(drop.tile));
      };
      const up = ev => {
        bar.removeEventListener('pointermove', move);
        bar.removeEventListener('pointerup', up);
        bar.removeEventListener('pointercancel', up);
        layer.classList.remove('wm-dragging');
        showPreview(null);
        if (!started) return;
        if (ev.type === 'pointercancel') drop = null;
        if (mode === 'auto') {                     // drop onto another tile to swap, onto an edge / zone to snap, else go back
          if (drop && drop.other) { drop.other.tile = w.tile; drop.other.inner = null; drop.other.rect = tiledRect(drop.other); applyRect(drop.other); }
          if (drop) { w.tile = drop.tile; w.inner = null; }
          if (w.tile) { w.rect = tiledRect(w); animateLayout(); applyRect(w); }
        } else if (drop) {
          w.pref = before; w.tile = drop.tile; w.inner = null;
          w.rect = tiledRect(w);
          animateLayout(); applyRect(w);
          if (w.def.adopt) setTimeout(() => relayout(w), 320);
        } else if (!w.tile) w.userPlaced = true;
      };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', up);
      bar.addEventListener('pointercancel', up);
    });
  }

  /* Resize from any edge or corner (desktop, normal state only). A tiled window stays within its zone. */
  function enableResize(w) {
    w.el.querySelectorAll('.wm-resize').forEach(h => {
      h.addEventListener('pointerdown', e => {
        if (isMobile() || e.button !== 0 || w.state !== 'normal') return;
        e.preventDefault();
        const dir = h.dataset.dir, sx = e.clientX, sy = e.clientY, s = Object.assign({}, w.rect);
        try { h.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        layer.classList.add('wm-dragging');

        const move = ev => {
          const z = w.tile && zonePx(w.tile);
          const a = z ? { left: z.x, top: z.y, right: z.x + z.w, bottom: z.y + z.h } : desktopArea();
          const minW = Math.min(MIN_W, a.right - a.left, s.w), minH = Math.min(MIN_H, a.bottom - a.top, s.h);
          const dx = ev.clientX - sx, dy = ev.clientY - sy;
          const r = Object.assign({}, s);
          if (dir.includes('e')) r.w = clamp(s.w + dx, minW, a.right - s.x);
          if (dir.includes('s')) r.h = clamp(s.h + dy, minH, a.bottom - s.y);
          if (dir.includes('w')) {
            const right = s.x + s.w;
            r.x = clamp(s.x + dx, a.left, right - minW);
            r.w = right - r.x;
          }
          if (dir.includes('n')) {
            const bottom = s.y + s.h;
            r.y = clamp(s.y + dy, a.top, bottom - minH);
            r.h = bottom - r.y;
          }
          w.rect = r;
          if (z) w.inner = innerOf(r, z); else w.userPlaced = true;
          applyRect(w);
        };
        const up = () => {
          h.removeEventListener('pointermove', move);
          h.removeEventListener('pointerup', up);
          h.removeEventListener('pointercancel', up);
          layer.classList.remove('wm-dragging');
        };
        h.addEventListener('pointermove', move);
        h.addEventListener('pointerup', up);
        h.addEventListener('pointercancel', up);
      });
    });
  }

  /* =====================================================================
   * 7a. TILING (desktop): Focus Mode (floating, the default) and Auto Arrange.
   *     A "tile" is a box in fractions of the desktop area. Custom zones are a split tree:
   *     {} is a zone, {d:'x'|'y', r, a, b} is a split. Saved in this browser.
   * ===================================================================== */
  const GAP = 6, ZONES_KEY = 'wm-zones';
  const ZONES_DEFAULT = '{"d":"x","r":0.5,"a":{},"b":{"d":"y","r":0.5,"a":{},"b":{}}}';
  const preferred = new Map();        // id -> the rect the visitor gave a window (kept while it is closed)
  const external = new Set();         // windows drawn outside this manager (Quick Message)
  let mode = 'focus', zones, preview = null, editor = null, retileQueued = false, animTimer = 0;
  const validZone = n => !!n && (!n.d || (n.r > 0 && n.r < 1 && validZone(n.a) && validZone(n.b)));
  try { zones = JSON.parse(localStorage.getItem(ZONES_KEY)); } catch (e) { /* storage blocked */ }
  if (!validZone(zones)) zones = JSON.parse(ZONES_DEFAULT);
  const saveZones = () => { try { localStorage.setItem(ZONES_KEY, JSON.stringify(zones)); } catch (e) { /* ignore */ } };

  const inside = (z, x, y) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h;
  const innerOf = (r, z) => ({ x: (r.x - z.x) / z.w, y: (r.y - z.y) / z.h, w: r.w / z.w, h: r.h / z.h });
  function zonePx(t) {
    const a = desktopArea(), W = a.right - a.left - GAP, H = a.bottom - a.top - GAP;
    return { x: Math.round(a.left + GAP + t.x * W), y: Math.round(a.top + GAP + t.y * H), w: Math.round(t.w * W - GAP), h: Math.round(t.h * H - GAP) };
  }
  function tiledRect(w) {
    const z = zonePx(w.tile), i = w.inner;
    return i ? { x: Math.round(z.x + i.x * z.w), y: Math.round(z.y + i.y * z.h), w: Math.round(i.w * z.w), h: Math.round(i.h * z.h) } : z;
  }
  function measureNatural(w) {
    const r = w.el.getBoundingClientRect();
    w.rect.w = w.el.offsetWidth || r.width; w.rect.h = w.el.offsetHeight || r.height;
  }
  function leaves(node, box, out) {
    if (!node.d) { out.push({ node, x: box.x, y: box.y, w: box.w, h: box.h }); return out; }
    const x = node.d === 'x', first = Object.assign({}, box), second = Object.assign({}, box);
    if (x) { first.w = box.w * node.r; second.x = box.x + first.w; second.w = box.w - first.w; }
    else { first.h = box.h * node.r; second.y = box.y + first.h; second.h = box.h - first.h; }
    leaves(node.a, first, out);
    return leaves(node.b, second, out);
  }
  const zoneList = () => leaves(zones, { x: 0, y: 0, w: 1, h: 1 }, []);
  const tileables = () => Array.from(wins.values()).concat(Array.from(external)).filter(w => !w.def.lite && w.state !== 'min' && !w.el.closest('.is-minimized'));

  /* where a dragged window would land */
  function dropTarget(w, x, y, shift) {
    const a = desktopArea(), W = a.right - a.left, H = a.bottom - a.top;
    const fx = (x - a.left) / W, fy = (y - a.top) / H;
    if (shift) {                                   // Shift-drag: your custom zones
      const z = zoneList().find(q => fx >= q.x && fx <= q.x + q.w && fy >= q.y && fy <= q.y + q.h);
      return z ? { tile: { x: z.x, y: z.y, w: z.w, h: z.h } } : null;
    }
    const E = 18, l = x - a.left < E, r = a.right - x < E, t = y - a.top < E, b = a.bottom - y < E;
    if (l || r) return { tile: { x: r ? .5 : 0, y: fy > .72 ? .5 : 0, w: .5, h: fy < .28 || fy > .72 ? .5 : 1 } };
    if (t || b) return { tile: { x: 0, y: b ? .5 : 0, w: 1, h: b ? .5 : 1 } };
    if (mode === 'auto') {
      const other = tileables().find(o => o !== w && o.tile && inside(zonePx(o.tile), x, y));
      if (other) return { tile: other.tile, other };
    }
    return null;
  }
  function showPreview(z) {
    if (!z) { if (preview) preview.remove(); preview = null; return; }
    if (!preview) { preview = el('div', { class: 'wm-snap', 'aria-hidden': 'true' }); document.body.appendChild(preview); }
    Object.assign(preview.style, { left: z.x + 'px', top: z.y + 'px', width: z.w + 'px', height: z.h + 'px' });
  }
  function animateLayout() {
    if (reduceMotion()) return;
    clearTimeout(animTimer);
    document.documentElement.classList.add('wm-tiling');
    animTimer = setTimeout(() => document.documentElement.classList.remove('wm-tiling'), 340);
  }

  /* 1: full, 2: side by side, 3: one tall + two stacked, more: an even grid whose last row fills the width */
  function autoTiles(n) {
    if (n === 3) return [{ x: 0, y: 0, w: .5, h: 1 }, { x: .5, y: 0, w: .5, h: .5 }, { x: .5, y: .5, w: .5, h: .5 }];
    const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), out = [];
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
      out.push({ x: (i % cols) / inRow, y: row / rows, w: 1 / inRow, h: 1 / rows });
    }
    return out;
  }
  function arrange() {
    if (isMobile()) return;
    const list = tileables();
    const key = w => w.tile ? [w.tile.x, w.tile.y] : [2, 0];          // already tiled windows keep their order, new ones go last
    list.sort((p, q) => key(p)[0] - key(q)[0] || key(p)[1] - key(q)[1]);
    const tiles = autoTiles(list.length);
    animateLayout();
    list.forEach((w, i) => {
      if (w.natural && !w.tile) measureNatural(w);
      if (!w.pref) w.pref = Object.assign({}, w.rect);
      if (w.state === 'max') { w.state = 'normal'; syncMaxUI(w); }
      w.tile = tiles[i]; w.inner = null;
      w.rect = tiledRect(w);
      applyRect(w);
      if (w.def.adopt) setTimeout(() => relayout(w), 320);
    });
  }
  function retile() {
    if (mode !== 'auto' || retileQueued) return;
    retileQueued = true;
    queueMicrotask(() => { retileQueued = false; if (mode === 'auto') arrange(); });
  }
  function float(w) {
    if (!w.pref && !w.tile) return;
    if (w.pref) w.rect = Object.assign({}, w.pref);
    w.pref = w.tile = w.inner = null;
    if (w.natural) keepInView(w); else fitToViewport(w);   // Quick Message: its saved size, not one measured mid-animation
    applyRect(w);
    if (w.def.adopt) setTimeout(() => relayout(w), 320);
  }
  function setMode(next) {
    mode = next === 'auto' ? 'auto' : 'focus';
    if (mode === 'auto') arrange();
    else { animateLayout(); Array.from(wins.values()).concat(Array.from(external)).forEach(float); }
    syncTilingUI();
  }
  function syncTilingUI() {
    const b = document.getElementById('wb-tiling');
    if (!b) return;
    const auto = mode === 'auto';
    const text = auto ? 'Auto Arrange is on. Switch to Focus Mode' : 'Focus Mode is on. Auto arrange the desktop';
    b.setAttribute('aria-pressed', String(auto));
    b.setAttribute('aria-label', text);
    b.title = text;
    b.querySelector('i').className = 'fa-solid ' + (auto ? 'fa-table-cells-large' : 'fa-window-restore');
  }

  /* Zone editor: split, merge and drag the dividers of your own snap zones */
  function closeEditor() { if (editor) editor.remove(); editor = null; }
  function renderEditor() {
    const a = desktopArea();
    Object.assign(editor.style, { left: a.left + 'px', top: a.top + 'px', width: (a.right - a.left) + 'px', height: (a.bottom - a.top) + 'px' });
    editor.textContent = '';
    const pct = v => (v * 100) + '%';
    const button = (parent, icon, label, fn) => {
      const b = el('button', { type: 'button', title: label, 'aria-label': label }, '<i aria-hidden="true" class="fa-solid ' + icon + '"></i>');
      b.addEventListener('click', fn);
      parent.appendChild(b);
      return b;
    };
    const swap = (node, next) => { Object.keys(node).forEach(k => delete node[k]); Object.assign(node, next); saveZones(); renderEditor(); };
    const walk = (node, box, parent) => {
      if (!node.d) {
        const cell = el('div', { class: 'wm-zone' }), tools = el('span');
        Object.assign(cell.style, { left: pct(box.x), top: pct(box.y), width: pct(box.w), height: pct(box.h) });
        button(tools, 'fa-grip-lines-vertical', 'Split into columns', () => swap(node, { d: 'x', r: .5, a: {}, b: {} }));
        button(tools, 'fa-grip-lines', 'Split into rows', () => swap(node, { d: 'y', r: .5, a: {}, b: {} }));
        if (parent) button(tools, 'fa-xmark', 'Remove zone', () => swap(parent, JSON.parse(JSON.stringify(parent.a === node ? parent.b : parent.a))));
        cell.appendChild(tools);
        editor.appendChild(cell);
        return;
      }
      const x = node.d === 'x', first = Object.assign({}, box), second = Object.assign({}, box);
      if (x) { first.w = box.w * node.r; second.x = box.x + first.w; second.w = box.w - first.w; }
      else { first.h = box.h * node.r; second.y = box.y + first.h; second.h = box.h - first.h; }
      walk(node.a, first, node);
      walk(node.b, second, node);
      const bar = el('div', { class: 'wm-divider wm-divider-' + node.d, role: 'separator', 'aria-label': 'Resize zones' });
      Object.assign(bar.style, x ? { left: pct(second.x), top: pct(box.y), height: pct(box.h) } : { top: pct(second.y), left: pct(box.x), width: pct(box.w) });
      bar.addEventListener('pointerdown', ev => {
        ev.preventDefault();
        const move = m => {
          const r = editor.getBoundingClientRect();
          const f = x ? (m.clientX - r.left) / r.width : (m.clientY - r.top) / r.height;
          node.r = clamp((f - (x ? box.x : box.y)) / (x ? box.w : box.h), .15, .85);
          renderEditor();
        };
        const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); saveZones(); };
        addEventListener('pointermove', move);
        addEventListener('pointerup', up);
      });
      editor.appendChild(bar);
    };
    walk(zones, { x: 0, y: 0, w: 1, h: 1 }, null);
    const foot = el('div', { class: 'wm-zones-foot' }, '<span>Shift-drag a window to drop it into a zone</span>');
    button(foot, 'fa-rotate-left', 'Reset zones', () => swap(zones, JSON.parse(ZONES_DEFAULT)));
    button(foot, 'fa-check', 'Done', closeEditor);
    editor.appendChild(foot);
  }
  function toggleEditor() {
    if (editor) { closeEditor(); return; }
    if (isMobile()) return;
    editor = el('div', { class: 'wm-zones', role: 'dialog', 'aria-label': 'Screen zones' });
    document.body.appendChild(editor);
    renderEditor();
  }
  function closeAllWindows() {
    Array.from(wins.values()).forEach(w => closeWindow(w));
    external.forEach(w => w.close());
  }
  function initTiling() {
    const on = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener('click', fn); };
    on('wb-tiling', () => setMode(mode === 'auto' ? 'focus' : 'auto'));
    on('wb-zones-edit', toggleEditor);
    on('wb-closeall', closeAllWindows);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeEditor(); });
    syncTilingUI();
  }

  /* A window built elsewhere joins the same drag, snap, tiling and resize rules; it keeps its own dimensions.
     Returns a function that removes it again. */
  function adoptWindow(el_, bar, close) {
    const w = { id: 'quick-message', def: { id: 'quick-message' }, el: el_, state: 'normal', natural: true, close, rect: { x: 0, y: 0, w: 0, h: 0 } };
    /* opens in the middle of the screen and stays there until it is dragged */
    let auto = '';
    const centre = () => {
      measureNatural(w);
      const a = desktopArea();
      w.rect.x = Math.round(clamp((window.innerWidth - w.rect.w) / 2, a.left, a.right - w.rect.w));
      w.rect.y = Math.round(clamp((window.innerHeight - w.rect.h) / 2, a.top, a.bottom - w.rect.h));
      applyRect(w);
      auto = w.rect.x + ',' + w.rect.y;
    };
    const centred = () => auto === w.rect.x + ',' + w.rect.y;
    centre();
    const onResize = () => { if (!w.tile && centred()) centre(); };
    window.addEventListener('resize', onResize);
    enableDrag(w, bar);
    external.add(w);
    const ro = window.ResizeObserver && new ResizeObserver(() => { if (!w.tile && !isMobile() && el_.offsetHeight && !document.documentElement.classList.contains('wm-tiling')) { if (centred()) centre(); else { fitToViewport(w); applyRect(w); } } });
    if (ro) ro.observe(el_);
    retile();
    return () => { window.removeEventListener('resize', onResize); if (ro) ro.disconnect(); external.delete(w); retile(); };
  }

  /* Desktop layout (everything that is not android mode): widgets + notification panel.
     Small layout: everything stacks in the page (hero with About, widgets). */
  let desktopMode = !isMobile();

  function syncMode() {
    const d = !isMobile();
    if (d === desktopMode) return;
    desktopMode = d;
    if (!d) window.scrollTo(0, 0);
    refreshTaskbar();
  }

  window.addEventListener('load', () => { syncMode(); });

  window.matchMedia(ANDROID_MQ).addEventListener('change', () => {
    syncMode();
    refreshTaskbar();
    wins.forEach(w => { fitToViewport(w); applyRect(w); if (w.def.adopt) setTimeout(() => relayout(w), 60); });
  });

  window.addEventListener('resize', e => {
    if (e && e.isTrusted === false) return;   // ignore the synthetic event from refreshLayout()
    syncMode();
    syncTaskbarVar();
    wins.forEach(w => { fitToViewport(w); applyRect(w); });
    if (!isMobile()) external.forEach(w => { fitToViewport(w); applyRect(w); });
    if (editor) renderEditor();
  });

  /* Restart (panel + Mint menu) */
  document.addEventListener('desktop:restart', e => { e.preventDefault(); restartDesktop(); });

  /* =====================================================================
   * 7b. SCREENSHOT WINDOWS (project pages)
   *     A screenshot opens as a certificate-style window in THIS page (above the
   *     project window) instead of a GLightbox inside the small iframe. Same
   *     title bar + fitted image as the certificates, but close-only: no
   *     minimize / maximize, not draggable, not resizable, no taskbar button.
   * ===================================================================== */
  const LITE_CSS = `
    .wm-window.is-lite .wm-titlebar{cursor:default}
    .wm-window.is-lite .wm-controls{margin-left:auto}`;
  document.head.appendChild(el('style', { id: 'wm-lite-css' }, LITE_CSS));

  /* Pop out of the thumbnail that was clicked (or a soft pop when unknown) */
  function popIn(w, origin) {
    if (reduceMotion()) return;
    const r = w.el.getBoundingClientRect();
    let from = { transform: 'scale(.94)', opacity: 0 };
    if (origin && r.width && r.height) {
      const dx = (origin.left + origin.width / 2) - (r.left + r.width / 2);
      const dy = (origin.top + origin.height / 2) - (r.top + r.height / 2);
      from = {
        transform: `translate(${dx}px, ${dy}px) scale(${Math.max(origin.width / r.width, .05)}, ${Math.max(origin.height / r.height, .05)})`,
        opacity: .2
      };
    }
    w.el.animate([from, { transform: 'translate(0, 0) scale(1)', opacity: 1 }],
      { duration: 320, easing: POP });
  }

  /* Desktop: shrink-wrap the window to the screenshot so there is no empty margin.
     Phones keep the standard floating-window geometry. Measured from the real
     layout, so it follows whatever the window CSS does. */
  function fitLite(w) {
    const nat = w.def.natural, img = w.body.querySelector('.wm-cert-img');
    if (!nat || !img || isMobile()) return;
    const box = img.parentElement;
    const bw = box.clientWidth, bh = box.clientHeight;
    if (!bw || !bh) return;
    const r = w.el.getBoundingClientRect();
    const extraW = r.width - bw, extraH = r.height - bh;          // title bar, borders, padding
    const vw = window.innerWidth, vh = window.innerHeight, ds = taskbarSpace(), ts = TOP_INSET;
    const left = iconsW(), right = sidebarW();
    const maxW = vw - left - right - 24, maxH = vh - ds - ts - 20;
    const k = Math.min(1, (maxW - extraW) / nat.w, (maxH - extraH) / nat.h);
    const W = Math.max(Math.min(MIN_W, maxW), Math.round(nat.w * k + extraW));
    const H = Math.max(Math.min(MIN_H, maxH), Math.round(nat.h * k + extraH));
    w.rect = {
      w: W, h: H,
      x: clamp(left + (vw - left - right - W) / 2, 8, vw - W - 8),
      y: clamp(ts + (vh - ds - ts - H) / 2, ts + 8, vh - ds - H)
    };
    applyRect(w);
  }

  function closeShots(instant) {
    wins.forEach(x => { if (x.def.lite) closeWindow(x, instant); });
  }

  function openShot(a, owner, frameWin) {
    const href = a.href;
    const card = a.closest('.portfolio-wrap, .portfolio-item');
    const thumb = card && card.querySelector('img');
    const name = ((thumb && thumb.alt) || (a.getAttribute('aria-label') || '')
      .replace(/^Open\s+/i, '').replace(/\s+screenshot$/i, '') || 'Screenshot').trim();
    const id = 'shot:' + (normPath(href) || href);

    /* where the thumbnail sits on the desktop (iframe offset + its own position) */
    let origin = null;
    try {
      const fr = frameWin && frameWin.frameElement && frameWin.frameElement.getBoundingClientRect();
      const tr = (card || a).getBoundingClientRect();
      if (fr) origin = { left: fr.left + tr.left, top: fr.top + tr.top, width: tr.width, height: tr.height };
    } catch (err) { /* cross-origin: plain pop */ }

    const existing = wins.get(id);
    if (existing) { focusWindow(existing); return; }
    closeShots(true);                                  // one screenshot at a time, like a lightbox

    const def = {
      id, title: (owner ? owner.def.title + ' \u00b7 ' : '') + name, sub: name,
      icon: 'fa-solid fa-image', image: href, lite: true,
      size: [940, 680], natural: null
    };
    /* Preload so the window can open at the image's own proportions */
    const probe = new Image();
    let opened = false;
    const go = () => {
      if (opened) return;
      opened = true;
      if (probe.naturalWidth) def.natural = { w: probe.naturalWidth, h: probe.naturalHeight };
      if (!wins.has(id)) openWindow(def, undefined, origin);
    };
    probe.onload = go;
    probe.onerror = go;
    setTimeout(go, 1500);
    probe.src = href;
  }

  /* Listen inside a project iframe. Capture phase on the frame's document runs before
     GLightbox and main.js, exactly like the certificate cards above. */
  const boundDocs = new WeakSet();
  function bindShots(d, owner) {
    if (!d || boundDocs.has(d)) return;
    boundDocs.add(d);
    d.addEventListener('click', e => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target && e.target.closest && e.target.closest('a.glightbox');
      if (!a || !a.href) return;
      const path = normPath(a.href);
      if (!path || !IMG.test(path)) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      openShot(a, owner, d.defaultView);
    }, true);
    /* Esc while the project page has focus */
    d.addEventListener('keydown', e => { if (e.key === 'Escape') closeShots(); });
  }

  /* Esc closes the screenshot window */
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = Array.from(wins.values()).filter(x => x.def.lite);
    if (open.length) { e.preventDefault(); closeShots(); }
  });

  /* =====================================================================
   * 8. WIRING: taskbar, links, deep links
   * ===================================================================== */
  /* Taskbar button: open, restore, focus, or minimize the active one */
  function taskbarActivate(id) {
    const w = wins.get(id);
    if (!w) { openWindow(id); return; }
    if (w.state === 'min') restore(w);
    else if (w === focused) minimize(w);   // clicking the active app's icon minimizes it
    else focusWindow(w);
  }

  function titleFromLink(a) {
    if (a.dataset.title) return a.dataset.title;
    const card = a.closest('.portfolio-item, .portfolio-wrap, article, li');
    const h = card && card.querySelector('h1, h2, h3, h4, h5');
    if (h && h.textContent.trim()) return h.textContent.trim();
    if (a.title) return a.title;
    return (a.textContent || '').trim() || a.pathname.split('/').filter(Boolean).pop() || 'Project';
  }

  const IMG = /\.(png|jpe?g|webp|gif|svg|avif|pdf)$/i;

  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    /* 1) Anything with data-app="..." (taskbar buttons, hero/about buttons, cards) */
    const appEl = e.target.closest('[data-app]');
    if (appEl) {
      const id = appEl.getAttribute('data-app');
      if (!defs.has(id) && !wins.has(id)) return;
      e.preventDefault();
      if (appEl.closest('.taskbar-apps')) taskbarActivate(id); else openWindow(id);
      /* launcher menu (taskbar Menu button) closes after picking an app */
      const launcher = document.getElementById('app-menu'), mb = document.getElementById('taskbar-menu-btn');
      if (launcher && mb && appEl.closest('#app-menu') && launcher.classList.contains('open')) mb.click();
      return;
    }

    const a = e.target.closest('a[href]');
    if (!a || a.hasAttribute('download')) return;
    const href = a.getAttribute('href');

    /* 2) Existing in-page links: <a href="#resume">, <a href="#portfolio"> */
    if (href === '#resume' || href === '#portfolio') {
      e.preventDefault();
      openWindow(href.slice(1));
      return;
    }

    /* 3) Links to a known project page open that project's window */
    const path = normPath(a.href);
    if (path === null) return;                              // external → normal behaviour
    for (const d of defs.values()) {
      if (d.url && normPath(d.url) === path) {
        e.preventDefault();
        /* Opened from inside a GLightbox caption: close the lightbox first,
           otherwise it would sit on top of the new window. */
        const gclose = a.closest('.glightbox-container') &&
          document.querySelector('.glightbox-container .gclose');
        if (gclose) gclose.click();
        openWindow(d);
        return;
      }
    }

    /* 4) Any other project link clicked inside the Portfolio app opens as a window too */
    if (a.closest('[data-wm-app="portfolio"]') &&
        !a.matches('.glightbox, [target="_blank"]') &&
        !href.startsWith('#') && !IMG.test(path)) {
      e.preventDefault();
      openWindow({
        id: 'project:' + path, title: titleFromLink(a), icon: 'fa-solid fa-window-maximize',
        url: a.pathname + a.search, size: [1000, 720]
      });
    }
  });

  /* =====================================================================
   * 8b. BOTTOM PANEL: dropdowns (theme, applets) and the clock.
   *     The open-window buttons are kept in sync by refreshTaskbar().
   * ===================================================================== */
  function initPanel() {
    const panel = document.getElementById('top-panel');
    if (!panel) return;
    const menus = Array.from(panel.querySelectorAll('.panel-menu'));
    const partsOf = m => ({ btn: m.querySelector('.panel-btn'), pop: m.querySelector('.panel-dropdown, .panel-popover') });
    const closeAll = except => menus.forEach(m => {
      if (m === except) return;
      const { btn, pop } = partsOf(m);
      if (!btn || !pop) return;
      pop.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    });
    menus.forEach(m => {
      const { btn, pop } = partsOf(m);
      if (!btn || !pop) return;
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const willOpen = pop.hidden;
        closeAll(m);
        pop.hidden = !willOpen;
        btn.setAttribute('aria-expanded', String(willOpen));
      });
    });
    document.addEventListener('click', e => { if (!e.target.closest('.panel-menu')) closeAll(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
    /* picking a project from My Work opens its window (data-app) and closes the menu */
    panel.addEventListener('click', e => { if (e.target.closest('[data-app]')) closeAll(); });

    const clock = document.getElementById('panel-clock');
    if (clock) {
      const tick = () => {
        const now = new Date();
        clock.textContent = now.toLocaleString([], {
          weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
        });
        /* phones show only the time (CSS reads data-short) */
        clock.setAttribute('data-short', now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
        clock.title = 'Clock and hobbies';
      };
      tick();
      setInterval(() => { if (!document.hidden) tick(); }, 60000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
      window.addEventListener('focus', tick);
    }
    initClockApplet();
  }

  function initClockApplet() {
    const timeEl = document.getElementById('cp-time'), dateLine = document.getElementById('cal-date');
    const pop = document.getElementById('clock-popover');
    if (!timeEl || !pop) return;
    const timeFmt = new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit' });
    function tickClock() {
      const now = new Date(), v = {};
      timeFmt.formatToParts(now).forEach(p => { v[p.type] = p.value; });
      timeEl.innerHTML = '<span class="t-main">' + v.hour + ':' + v.minute + '</span>' + (v.dayPeriod ? '<span class="t-ap">' + v.dayPeriod + '</span>' : '');
      timeEl.setAttribute('datetime', now.toISOString());
      if (dateLine) dateLine.textContent = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    }
    document.getElementById('panel-clock').addEventListener('click', tickClock);
    tickClock();
    setInterval(() => { if (!document.hidden && !pop.hidden) tickClock(); }, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !pop.hidden) tickClock(); });
    window.addEventListener('focus', () => { if (!document.hidden && !pop.hidden) tickClock(); });
  }

  /* =====================================================================
   * 8c. ABOUT CARD (terminal card inside the hero sidebar)
   *     The header toggle collapses it. Restart re-opens it.
   * ===================================================================== */
  const isDesk = () => !isMobile();

  function setAbout(open) {
    const card = document.getElementById('about');
    if (!card) return null;
    const body = card.querySelector('.ab-term-body'), btn = card.querySelector('.ab-toggle');
    body.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Collapse about me' : 'Expand about me');
    card.classList.toggle('is-collapsed', !open);
    return card;
  }

  /* Hero as a 2-pane applet: [headerbar] / [hero (left) | About inspector (right)].
     Pure re-parenting, so every id, listener and class keeps working. In android mode the
     wrapper is display:contents and the headerbar is hidden, so mobile is unchanged. */
  function initHeroApplet() {
    const hero = document.getElementById('hero'), about = document.getElementById('about');
    if (!hero || !about || hero.classList.contains('hero-applet')) return;
    const inner = hero.querySelector('.hero-sidebar-inner');
    if (!inner) return;
    const bar = el('div', { class: 'hero-bar', 'aria-hidden': 'true' },
      '<span class="ab-dots"><i></i><i></i><i></i></span><span class="hero-bar-title">profile \u2014 John Paul De Leon</span>');
    const body = el('div', { class: 'hero-body' });
    const card = el('div', { class: 'hero-card' });
    inner.classList.add('hero-main');
    about.classList.add('hero-inspector');
    body.append(inner);
    card.append(bar, body);                    // the profile applet: headerbar + body
    hero.classList.add('hero-applet');
    hero.append(card, about);                  // About is its own applet, beside the profile (stacked on phones)
  }

  /* Keep the hero panel and the Conky widget clear of the taskbar along the bottom edge.
     - --conky-bottom : where the Conky sits (just above the taskbar). The taskbar is measured, never guessed.
     - Conky is scaled down (never hidden) when the screen is short: laptops at 125-200% HiDPI scaling
       or 1366x768 only have ~600-650 CSS px of height.
     - --hero-reserve : bottom space the hero must leave free (taskbar, plus the Conky if the hero still has room). */
  function initHeroReserve() {
    const root = document.documentElement;
    const conky = document.querySelector('.conky');
    const TOP_SAFE = 66;          // panel height + gap: nothing may creep above this line
    const MIN_HERO = 280;         // below this the hero would be useless, so the Conky floats over the free corner instead
    const MIN_K = 0.6;
    const bottomInset = () => {
      const p = document.getElementById('top-panel');
      if (!p) return 16;
      const r = p.getBoundingClientRect();
      /* only treat the panel as a taskbar when it really sits in the lower half of the screen */
      return (r.height && r.top > window.innerHeight / 2) ? Math.round(window.innerHeight - r.top) + 8 : 16;
    };
    const fit = () => {
      if (isMobile()) {
        root.style.removeProperty('--hero-reserve');
        root.style.removeProperty('--conky-bottom');
        if (conky) { conky.style.transform = ''; conky.classList.remove('is-clipped'); }
        return;
      }
      const tb = taskbarSpace(), inset = bottomInset();
      let reserve = tb;
      // Read the natural layout height before changing classes or styles. Transform does
      // not affect offsetHeight, so clearing the previous scale can happen after this read.
      const h = conky ? conky.offsetHeight : 0;
      if (conky) {
        conky.classList.remove('is-clipped');
        conky.style.transform = '';
        root.style.setProperty('--conky-bottom', inset + 'px');
        if (h) {
          const avail = window.innerHeight - inset - TOP_SAFE;
          const k = clamp(avail / h, MIN_K, 1);
          if (k < 1) conky.style.transform = 'scale(' + k.toFixed(3) + ')';
          if (avail < h * MIN_K) conky.classList.add('is-clipped');       // truly no room: hide cleanly
          else if (window.innerHeight - TOP_SAFE - (inset + h * k + 16) >= MIN_HERO) reserve = inset + Math.round(h * k) + 16;
        }
      }
      root.style.setProperty('--hero-reserve', reserve + 'px');
    };
    // load / fonts.ready / resize often land in the same frame: coalesce them into one fit() so layout is read once, not 3x
    let fitRaf = 0;
    const fitSoon = () => { if (fitRaf) return; fitRaf = requestAnimationFrame(() => { fitRaf = 0; fit(); }); };
    window.addEventListener('resize', fitSoon);
    window.addEventListener('load', fitSoon);
    document.addEventListener('desktop:booted', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSoon);
    fit();
  }

  /* Resume PDF buttons (start panel, Resume window): always a real download. The file is fetched and saved
     as an attachment, so the browser's download / save-as dialog appears instead of the PDF opening in a tab
     or a window. Falls back to the plain link if the fetch is not possible. */
  document.addEventListener('click', e => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[download][href]');
    if (!a || a.__native || !/\.pdf([?#]|$)/i.test(a.getAttribute('href'))) return;
    e.preventDefault();
    const name = a.getAttribute('download') || a.getAttribute('href').split('/').pop().split(/[?#]/)[0];
    const save = (href, blobUrl) => {
      const t = document.createElement('a');
      t.href = href; t.download = name; t.__native = true; t.style.display = 'none';
      document.body.appendChild(t); t.click(); t.remove();
      if (blobUrl) setTimeout(() => URL.revokeObjectURL(href), 10000);
    };
    fetch(a.href).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(b => save(URL.createObjectURL(new Blob([b], { type: 'application/octet-stream' })), true))
      .catch(() => save(a.href, false));
    const menu = document.getElementById('app-menu'), mb = document.getElementById('taskbar-menu-btn');
    if (menu && mb && a.closest('#app-menu') && menu.classList.contains('open')) mb.click();
  });

  /* Start panel: on desktop the hero card (profile + About) lives INSIDE the Mint start menu, above the
     search bar and the app launchers. One panel, opened from the Mint button, and open on first load
     (it grows out of the button). In android mode the hero goes back to being page content. */
  /* =====================================================================
   * 8c. BOTTOM NOTCH APPLETS: only one of Toolbox, Notifications, Hero and Chat
   *     is open at a time. Each keeps its own open/close mechanism; this watches
   *     them and asks the others to close through their own controls.
   * ===================================================================== */
  function initNotchApplets() {
    const $id = id => document.getElementById(id);
    const applets = {
      toolbox: { open: () => !!($id('um-pop') && $id('um-pop').classList.contains('open')), close: () => window.ToolboxManager && window.ToolboxManager.close() },
      notif:   { open: () => !!($id('notif-pop') && !$id('notif-pop').hidden), close: () => { const b = $id('panel-bell-btn'); if (b) b.click(); } },
      hero:    { open: () => !!($id('app-menu') && $id('app-menu').classList.contains('open')), close: () => { const b = $id('taskbar-menu-btn'); if (b) b.click(); } },
      chat:    { open: () => !!document.querySelector('.jpt.open:not(.jpt-closing)'), close: () => window.jptClose && window.jptClose() }
    };
    let was = new Set();
    const sync = () => {
      const now = Object.keys(applets).filter(k => applets[k].open());
      const fresh = now.filter(k => !was.has(k));
      if (fresh.length) {
        const keep = fresh[fresh.length - 1];
        now.forEach(k => { if (k !== keep) applets[k].close(); });
        was = new Set([keep]);
      } else was = new Set(now);
    };
    new MutationObserver(sync).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  }

  function initStartPanel() {
    const hero = document.getElementById('hero'), menu = document.getElementById('app-menu'),
      btn = document.getElementById('taskbar-menu-btn');
    if (!hero || !menu || !btn || !hero.parentNode) return;
    const home = document.createComment('hero-home');
    hero.parentNode.insertBefore(home, hero);
    const place = () => {
      if (isDesk()) { if (hero.parentNode !== menu) menu.insertBefore(hero, menu.firstChild); }
      else if (hero.parentNode === menu) home.parentNode.insertBefore(hero, home.nextSibling);
    };
    place();
    setAbout(true);                                   // About is always shown in the panel
    /* main.js centres the menu while it is still scaled down; re-anchor with the real width and
       grow the panel out of the Mint button */
    const anchor = () => {
      if (!isDesk() || !menu.classList.contains('open')) return;
      const b = btn.getBoundingClientRect(), w = menu.offsetWidth, m = 14, cx = b.left + b.width / 2;
      const left = clamp(cx - w / 2, m, Math.max(m, window.innerWidth - w - m));
      menu.style.left = left + 'px';
      menu.style.transformOrigin = (cx - left) + 'px 100%';
    };
    new MutationObserver(anchor).observe(menu, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', () => { place(); anchor(); });
    document.addEventListener('desktop:booted', () => {
      if (isDesk() && !menu.classList.contains('open')) btn.click();
    });
  }


  /* Open the card; with `show` also scroll it into view and pulse it */
  function flashAbout(show) {
    const card = setAbout(true);
    if (!card) return;
    const hero = document.getElementById('hero');
    if (hero) { hero.scrollTop = 0; const hb = hero.querySelector('.hero-body'); if (hb) hb.scrollTop = 0; }
    if (show === false) return;
    card.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'nearest' });
    card.classList.remove('is-flash');
    void card.offsetWidth;                            // restart the animation
    card.classList.add('is-flash');
    setTimeout(() => card.classList.remove('is-flash'), 1100);
  }

  function initAbout() {
    const card = document.getElementById('about');
    if (!card) return;
    card.querySelector('.ab-toggle').addEventListener('click', () => {
      setAbout(card.querySelector('.ab-term-body').hidden);
    });
  }

  /* Certificate cards inside Portfolio (thumbnail or its maximize button) open the
     certificate WINDOW instead of the GLightbox overlay. Capture phase: runs before
     GLightbox / main.js see the click. */
  document.addEventListener('click', e => {
    if (e.button !== 0) return;
    const t = e.target.closest(
      '.portfolio-item.filter-certifications a.glightbox, ' +
      '.portfolio-item.filter-certifications .portfolio-image-link, ' +
      '.portfolio-item.filter-certifications [data-portfolio-maximize]');
    if (!t) return;
    const item = t.closest('.portfolio-item');
    const full = (item && item.getAttribute('data-full-image')) || t.getAttribute('href') || '';
    const def = CERTS.find(c => full.endsWith(c.image.split('/').pop()));
    if (!def) return;                                // unknown cert: leave the old behaviour
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    openWindow('cert:' + def.id);
  }, true);

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-desktop]');
    if (!b) return;
    e.preventDefault();
    if (b.getAttribute('data-desktop') === 'about') flashAbout();
  });

  /* =====================================================================
   * 8d. RIGHT COLUMN: live month count for the current role, and scale the
   *     Experience + Skills column to fit the screen height (nothing is cut).
   * ===================================================================== */
  function initRightColumn() {
    const col = document.getElementById('desk-right');
    if (!col) return;
    const now = new Date();
    col.querySelectorAll('[data-since]').forEach(b => {
      const [y, m] = b.getAttribute('data-since').split('-').map(Number);
      const months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m) + 1;   // inclusive
      const v = b.querySelector('[data-months]');
      if (v) v.textContent = months + ' mos';
      const bar = b.querySelector('.cky-bar');
      if (bar) bar.style.setProperty('--p', clamp(months / 63, 0, 1).toFixed(3));
    });
    /* Experience sits on the left, Skills on the right at EVERY desktop size (laptop mdpi / hiDPI / touch
       included, same as the wide layout). Each widget is scaled to the free height on its own. Experience
       also has to clear the Conky (bottom-left): when there is no room above it, the Conky is parked to
       the right of Experience instead (--conky-left). */
    const exp = col.querySelector('.exp-widget');
    const skl = col.querySelector('.skl-widget');
    const prj = col.querySelector('.prj-widget');   // Projects: stacked under Experience
    const conky = document.querySelector('.conky');
    const root = document.documentElement;
    const reset = el => {
      if (!el) return;
      el.style.transform = '';
      el.style.maxHeight = '';
      el.classList.remove('is-fit-clipped', 'is-hidden');
    };
    const scaleTo = (el, avail) => {
      const h = el.scrollHeight;
      if (!h) return 1;
      const k = clamp(avail / h, 0.55, 1);
      if (k < 1) el.style.transform = 'scale(' + k.toFixed(3) + ')';
      if (avail < h * 0.55) {                        // even at 55% it does not fit: soft fade instead of overlapping
        el.style.maxHeight = Math.max(80, Math.floor(avail / k)) + 'px';
        el.classList.add('is-fit-clipped');
      }
      return k;
    };
    const fit = () => {
      /* An expanded Conky widget (conky-widget.js) keeps its own size and scrolls itself. Measuring now would see the
         tall expanded content and shrink everything; conky-widget.js fires a resize after it collapses to re-fit. */
      if (col.querySelector('.cky-widget.is-expanded')) return;
      reset(exp); reset(skl); reset(prj);
      root.style.removeProperty('--conky-left');
      if (!isDesk()) return;
      const tb = taskbarSpace();
      if (skl) scaleTo(skl, window.innerHeight - skl.getBoundingClientRect().top - tb);
      if (!exp) return;
      const top = exp.getBoundingClientRect().top;
      const full = window.innerHeight - top - tb;
      const cr = (conky && !conky.classList.contains('is-clipped')) ? conky.getBoundingClientRect() : null;
      const stacked = (cr && cr.height) ? cr.top - 12 - top : full;
      const h = exp.scrollHeight;
      if (cr && h && stacked < h * 0.8 && full > stacked) {
        const k = scaleTo(exp, full);
        root.style.setProperty('--conky-left', Math.round(exp.getBoundingClientRect().left + exp.offsetWidth * k + 24) + 'px');
      } else {
        scaleTo(exp, stacked);
      }
      fitPrj();
    };
    /* Projects sits directly under Experience, scaled to the space left. It shares the left column with the Conky:
       when the gap above the Conky is too small it parks the Conky beside the column (like Experience does);
       when even the full height under Experience is too short, the widget is hidden instead of overlapping. */
    const fitPrj = () => {
      if (!prj || !exp) return;
      const tb = taskbarSpace(), free = window.innerHeight - tb;
      /* paper themes: Experience and Projects are padded cards, so take their padding out of the gap and the text gap stays 14px in every theme */
      const ek = exp.offsetHeight ? exp.getBoundingClientRect().height / exp.offsetHeight : 1;
      const padB = (parseFloat(getComputedStyle(exp).paddingBottom) || 0) * ek;
      const padT = (parseFloat(getComputedStyle(prj).paddingTop) || 0) * ek;
      const eb = exp.getBoundingClientRect().bottom - padB + 14 - padT;
      const parked = !!root.style.getPropertyValue('--conky-left');
      const cr = (!parked && conky && !conky.classList.contains('is-clipped')) ? conky.getBoundingClientRect() : null;
      const h = prj.scrollHeight;
      let limit = (cr && cr.height) ? cr.top - 12 : free, park = false;
      if (cr && cr.height && limit - eb < h * 0.8 && free - eb > limit - eb) { limit = free; park = true; }
      if (!h || limit - eb < 90 || limit - eb < h * 0.45) { prj.classList.add('is-hidden'); return; }
      prj.style.top = Math.round(eb) + 'px';
      scaleTo(prj, limit - eb);
      if (park) {
        const r = Math.max(exp.getBoundingClientRect().right, prj.getBoundingClientRect().right);
        root.style.setProperty('--conky-left', Math.round(r + 24) + 'px');
      }
    };
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
    document.addEventListener('desktop:booted', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

    /* Re-fit whenever the content height can change without a resize: a theme switch (fonts / wrapping differ per
       theme, so the old scale left Skills cut off in some themes and tiny in others), a late web-font, late layout. */
    let raf = 0, timers = [];
    const refit = () => {
      fit();   // now, before the next paint (and before the ink transition snapshots the new theme), so the widgets never show the old theme's scale
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
      timers.forEach(clearTimeout);
      timers = [120, 600, 2200].map(ms => setTimeout(() => requestAnimationFrame(fit), ms));   // after the ink transition and font swaps
    };
    new MutationObserver(refit).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refit);
    document.addEventListener('theme:changed', refit);
    [400, 1500].forEach(ms => setTimeout(() => requestAnimationFrame(fit), ms));
  }

  /* =====================================================================
   * 9. START
   * ===================================================================== */
  function boot() {
    clearTimeout(window.__deskFailsafe);
    document.body.append(layer, store);
    buildTaskbar();
    initPanel();
    initTiling();

    /* Park Resume/Portfolio off-page; nothing opens on first load.
       (They stay in the DOM, so content is still there for crawlers.) */
    Object.values(APPS).forEach(a => {
      const node = a.adopt && document.querySelector(a.adopt);
      if (node) store.appendChild(node);
    });

    refreshTaskbar();
    initHeroApplet();
    initAbout();
    initHeroReserve();
    initStartPanel();
    initNotchApplets();
    initRightColumn();
    desktopMode = !isMobile();
    const h = location.hash;                       // shareable deep links: /#resume, /#portfolio
    if (h === '#resume' || h === '#portfolio') openWindow(h.slice(1));

    /* First load: wallpaper alone for a moment, then hero + widgets fade in (no window opens by itself).
       A deep-linked window keeps the focus. */
    /* First load: no boot screen and no wallpaper pause. The desktop shows at once (best LCP).
       The boot sequence still plays on Restart. A deep-linked window keeps the focus. */
    document.documentElement.classList.remove('boot-on', 'boot-ui-in');
    revealDesktop(true);
    document.dispatchEvent(new CustomEvent('desktop:welcome'));
    document.dispatchEvent(new CustomEvent('desktop:booted'));
  }

  /* Embed a project page inside any element (used by the Zen-style Portfolio tabs).
     Same iframe, embed CSS, theme sync and screenshot handling as a project window. */
  function embedFrame(container, url, title) {
    const pseudo = { id: 'embed:' + url, def: { title: title || 'Project' }, body: container, el: container, frame: null };
    mountFrame(pseudo, url);
    return pseudo.frame;
  }

  window.WindowManager = { adopt: adoptWindow, retile, minimizeAll: () => wins.forEach(w => minimize(w)), open: openWindow, close: id => wins.has(id) && closeWindow(wins.get(id)), windows: wins, embed: embedFrame };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

/* ===== ink-diffusion theme transition (same as ink-transition.js; guarded, safe if both are loaded) ===== */
/*!
 * ink-transition.js: ink-in-water theme switch (~1.8 s), desktop + phone layouts. No hard edges, no solid colour.
 *
 * How it works
 *  - A click on any [data-theme-choice] (desktop dots, panel menu, Android Theme tile) is intercepted in the capture
 *    phase and re-dispatched inside document.startViewTransition(). The page's own handler (main.js) runs
 *    unchanged and the browser snapshots the OLD and NEW theme of the whole viewport (windows, widgets, panels,
 *    nav, backgrounds, same-origin project iframes).
 *  - The NEW snapshot is revealed through a SOFT ALPHA FIELD, so the new theme simply thickens out of the old one
 *    like dye spreading in water: several drops, each a translucent cloud whose density falls off gradually
 *    (and gets more diffuse as it spreads), irregular lobes and tendrils, small droplets running ahead of the
 *    front, and the whole field slowly swirled by a flow warp. Clouds merge smoothly where they meet.
 *  - The field is pre-rendered once as a low-res sprite sheet (one frame per ~20 ms) and played with a stepped
 *    mask-position animation, so there is no per-frame JS or style work while it plays.
 *
 * Behaviour
 *  - Pointer events pass through during the animation (the live page underneath is already in the new theme).
 *  - prefers-reduced-motion, hidden tabs and browsers without View Transitions: instant switch, nothing breaks.
 *  - Phones (<= 768px) and low-core devices render a smaller sprite and fewer drops, same 1.8 s.
 *  - Sound: the ONE sound of the theme toggle (the theme notification is silent). Low, mellow lofi / Ghibli felt-piano in
 *    the same register and key as the notifications: a soft note for every ink drop, a slow C-E-G-B phrase, a warm pad.
 *    The notification panel's speaker button mutes it as well.
 *    Mute with InkTheme.setSound(false) or localStorage.setItem('ink-mute','1').
 *  - Console: InkTheme.why() (what could block it), InkTheme.test() (play it),
 *    localStorage.setItem('ink-force','1') (ignore reduced-motion while testing).
 *  - Programmatic: InkTheme.run(() => root.setAttribute('data-theme', 'nordfrost'), { x, y })
 */
(() => {
  'use strict';
  if (window.__inkTheme) return;

  const root = document.documentElement;
  const DUR = 1800;
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const sstep = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
  const supports = typeof document.startViewTransition === 'function';
  const forced = () => { try { return localStorage.getItem('ink-force') === '1'; } catch (e) { return false; } };
  const reduce = () => !forced() && !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ───────── css (only active while html.ink-switching is set) ───────── */
  const css = document.createElement('style');
  css.id = 'ink-transition-css';
  css.textContent = `
html.ink-switching *,html.ink-switching *::before,html.ink-switching *::after{transition:none!important}
html.ink-switching::view-transition{pointer-events:none}
html.ink-switching::view-transition-group(root),
html.ink-switching::view-transition-image-pair(root),
html.ink-switching::view-transition-old(root),
html.ink-switching::view-transition-new(root){animation:none;mix-blend-mode:normal}`;
  (document.head || root).appendChild(css);

  /* ───────── plan: where the drops fall and how each one behaves ───────── */
  function rng(a) {   // mulberry32
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function makePlan(W, H, ox, oy, lite) {
    const R = rng((Math.random() * 4294967296) >>> 0);
    const nDrops = lite ? 4 : 6;
    const minDim = Math.min(W, H);

    /* the tap/click point first, the rest scattered with a minimum spacing */
    const centres = [[clamp(ox, 0, W), clamp(oy, 0, H)]];
    for (let g = 0; centres.length < nDrops && g < 80; g++) {
      const x = W * (0.08 + 0.84 * R()), y = H * (0.08 + 0.84 * R());
      if (centres.every(c => Math.hypot(c[0] - x, c[1] - y) > minDim * 0.34)) centres.push([x, y]);
    }

    const drops = centres.map(([x, y], i) => {
      const far = Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y));
      const primary = i === 0;
      const harm = [];
      for (let k = 2; k <= 8; k++) harm.push({ k, a: 1 / Math.pow(k, 0.8), ph: R() * TAU, w: (R() * 2 - 1) * 2.2 });
      const tend = [];
      for (let j = 0; j < 5; j++) tend.push({ th: R() * TAU, w: 0.12 + 0.2 * R(), h: 0.25 + 0.45 * R(), drift: (R() * 2 - 1) * 0.5, start: 0.1 + 0.3 * R() });
      return {
        x, y, harm, tend,
        sat: { ang: R() * TAU, lead: 0.2 + 0.25 * R(), size: 0.07 + 0.08 * R(), start: 0.05 + 0.4 * R(), ph: R() * TAU },
        delay: primary ? 0 : 0.07 + 0.3 * R(),
        rmax: far * (primary ? 1.25 : 0.6 + 0.45 * R())
      };
    });
    return {
      drops, W, H, minDim,
      ph: [R() * TAU, R() * TAU, R() * TAU, R() * TAU]       // flow-warp phases
    };
  }

  /* radius multiplier of a drop's outline at angle th (drop progress p, global time t) */
  function edge(d, th, p, t) {
    let n = 0;
    for (const h of d.harm) n += h.a * Math.sin(h.k * th + h.ph + h.w * t);
    n /= 1.6;
    let b = 0;
    for (const tn of d.tend) {
      let a = th - (tn.th + tn.drift * t);
      a = Math.atan2(Math.sin(a), Math.cos(a));
      b += tn.h * Math.exp(-(a * a) / (tn.w * tn.w)) * sstep(tn.start, tn.start + 0.5, p);
    }
    return 1 + (0.12 + 0.26 * sstep(0, 1, p)) * n + b;
  }

  const NA = 128;                     // angular lookup resolution per cloud
  function cloud(x, y, L, w, den) {
    let lo = 1e9, hi = 0;
    for (let i = 0; i < NA; i++) { if (L[i] < lo) lo = L[i]; if (L[i] > hi) hi = L[i]; }
    const inner = lo * 0.2, outer = hi + w;     // inside 20% of the radius the dye is at full density
    return { x, y, L, w, den, inner2: inner > 0 ? inner * inner : -1, outer2: outer * outer };
  }

  /* the clouds (drops + their droplet) at time t: centre, radius per angle, softness */
  function cloudsAt(plan, t) {
    const out = [];
    const boost = 1 + 2.4 * Math.pow(clamp((t - 0.66) / 0.34), 2);
    for (const d of plan.drops) {
      const p = clamp((t - d.delay) / (1 - d.delay));
      const R = d.rmax * Math.pow(sstep(0, 1, p), 0.7) * boost;
      if (R < 0.5) continue;
      const L = new Float32Array(NA + 1);
      for (let i = 0; i < NA; i++) L[i] = R * edge(d, TAU * i / NA, p, t);
      L[NA] = L[0];
      const w = R * (0.1 + 0.2 * p) + plan.minDim * 0.012;       // the older the cloud, the more diffuse its rim
      out.push(cloud(d.x, d.y, L, w, 0.6 + 0.4 * sstep(0, 1, p)));   // dye starts thin and thickens

      const s = d.sat, ps = clamp((p - s.start) / (1 - s.start));
      const sr = s.size * R * sstep(0, 0.45, ps) * (1 - 0.6 * sstep(0.6, 1, ps));
      if (sr > 0.5) {
        const dist = R * edge(d, s.ang, p, t) * (1 + s.lead * (1 - ps));
        const SL = new Float32Array(NA + 1);
        for (let i = 0; i < NA; i++) { const th = TAU * i / NA; SL[i] = sr * (1 + 0.16 * Math.sin(2 * th + s.ph + 3 * t) + 0.09 * Math.sin(3 * th + 2 * s.ph)); }
        SL[NA] = SL[0];
        out.push(cloud(d.x + dist * Math.cos(s.ang), d.y + dist * Math.sin(s.ang), SL, sr * 0.3 + plan.minDim * 0.006, 0.55));
      }
    }
    return out;
  }

  /* ───────── sprite: one low-res alpha frame per time step, stacked vertically ───────── */
  function buildSprite(plan, wF, hF, K) {
    const { W, H, minDim } = plan;
    const sx = W / wF, sy = H / hF, invTAU = 1 / TAU;
    const data = new Uint8ClampedArray(wF * hF * K * 4);
    const rowDX = new Float32Array(hF), colDY = new Float32Array(wF);
    const k1 = TAU / (minDim * 0.62), k2 = TAU / (minDim * 0.8), k3 = TAU / (minDim * 0.27), k4 = TAU / (minDim * 0.33);

    for (let k = 0; k < K; k++) {
      const t = k / (K - 1);
      const clouds = cloudsAt(plan, t), nc = clouds.length;
      const floor = sstep(0.9, 1, t);                              // everything is revealed by t = 1
      const A1 = minDim * (0.018 + 0.05 * t), A2 = A1 * 0.45, ph = t * 2.4;
      const p0 = plan.ph[0], p1 = plan.ph[1], p2 = plan.ph[2], p3 = plan.ph[3];
      let o = k * hF * wF * 4 + 3;
      /* the warp is separable: x-shift depends only on the row, y-shift only on the column */
      for (let y = 0; y < hF; y++) { const py = (y + 0.5) * sy; rowDX[y] = A1 * Math.sin(py * k1 + ph + p0) + A2 * Math.sin(py * k3 - ph * 1.3 + p2); }
      for (let x = 0; x < wF; x++) { const px = (x + 0.5) * sx; colDY[x] = A1 * Math.sin(px * k2 - ph * 0.8 + p1) + A2 * Math.sin(px * k4 + ph * 1.1 + p3); }

      for (let y = 0; y < hF; y++) {
        const py = (y + 0.5) * sy;
        for (let x = 0; x < wF; x++, o += 4) {
          const px = (x + 0.5) * sx;
          /* flow warp: swirls the field like currents in the water */
          const wx = px + rowDX[y], wy = py + colDY[x];
          let keep = 1;
          for (let c = 0; c < nc; c++) {
            const b = clouds[c];
            const dx = wx - b.x, dy = wy - b.y, d2 = dx * dx + dy * dy;
            if (d2 > b.outer2) continue;
            let a;
            if (d2 < b.inner2) a = b.den;
            else {
              const d = Math.sqrt(d2);
              let u = Math.atan2(dy, dx); if (u < 0) u += TAU;
              u *= invTAU * NA;
              const i = u | 0, fr = u - i;
              const r = b.L[i] * (1 - fr) + b.L[i + 1] * fr;
              a = b.den * (1 - sstep(r * 0.2, r + b.w, d));          // dense core fading smoothly outward: no outline anywhere
            }
            keep *= 1 - a;
          }
          let a = 1 - keep; if (floor > a) a = floor;
          data[o] = a * 255 + 0.5;
        }
      }
    }
    return data;
  }

  async function makeMask(plan, lite) {
    const L = lite ? 96 : 112;                                     // long side of one frame, in texels
    const wF = plan.W >= plan.H ? L : Math.max(8, Math.round(L * plan.W / plan.H));
    const hF = plan.W >= plan.H ? Math.max(8, Math.round(L * plan.H / plan.W)) : L;
    const K = Math.max(12, Math.min(lite ? 30 : 40, Math.floor(4000 / hF)));   // keep the sprite under GPU texture limits
    const data = buildSprite(plan, wF, hF, K);
    const cv = document.createElement('canvas');
    cv.width = wF; cv.height = hF * K;
    cv.getContext('2d').putImageData(new ImageData(data, wF, hF * K), 0, 0);
    const url = cv.toDataURL('image/png');
    const img = new Image(); img.src = url;
    try { await img.decode(); } catch (e) { /* the browser will decode it when used */ }
    return { url, K };
  }


  /* ───────── sound: Web Audio, timed to the same plan that draws the ink ───────── */
  let actx = null, master = null, noiseBuf = null, hushUntil = 0;
  const soundOn = () => { try { return localStorage.getItem('ink-mute') !== '1' && localStorage.getItem('notif-sound') !== 'off'; } catch (e) { return true; } };   // the notification panel's speaker button mutes this too
  const hush = ms => { hushUntil = performance.now() + ms; };
  const hushed = () => performance.now() < hushUntil;

  function audio() {                    // call from a user gesture so the context is allowed to start
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
      master = actx.createGain(); master.gain.value = 0.6;
      const comp = actx.createDynamicsCompressor();
      master.connect(comp); comp.connect(actx.destination);
    }
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  }

  /* While the ink plays, the page's old theme sound (notifications.js) is silenced: <audio> play() is skipped and
     Web Audio graphs from other contexts are routed into a muted gain instead of the speakers. */
  try {
    const mediaPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (hushed() && this instanceof HTMLAudioElement) return Promise.resolve();
      return mediaPlay.apply(this, arguments);
    };
    const nodeConnect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest) {
      if (hushed() && actx && dest instanceof AudioDestinationNode && dest.context !== actx) {
        const mute = dest.context.createGain(); mute.gain.value = 0;
        nodeConnect.call(mute, dest);
        nodeConnect.call(this, mute);
        return dest;
      }
      return nodeConnect.apply(this, arguments);
    };
  } catch (e) { /* no Web Audio: nothing to silence */ }

  function playInk(plan, key) {
    const c = actx;
    if (!c || c.state !== 'running') return;
    const t0 = c.currentTime + 0.02;
    let h = 0; for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const base = 392 * [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3][h % 5];      // pentatonic root, one per theme
    const deg = [1, 1.5, 2, 1.25, 1.667, 2.5];
    const pan = x => {
      if (!c.createStereoPanner) return null;
      const p = c.createStereoPanner(); p.pan.value = clamp(x / plan.W * 2 - 1, -1, 1) * 0.7; return p;
    };
    const out = (node, x) => { const p = x == null ? null : pan(x); if (p) { node.connect(p); p.connect(master); } else node.connect(master); };

    /* Theme-toggle sound, one voice only: a slow, sparse lofi / Ghibli felt-piano phrase. Four soft notes
       (C pentatonic, 260-440 Hz, one octave low), each given room to ring and fade before the next lands, so
       nothing stacks on top of anything else. Dark low-pass, slow attack, long tail, gentle tape wobble, and a
       quiet low pad underneath. The theme notification itself is silent (see notifications.js). */
    const PENT = [261.63, 293.66, 329.63, 392, 440];
    const PHRASES = [[0, 2, 3, 2], [0, 3, 2, 4], [1, 2, 4, 3]];
    const phrase = PHRASES[h % PHRASES.length];
    const keys = (when, f, dur, vol, x) => {
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 850; lp.Q.value = 0.4;
      const lfo = c.createOscillator(), lfoG = c.createGain();          // tape wobble
      lfo.frequency.value = 0.7; lfoG.gain.value = 7; lfo.connect(lfoG);
      lfo.start(when); lfo.stop(when + dur + 0.05);
      [[1, 1, 0], [2, 0.08, 0], [1, 0.45, 5]].forEach(([m, v, cents], k) => {
        const o = c.createOscillator(), a = c.createGain();
        o.type = 'sine'; o.frequency.value = f * m; o.detune.value = cents;
        lfoG.connect(o.detune);
        a.gain.setValueAtTime(0.0001, when);
        a.gain.exponentialRampToValueAtTime(vol * v, when + 0.07);          // soft attack, no pluck
        a.gain.exponentialRampToValueAtTime(0.0001, when + dur / (1 + k * 0.25));
        o.connect(a); a.connect(lp);
        o.start(when); o.stop(when + dur + 0.05);
      });
      out(lp, x);
    };
    phrase.forEach((n, i) => keys(t0 + 0.1 + i * 0.42, PENT[n], 1.5, i === 2 ? 0.07 : 0.085, plan.W * (0.35 + 0.3 * (i / 3))));

    [130.81, 196].forEach(f => {                                           // warm low pad
      const o = c.createOscillator(), og = c.createGain(), lp = c.createBiquadFilter();
      o.type = 'triangle'; o.frequency.value = f;
      lp.type = 'lowpass'; lp.frequency.value = 450;
      og.gain.setValueAtTime(0.0001, t0);
      og.gain.exponentialRampToValueAtTime(0.022, t0 + 0.7);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2);
      o.connect(lp); lp.connect(og); out(og);
      o.start(t0); o.stop(t0 + 2.25);
    });
  }

  /* ───────── runner ───────── */
  let current = null;
  const post = [];   // callbacks queued with InkTheme.queue(): they run inside the transition, right after the theme is applied
  const flush = () => { while (post.length) { try { post.shift()(); } catch (e) { console.warn('[ink] queued callback failed', e); } } };

  function watchTheme() {   // resolves when data-theme changes, or after 120 ms (async theme code)
    return new Promise(res => {
      const mo = new MutationObserver(() => { mo.disconnect(); clearTimeout(tm); res(); });
      mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      const tm = setTimeout(() => { mo.disconnect(); res(); }, 120);
    });
  }

  function run(apply, origin) {
    if (!supports || reduce() || document.hidden) { apply(); flush(); return Promise.resolve(); }

    const W = innerWidth, H = innerHeight;
    const lite = matchMedia('(max-width:768px)').matches || ((navigator.hardwareConcurrency || 8) <= 4);
    const ox = origin && isFinite(origin.x) ? origin.x : W / 2;
    const oy = origin && isFinite(origin.y) ? origin.y : H / 2;

    let mask = null, st = null, plan = null, key = '';
    const sound = soundOn();
    if (sound) { audio(); hush(DUR + 800); }   // silences any other theme-toggle sound (other scripts, cached files) while the ink plays
    root.classList.add('ink-switching');
    const vt = document.startViewTransition(async () => {
      const w = watchTheme();
      apply();
      await w;
      flush();                                  // e.g. close the Android shade so it vanishes behind the ink
      try {
        plan = makePlan(W, H, ox, oy, lite);
        key = root.getAttribute('data-theme') || '';
        mask = await makeMask(plan, lite);
        const u = 'url("' + mask.url + '")', sz = '100% ' + mask.K * 100 + '%';
        st = document.createElement('style');
        /* frame 0 is empty, so the new theme is hidden until the animation starts: no flash */
        st.textContent = 'html.ink-switching::view-transition-new(root){-webkit-mask-image:' + u + ';mask-image:' + u +
          ';-webkit-mask-size:' + sz + ';mask-size:' + sz + ';-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat' +
          ';-webkit-mask-position:0% 0%;mask-position:0% 0%}';
        document.head.appendChild(st);
      } catch (e) { mask = null; console.warn('[ink] mask failed, switching instantly', e); }
    });
    current = vt;

    vt.ready.then(() => {
      if (!mask) return;
      if (sound) { try { playInk(plan, key); } catch (e) { console.warn('[ink] sound failed', e); } }
      /* stepped through the sprite: K frames, each held for DUR / K ms; stays on the last (fully revealed) frame */
      root.animate(
        [{ maskPosition: '0% 0%', webkitMaskPosition: '0% 0%' }, { maskPosition: '0% 100%', webkitMaskPosition: '0% 100%' }],
        { duration: DUR, easing: 'steps(' + mask.K + ', jump-none)', fill: 'forwards', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => { /* skipped by a newer transition */ });

    vt.updateCallbackDone.catch(() => {});
    return vt.finished.catch(() => {}).then(() => {
      if (st) st.remove();
      if (current === vt) { current = null; root.classList.remove('ink-switching'); }
    });
  }

  /* ───────── hook: theme dots (desktop panel, dots, Android tile) ───────── */
  let bypass = false, lp = { x: 0, y: 0, t: -1e9 };
  addEventListener('pointerdown', e => { lp = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { capture: true, passive: true });

  document.addEventListener('click', e => {
    if (bypass) return;
    const el = e.target && e.target.closest && e.target.closest('[data-theme-choice]');
    if (!el) return;
    if (!supports || reduce()) {
      console.info('[ink] not animating:', !supports ? 'View Transitions API unsupported in this browser' : 'prefers-reduced-motion is on (run localStorage.setItem("ink-force","1") to override)');
      return;
    }
    if (el.getAttribute('data-theme-choice') === (root.getAttribute('data-theme') || 'everforest')) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    let x, y;
    if (e.clientX || e.clientY) { x = e.clientX; y = e.clientY; }                       // real click / tap
    else if (performance.now() - lp.t < 2000) { x = lp.x; y = lp.y; }                  // synthetic .click() (Android tile)
    else {
      const r = el.getBoundingClientRect();
      if (r.width || r.height) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
      else { x = innerWidth / 2; y = innerHeight / 2; }
    }

    run(() => {
      bypass = true;
      try {
        el.dispatchEvent(new MouseEvent('click', {
          bubbles: true, cancelable: true, composed: true, view: window,
          clientX: e.clientX, clientY: e.clientY, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey
        }));
      } finally { bypass = false; }
    }, { x, y });
  }, true);

  /* console helpers */
  const why = () => {
    const r = {
      loaded: true,
      viewTransitionsSupported: supports,
      reducedMotionBlocking: reduce(),
      forcedOverride: forced(),
      soundOn: soundOn(),
      audioContext: actx ? actx.state : 'not created yet',
      tabHidden: document.hidden,
      themeDotsFound: document.querySelectorAll('[data-theme-choice]').length,
      currentTheme: root.getAttribute('data-theme')
    };
    console.table(r);
    return r;
  };
  const test = name => {
    if (!name) {
      const d = [...document.querySelectorAll('[data-theme-choice]')].map(n => n.getAttribute('data-theme-choice'));
      name = d.find(n => n !== root.getAttribute('data-theme')) || 'nordfrost';
    }
    return run(() => root.setAttribute('data-theme', name), { x: innerWidth / 2, y: innerHeight / 2 });
  };

  /* InkTheme.queue(fn): run fn together with the theme change; it lands inside the transition when one is playing
     (check InkTheme.active() right after triggering the switch to know whether to queue or just call fn) */
  const active = () => root.classList.contains('ink-switching');
  const queue = fn => { post.push(fn); };

  const setSound = on => { try { localStorage.setItem('ink-mute', on ? '0' : '1'); } catch (e) { /* ignore */ } };

  window.__inkTheme = window.InkTheme = { run, queue, active, setSound, why, test, _plan: makePlan, _sprite: buildSprite, _audio: audio, _play: playInk };
})();
;/* Desktop app window refinement: drag feedback, project page theming */
(() => {
  const root = document.documentElement;
  const mq = matchMedia('(max-width: 768px), (hover: none) and (pointer: coarse) and (orientation: portrait) and (max-width: 1100px), (hover: none) and (pointer: coarse) and (max-height: 500px)');

  /* project iframes: parent theme colours (rules live in inspector.css) */
  function skin(frame) {
    try {
      const d = frame.contentDocument, h = d.documentElement, cs = getComputedStyle(root);
      ['--ui', '--default-color', '--accent-color'].forEach(v => h.style.setProperty(v, cs.getPropertyValue(v)));
      h.classList.add('ref-desk');                    // same surfaces, cards and active state on desktop and Android
      h.classList.toggle('ref-droid', mq.matches);    // Android: icon-only category row + swipe (inspector.css / inspector.js)
    } catch (e) { /* cross-origin page */ }
  }
  const skinAll = () => document.querySelectorAll('.wm-window[data-wm-app^="project:"] iframe').forEach(skin);

  window.refSkin = skin;                             // mountFrame calls it early, so a page never flashes the old layout
  const seen = new WeakSet();
  function scan() {
    document.querySelectorAll('.jpt-win, .qm-window').forEach(win => {
      if (mq.matches) return;
      if (win.classList.contains('qm-window') && !seen.has(win) && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        win.animate([{ opacity: 0, scale: '.92' }, { opacity: 1, scale: '1' }], { duration: 400, easing: 'cubic-bezier(.05,.7,.1,1)' });
      seen.add(win);
    });
    document.querySelectorAll('.wm-window[data-wm-app^="project:"] iframe').forEach(f => {
      if (seen.has(f)) return;
      seen.add(f); f.addEventListener('load', () => skin(f)); skin(f);
    });
  }

  function mode() {
    root.classList.toggle('ref-desk', !mq.matches);
    skinAll(); scan();
  }
  mq.addEventListener('change', mode);
  let queued = 0;
  new MutationObserver(() => { queued ||= requestAnimationFrame(() => { queued = 0; scan(); }); }).observe(document.body, { childList: true, subtree: true });
  new MutationObserver(skinAll).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  addEventListener('pointerdown', e => {
    const bar = e.target.closest?.('.wm-titlebar, .qm-titlebar');
    if (!bar || mq.matches || e.target.closest('button')) return;
    const win = bar.closest('.wm-window:not(.is-maximized), .qm-window');
    if (!win) return;
    win.classList.add('ref-drag');
    const end = () => { win.classList.remove('ref-drag'); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }, true);
  mode();
})();
