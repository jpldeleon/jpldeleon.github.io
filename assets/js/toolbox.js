/*!
 * toolbox.js: the tools catalog, styled after the Linux Mint Update Manager.
 *   desktop -> a compact taskbar applet: an icon beside the theme button opens a popover above the taskbar
 *   icons   -> Font Awesome (brand icon where one exists, a look-alike solid icon otherwise; t.i / t.f)
 *   phone   -> a bubble sheet (lineageos.js / adrBubbles), opened from the icon in the notification shade
 * Public API (unchanged): window.ToolboxManager = { open, close, toggle, tools }
 * Any element with [data-toolbox-open] opens it.
 */
(() => {
  'use strict';

  const TOOLS = [
    {name:'Google Search Console',cat:'SEO & Analytics',desc:'Search performance and indexing insights; reporting workflows are still developing.',level:'Developing',ic:['fa-brands fa-google','fa-solid fa-magnifying-glass-chart','fa-solid fa-magnifying-glass']},
    {name:'Google Analytics 4',cat:'SEO & Analytics',desc:'Hands-on setup and tracking configuration; report building is still developing.',level:'Hands-on setup',ic:['fa-solid fa-chart-simple','fa-solid fa-chart-column','fa-solid fa-chart-bar']},
    {name:'Google Tag Manager',cat:'SEO & Analytics',desc:'Configure tags, triggers and variables for measurement.',level:'Hands-on',ic:['fa-solid fa-tags','fa-solid fa-tag','fa-solid fa-code']},
    {name:'Screaming Frog SEO Spider',cat:'SEO & Analytics',desc:'Website crawling, technical SEO analysis and crawl-based reporting.',level:'Hands-on',ic:['fa-solid fa-frog','fa-solid fa-spider','fa-solid fa-bug']},
    {name:'Ahrefs',cat:'SEO & Analytics',desc:'Backlink analysis, domain metrics, keyword and competitor research.',level:'Used',ic:['fa-solid fa-link','fa-solid fa-share-nodes','fa-solid fa-chart-line']},
    {name:'SEMrush',cat:'SEO & Analytics',desc:'SEO research workflows including keywords, backlinks and competitors.',level:'Used',ic:['fa-solid fa-magnifying-glass-chart','fa-solid fa-chart-line','fa-solid fa-magnifying-glass']},
    {name:'Moz',cat:'SEO & Analytics',desc:'SEO research using domain metrics, backlink and keyword analysis.',level:'Used',ic:['fa-solid fa-arrow-trend-up','fa-solid fa-chart-line','fa-solid fa-signal']},
    {name:'RustySEO',cat:'SEO & Analytics',desc:'SEO analysis and research workflows.',level:'Used',ic:['fa-brands fa-rust','fa-solid fa-screwdriver-wrench','fa-solid fa-wrench']},
    {name:'Sitebulb',cat:'SEO & Analytics',desc:'Familiar with its website auditing and visualization workflows.',level:'Familiar',ic:['fa-solid fa-sitemap','fa-solid fa-diagram-project','fa-solid fa-network-wired']},
    {name:'Google Keyword Planner',cat:'SEO & Analytics',desc:'Keyword discovery and search-demand research.',level:'Used',ic:['fa-solid fa-key','fa-solid fa-lightbulb','fa-solid fa-magnifying-glass']},
    {name:'Looker Studio',cat:'SEO & Analytics',desc:'Dashboard and reporting fundamentals covered in training; no hands-on reporting project yet.',level:'Training',ic:['fa-solid fa-chart-pie','fa-solid fa-chart-area','fa-solid fa-chart-bar']},
    {name:'PageSpeed Insights',cat:'SEO & Analytics',desc:'Page performance insights and Core Web Vitals checks.',level:'Used',ic:['fa-solid fa-gauge-high','fa-solid fa-gauge','fa-solid fa-bolt']},
    {name:'GTmetrix',cat:'SEO & Analytics',desc:'Performance testing and page-load diagnostics.',level:'Used',ic:['fa-solid fa-stopwatch','fa-solid fa-gauge-simple','fa-solid fa-clock']},
    {name:'Rich Results Test',cat:'SEO & Analytics',desc:'Validate structured data eligibility and markup issues.',level:'Used',ic:['fa-solid fa-star','fa-solid fa-award','fa-solid fa-circle-check']},
    {name:'Schema Markup Validator',cat:'SEO & Analytics',desc:'Inspect and validate schema markup.',level:'Used',ic:['fa-solid fa-file-code','fa-solid fa-code','fa-solid fa-sitemap']},
    {name:'WordPress',cat:'Web Development & CMS',desc:'Website development, customization and CMS management.',level:'Hands-on',ic:['fa-brands fa-wordpress','fa-brands fa-wordpress-simple','fa-solid fa-globe']},
    {name:'LocalWP',cat:'Web Development & CMS',desc:'Local WordPress development and testing environments.',level:'Hands-on',ic:['fa-solid fa-laptop-code','fa-solid fa-server','fa-solid fa-desktop']},
    {name:'Elementor',cat:'Web Development & CMS',desc:'WordPress page building and layout customization.',level:'Used',ic:['fa-brands fa-elementor','fa-solid fa-pen-ruler','fa-solid fa-table-cells-large']},
    {name:'Yoast SEO',cat:'Web Development & CMS',desc:'WordPress SEO configuration and on-page optimization.',level:'Used',ic:['fa-brands fa-yoast','fa-solid fa-traffic-light','fa-solid fa-circle-check']},
    {name:'Rank Math',cat:'Web Development & CMS',desc:'Preferred WordPress SEO plugin for on-page optimization and configuration.',level:'Preferred',ic:['fa-solid fa-ranking-star','fa-solid fa-trophy','fa-solid fa-medal']},
    {name:'HTML, CSS & JavaScript',cat:'Web Development & CMS',desc:'Modify, troubleshoot and adapt code, with AI assistance for more complex implementations.',level:'Developing',ic:['fa-brands fa-html5','fa-brands fa-css3-alt','fa-solid fa-code']},
    {name:'Git & GitHub',cat:'Web Development & CMS',desc:'Version control, repositories and collaboration workflows.',level:'Used',ic:['fa-brands fa-github','fa-brands fa-git-alt','fa-solid fa-code-branch']},
    {name:'GitHub Pages',cat:'Web Development & CMS',desc:'Publish and host static websites.',level:'Used',ic:['fa-brands fa-github-alt','fa-solid fa-globe','fa-solid fa-file-code']},
    {name:'Render',cat:'Web Development & CMS',desc:'Deploy and host web applications.',level:'Used',ic:['fa-solid fa-cloud-arrow-up','fa-solid fa-cloud','fa-solid fa-server']},
    {name:'ChatGPT',cat:'AI & AI-assisted Workflow',desc:'Content writing, prompt engineering, research, brainstorming and coding assistance.',level:'Used',ic:['fa-brands fa-openai','fa-solid fa-comment-dots','fa-solid fa-robot']},
    {name:'Gemini',cat:'AI & AI-assisted Workflow',desc:'Content writing, prompt engineering, research, brainstorming and coding assistance.',level:'Used',ic:['fa-solid fa-wand-magic-sparkles','fa-solid fa-star','fa-brands fa-google']},
    {name:'Claude',cat:'AI & AI-assisted Workflow',desc:'AI-assisted project work, research, writing and development support.',level:'Used',ic:['fa-solid fa-asterisk','fa-solid fa-star-of-life','fa-solid fa-sun']},
    {name:'Claude Code',cat:'AI & AI-assisted Workflow',desc:'AI-assisted website development, code implementation, debugging and project work.',level:'Used',ic:['fa-solid fa-terminal','fa-solid fa-code','fa-solid fa-laptop-code']},
    {name:'Photoshop',cat:'Creative & Media',desc:'Photo editing and image manipulation for personal projects.',level:'Personal projects',ic:['fa-solid fa-image','fa-solid fa-paintbrush','fa-solid fa-camera']},
    {name:'DaVinci Resolve',cat:'Creative & Media',desc:'Video editing and creative media projects.',level:'Personal projects',ic:['fa-solid fa-film','fa-solid fa-clapperboard','fa-solid fa-video']},
    {name:'Canva',cat:'Creative & Media',desc:'Graphic design and visual content for personal projects.',level:'Personal projects',ic:['fa-solid fa-palette','fa-solid fa-pen-ruler','fa-solid fa-paintbrush']},
    {name:'CapCut',cat:'Creative & Media',desc:'Video editing for personal projects.',level:'Personal projects',ic:['fa-solid fa-scissors','fa-solid fa-video','fa-solid fa-film']},
    {name:'Lightroom',cat:'Creative & Media',desc:'Photo processing and editing for personal projects.',level:'Personal projects',ic:['fa-solid fa-sliders','fa-solid fa-camera-retro','fa-solid fa-image']}
  ];
  /* derived, so a category can never exist in TOOLS without showing up in the UI
     (the old list left "Creative & Media" out) */
  const CATS = [...new Set(TOOLS.map(t => t.cat))];
  const SHORT = {'SEO & Analytics':'SEO','Web Development & CMS':'Web & CMS','AI & AI-assisted Workflow':'AI','Creative & Media':'Creative'};
  const ICONS = {'':'fa-border-all','SEO & Analytics':'fa-magnifying-glass-chart','Web Development & CMS':'fa-code','AI & AI-assisted Workflow':'fa-robot','Creative & Media':'fa-palette'};   // phone category row
  const ORDER = new Map(TOOLS.map((t, i) => [t, i]));

  /* same query as lineageos.min.css / lineageos.js ("ANDROID MODE") */
  const PHONE = window.matchMedia('(max-width:768px),(hover:none) and (pointer:coarse) and (orientation:portrait) and (max-width:1100px),(hover:none) and (pointer:coarse) and (max-height:500px)');
  const SHEET_ID = 'toolbox';

  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  /* ───────── shared state + helpers ───────── */
  const state = {cat:'', q:'', sel:null};

  function visible() {
    const q = state.q.trim().toLowerCase();
    return TOOLS.filter(t => (!state.cat || t.cat === state.cat) &&
      (!q || (t.name + ' ' + t.desc + ' ' + t.level + ' ' + t.cat).toLowerCase().includes(q)));
  }

  /* Font Awesome logo. t.ic lists three icons: the best match, a close one, a generic one. checkIcons() walks down the
     list when an icon is not in the loaded Font Awesome (an unknown class draws nothing, width 0), and ends on a plain
     diamond. Icons that are not on screen yet (a sheet that is still being built) are left for the next check. */
  function logo(t, size) {
    const s = el('span', 'um-logo' + (size ? ' ' + size : '')), i = el('i', t.ic[0]);
    i.setAttribute('aria-hidden', 'true'); i.dataset.fb = t.ic.slice(1).join('|');
    s.append(i);
    return s;
  }
  function checkIcons(root) {
    root.querySelectorAll('i[data-fb]').forEach(i => {
      if (!i.getClientRects().length) return;
      const rest = i.dataset.fb.split('|').filter(Boolean); i.removeAttribute('data-fb');
      while (i.getBoundingClientRect().width === 0 && rest.length) i.className = rest.shift();
      if (i.getBoundingClientRect().width === 0) { i.className = ''; i.textContent = '◈'; }
    });
  }

  /* the details under the list (desktop applet and phone sheet share it) */
  function paintDetail(box) {
    box.textContent = '';
    const t = state.sel;
    box.hidden = !t; box.style.display = t ? '' : 'none';      // the description only exists while a card is selected
    if (!t) return;
    const head = el('div', 'um-dhead'), h = el('h3'), p = el('p');       // logo + name + description; category and level are already on the tabs and the row
    h.textContent = t.name; p.textContent = t.desc;
    head.append(logo(t, 'lg'), h);
    box.append(head, p);
    checkIcons(box);
  }
  function pick(t, rows, box) {
    state.sel = state.sel === t ? null : t;
    rows.forEach((r, k) => r.setAttribute('aria-current', String(k === state.sel)));
    paintDetail(box);
  }

  function dropHeroEntry() {   // the old App Manager button on the hero applet is gone; tidy any wrapper it leaves empty
    document.querySelectorAll('#hero [data-toolbox-open], .hero-sidebar [data-toolbox-open]').forEach(n => {
      let p = n.parentElement; n.remove();
      for (let k = 0; k < 2 && p && !p.matches('#hero, .hero-sidebar, body') && !p.children.length && !p.textContent.trim(); k++) {
        const up = p.parentElement; p.remove(); p = up;
      }
    });
  }

  /* ═════════════ desktop: compact taskbar applet ═════════════ */
  let pop = null, popOpen = false, ui = {};

  function buildPop() {
    pop = el('div', 'um-pop');
    pop.id = 'um-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Update Manager');
    pop.innerHTML =
      '<div class="um-top"><label class="um-find"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>' +
        '<input type="search" placeholder="Search tools" aria-label="Search tools" autocomplete="off" spellcheck="false"></label></div>' +
      '<div class="um-tabs" role="tablist" aria-label="Category"></div>' +
      '<div class="um-list"></div>' +
      '<div class="um-detail" aria-live="polite"></div>';
    document.body.append(pop);
    ui = {find: $('input', pop), tabs: $('.um-tabs', pop), list: $('.um-list', pop), detail: $('.um-detail', pop), rows: new Map()};

    const tab = (cat, label) => { const b = el('button', 'um-tab'); b.type = 'button'; b.dataset.cat = cat; b.setAttribute('role', 'tab'); b.textContent = label; return b; };
    ui.tabs.append(tab('', 'All'));
    CATS.forEach(c => ui.tabs.append(tab(c, SHORT[c] || c)));

    ui.tabs.addEventListener('click', e => { const b = e.target.closest('.um-tab'); if (b) { state.cat = b.dataset.cat; paintPop(); } });
    ui.find.addEventListener('input', () => { state.q = ui.find.value; paintPop(); });
    ui.list.addEventListener('click', e => { const r = e.target.closest('.um-row'); if (r) pick(r._tool, ui.rows, ui.detail); });
    pop.addEventListener('keydown', e => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      const rows = [...ui.list.querySelectorAll('.um-row')]; if (!rows.length) return;
      if (e.target === ui.find && e.key !== 'ArrowDown') return;      // Home/End/Up keep their normal job inside the search box
      e.preventDefault();
      const at = rows.indexOf(document.activeElement);
      const i = e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : at + (e.key === 'ArrowDown' ? 1 : -1);
      if (i < 0) { ui.find.focus(); return; }
      rows[Math.min(rows.length - 1, i)].focus();
    });
  }

  function paintPop() {
    const list = visible();
    ui.list.textContent = ''; ui.rows = new Map();
    ui.tabs.querySelectorAll('.um-tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.cat === state.cat)));
    if (!list.length) {
      state.sel = null;
      const p = el('p', 'um-none');
      p.textContent = state.q.trim() ? 'No tools match “' + state.q.trim() + '”.' : 'Nothing to show here.';
      ui.list.append(p);
    } else if (!list.includes(state.sel)) state.sel = null;
    const grouped = !state.cat && !state.q.trim();     // category headings only in the plain "All" view
    let last = null;
    list.forEach(t => {
      if (grouped && t.cat !== last) { last = t.cat; const g = el('div', 'um-grp'); g.textContent = t.cat; ui.list.append(g); }
      const row = el('button', 'um-row'), nm = el('span', 'um-nm'), chip = el('span', 'um-chip');
      row.type = 'button'; row._tool = t; row.setAttribute('aria-current', String(t === state.sel));
      nm.textContent = t.name; chip.textContent = t.level;
      row.append(logo(t), nm, chip);
      ui.list.append(row); ui.rows.set(t, row);
    });
    checkIcons(ui.list);
    ui.list.scrollTop = 0;
    paintDetail(ui.detail);
  }

  function place() {           // open upward from the bottom notch, aligned with its left end
    const bar = document.getElementById('top-panel'), r = bar ? bar.getBoundingClientRect() : null, w = pop.offsetWidth;
    pop.style.left = Math.max(8, Math.min(r ? r.left : 8, innerWidth - w - 8)) + 'px';
    pop.style.bottom = (r ? Math.max(0, innerHeight - r.top) : 46) + 'px';   // anchored to the notch; bot-notch.css adds the floating gap
  }

  function setExpanded(on) {
    document.querySelectorAll('[data-toolbox-open]').forEach(b => b.setAttribute('aria-expanded', String(on)));
  }

  function openPop() {
    if (!pop) buildPop();
    popOpen = true;
    ui.find.value = state.q; state.sel = null;
    paintPop(); place();
    pop.classList.add('open'); setExpanded(true);
    ui.find.focus({preventScroll: true});
  }

  function closePop(refocus) {
    if (!pop || !popOpen) return;
    popOpen = false;
    pop.classList.remove('open'); setExpanded(false);
    if (refocus) { const a = $('.um-btn'); if (a) a.focus({preventScroll: true}); }
  }

  /* ───────── taskbar launcher: a looping strip of tool logos ─────────
     Each SVG is used as a mask, so it takes the theme's text colour. A logo that fails to load falls back to the
     Font Awesome icon from TOOLS. A third field: 'lum' masks by brightness, for tiles that would otherwise be a solid block. */
  const CDN = 'https://cdn.jsdelivr.net/npm/@thesvg/static@4.1.7/dist/svg/';
  const STRIP = [
    ['Google Search Console','google-search-console/mono'],['Google Analytics','google-analytics/mono'],
    ['Google Tag Manager','google-tag-manager/mono'],['Ahrefs','ahrefs/default'],['SEMrush','semrush/mono'],
    ['Looker Studio','looker/mono'],['PageSpeed Insights','pagespeed-insights/mono'],['Sitebulb',''],
    ['WordPress','wordpress/mono'],['LocalWP','local/mono'],['Elementor','elementor/mono'],['Yoast SEO','yoast/mono'],
    ['HTML, CSS & JavaScript','html5/mono'],['HTML, CSS & JavaScript','css/mono'],['HTML, CSS & JavaScript','javascript/mono'],
    ['Git & GitHub','git/mono'],['Git & GitHub','github/default'],['Render','render/mono'],
    ['ChatGPT','openai-chatgpt/mono'],['Gemini','gemini/default'],['Claude','claude/mono'],['Claude Code','claude-code/mono'],
    ['Photoshop','photoshop/default','lum'],['DaVinci Resolve','davinci-resolve/mono'],['Canva','canva/default','lum'],
    ['CapCut','capcut/mono'],['Lightroom','lightroom/default','lum']
  ];

  function fallback(slots, name) {
    const t = TOOLS.find(x => x.name === name);
    slots.forEach(n => {
      n.className = 'um-mq-i fb';
      const l = logo(t || {ic: ['fa-solid fa-toolbox']});
      n.replaceChildren(l);
      checkIcons(n);
    });
  }

  function marquee() {
    const view = el('span', 'um-mq-view'), track = el('span', 'um-mq-track');
    view.setAttribute('aria-hidden', 'true');
    const sets = [el('span', 'um-mq-set'), el('span', 'um-mq-set')];      // two identical halves: the -50% loop has no seam
    track.append(...sets); view.append(track);
    const jobs = STRIP.map(([name, file, mode]) => {
      const slots = sets.map(set => { const n = el('span', 'um-mq-i' + (mode ? ' ' + mode : '')); set.append(n); return n; });
      return {name, url: file && CDN + file + '.svg', slots};
    });
    return {view, load() {          // after the button is in the page, so icon widths can be measured
      jobs.forEach(j => {
        if (!j.url) return fallback(j.slots, j.name);
        const img = new Image();
        img.crossOrigin = 'anonymous';                                      // same request mode as the mask: one download
        img.onload = () => j.slots.forEach(n => { const u = 'url("' + j.url + '")';
          ['-webkit-mask-image', 'mask-image'].forEach(p => n.style.setProperty(p, n.classList.contains('lum') ? u + ',' + u : u, 'important'));   // the Android theme strips masks   // doubled: lifts faint brightness masks
          n.classList.add('ok'); });
        img.onerror = () => fallback(j.slots, j.name);
        img.src = j.url;
      });
    }};
  }

  /* Android: the same strip sits in the notification shade, above the Notifications heading */
  function mountShade() {
    if ($('.um-adr')) return true;
    const head = $('#adr-shade .adr-nhead');
    if (!head) return false;
    const b = el('button', 'um-mq um-adr'), strip = marquee();
    b.type = 'button';
    b.setAttribute('data-toolbox-open', '');
    b.setAttribute('aria-label', 'Tools');
    b.setAttribute('aria-haspopup', 'dialog');
    b.append(strip.view);
    head.before(b);
    strip.load();
    return true;
  }

  /* the logo strip at the left end of the bottom taskbar */
  function mountButton() {
    dropHeroEntry();
    if (PHONE.matches) return mountShade();
    if ($('.um-btn')) return true;
    const group = $('.top-panel.taskbar .panel-left');
    if (!group) return false;
    const wrap = el('div', 'panel-menu um-menu');
    const b = el('button', 'um-btn um-mq'), strip = marquee();
    b.type = 'button';
    b.setAttribute('data-toolbox-open', '');
    b.setAttribute('aria-label', 'Update Manager');
    b.setAttribute('aria-haspopup', 'dialog');
    b.setAttribute('aria-controls', 'um-pop');
    b.setAttribute('aria-expanded', String(popOpen));
    b.title = 'Update Manager';
    b.append(strip.view);
    wrap.append(b);
    group.prepend(wrap);
    strip.load();
    return true;
  }

  /* ═════════════ phone: bubble sheet ═════════════ */
  let sheet = null, m = {};

  function buildSheet() {
    sheet = el('div', 'um-sheet adr-layer');          /* a <div>: the site's own "section" / "header" rules pad those and left a gap */
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', 'Update Manager');
    sheet.innerHTML =
      '<div class="um-m-bar"><i class="fa-solid fa-toolbox" aria-hidden="true"></i><b>Update Manager</b></div>' +
      '<div class="um-m-body">' +
        '<label class="um-m-find"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>' +
          '<input type="search" placeholder="Search tools" aria-label="Search tools" autocomplete="off" spellcheck="false"></label>' +
        '<div class="um-m-chips" role="tablist" aria-label="Category"></div>' +
        '<div class="um-m-list"></div>' +
        '<div class="um-m-detail" aria-live="polite"></div>' +
      '</div>';

    m = {bar: $('.um-m-bar', sheet), detail: $('.um-m-detail', sheet), list: $('.um-m-list', sheet), chips: $('.um-m-chips', sheet), find: $('input', sheet), rows: new Map()};

    const chip = (cat, label) => { const c = el('button', 'um-m-chip'); c.type = 'button'; c.dataset.cat = cat; c.setAttribute('role', 'tab'); c.setAttribute('aria-label', label); c.title = label;   /* icon only: the name stays for screen readers */
      c.innerHTML = '<i class="fa-solid ' + (ICONS[cat] || 'fa-toolbox') + '" aria-hidden="true"></i>'; return c; };
    m.chips.append(chip('', 'All'));
    CATS.forEach(c => m.chips.append(chip(c, SHORT[c] || c)));

    m.chips.addEventListener('click', e => { const c = e.target.closest('.um-m-chip'); if (c) { state.cat = c.dataset.cat; paintPhone(); } });
    m.find.addEventListener('input', () => { state.q = m.find.value; paintPhone(); });
    swipeCategories($('.um-m-body', sheet));
    m.list.addEventListener('click', e => { const r = e.target.closest('.um-m-row'); if (r) pick(r._tool, m.rows, m.detail); });
  }

  /* swipe left / right over the list: next / previous category, same order as the icons, no wrap-around */
  function swipeCategories(area) {
    let s = null;
    const passive = {passive: true};
    area.addEventListener('touchstart', e => {
      s = e.touches.length === 1 && !e.target.closest('input,.um-m-chips') ? {x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now()} : null;
    }, passive);
    area.addEventListener('touchmove', e => { if (e.touches.length > 1) s = null; }, passive);
    area.addEventListener('touchcancel', () => { s = null; }, passive);
    area.addEventListener('touchend', e => {
      if (!s) return;
      const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y, quick = Date.now() - s.t < 600;
      s = null;
      if (!quick || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const dir = dx < 0 ? 1 : -1, cats = ['', ...CATS], next = cats[cats.indexOf(state.cat) + dir];
      if (next === undefined) return;
      state.cat = next; paintPhone();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        m.list.animate([{transform: 'translateX(' + dir * 48 + 'px)', opacity: .4}, {transform: 'none', opacity: 1}], {duration: 240, easing: 'cubic-bezier(.2,0,0,1)'});
    }, passive);
  }

  function paintPhone() {
    const list = visible();
    m.list.textContent = ''; m.rows = new Map();
    m.chips.querySelectorAll('.um-m-chip').forEach(c => c.setAttribute('aria-selected', String(c.dataset.cat === state.cat)));
    if (!list.length) {
      state.sel = null;
      const p = el('p', 'um-m-empty');
      p.textContent = state.q.trim() ? 'No tools match “' + state.q.trim() + '”.' : 'Nothing to show here.';
      m.list.append(p);
    } else if (!list.includes(state.sel)) state.sel = null;
    list.forEach(t => {
      const b = el('button', 'um-m-row'), n = el('span', 'um-m-nm'), chip = el('span', 'um-chip');
      b.type = 'button'; b._tool = t; b.setAttribute('aria-current', String(t === state.sel));
      n.textContent = t.name; chip.textContent = t.level;
      b.append(logo(t), n, chip);
      m.list.append(b); m.rows.set(t, b);
    });
    checkIcons(m.list);
    m.list.scrollTop = 0;
    paintDetail(m.detail);
  }

  function syncGeometry() {    // same left edge + width as the other bubble sheets, when one exists
    const w = $('.wm-window.adr-sheet');
    if (w && w.offsetWidth > 100) {
      sheet.style.setProperty('--adr-left', w.offsetLeft + 'px');
      sheet.style.setProperty('--adr-w', w.offsetWidth + 'px');
    }
  }

  function openPhone() {
    const bub = window.adrBubbles;
    if (!bub) { document.addEventListener('adr:bubbles', openPhone, {once: true}); return; }   // bubbles not ready yet
    if (bub.has(SHEET_ID)) { bub.open(SHEET_ID); return; }
    buildSheet();
    m.find.value = state.q; state.sel = null; paintPhone();
    document.body.append(sheet);
    syncGeometry();
    bub.add({id: SHEET_ID, el: sheet, kind: 'toolbox', icon: 'fa-solid fa-toolbox', title: 'Update Manager', bar: m.bar, close: closePhone});
    checkIcons(sheet);
  }

  function closePhone() {
    if (!sheet) return;
    if (window.adrBubbles) window.adrBubbles.remove(SHEET_ID);
    sheet.remove(); sheet = null; m = {};
  }

  /* ═════════════ wiring ═════════════ */
  function open() { if (PHONE.matches) openPhone(); else if (!popOpen) openPop(); }
  function close() { closePop(); closePhone(); }
  function toggle() { if (PHONE.matches) openPhone(); else if (popOpen) closePop(); else openPop(); }

  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-toolbox-open]');
    if (!t) return;
    e.preventDefault();
    toggle();
  });
  document.addEventListener('pointerdown', e => {      // click outside the applet closes it
    if (!popOpen || pop.contains(e.target) || (e.target.closest && e.target.closest('[data-toolbox-open]'))) return;
    closePop();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && popOpen) closePop(true); });
  window.addEventListener('resize', () => { if (popOpen) place(); });
  const modeChange = () => { close(); mountButton(); };
  PHONE.addEventListener ? PHONE.addEventListener('change', modeChange) : PHONE.addListener(modeChange);

  /* the taskbar can be built after this script runs: try for a few seconds, and again after boot / restart */
  let tries = 0;
  const iv = setInterval(() => { if (mountButton() || ++tries > 40) clearInterval(iv); }, 500);
  ['desktop:booted', 'desktop:restart'].forEach(ev => document.addEventListener(ev, () => { closePop(); setTimeout(mountButton, 200); }));

  window.ToolboxManager = {open, close, toggle, tools: TOOLS};
})();