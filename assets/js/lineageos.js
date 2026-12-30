/*!
 * lineageos.js: phone layout (<= 768px). Builds the Android-style home screen on top of the existing desktop page:
 * a compact top notch (CAVA only) that expands into a Quick Settings panel (2x2 tiles, notifications, Debian / CAVA / Tools strip), a scrolling home
 * (hero applet, About me applet, conky-style Experience + Skills + Projects, all folded at first), and a five-icon bottom notch, all inside one connected frame.
 * It reuses the page's own pieces (theme dots, copy buttons, data-app windows, #restart button); it adds no dependencies.
 */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = el => (el ? el.textContent.trim() : '');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const THEMES = [['everforest', 'Everforest'], ['monokai', 'Monokai Pro Sun'], ['aurora', 'Nord Aurora'], ['miasma', 'Miasma'], ['nordfrost', 'Nord Frost'], ['kanagawadragon', 'Kanagawa Dragon'], ['draculapro', 'Dracula Pro Nosferatu'], ['flexoki', 'Flexoki'], ['gruvbox', 'Gruvbox'], ['colorpaper', 'Color Paper'], ['matte', 'Matte'], ['inkpaper', 'Ink Paper']];
  const theme = () => document.documentElement.getAttribute('data-theme') || 'everforest';
  const themeName = () => (THEMES.find(t => t[0] === theme()) || THEMES[0])[1];
  /* THEMES alternates dark, light, dark, ...: each step flips the mode. Also used by the desktop Hyper Expand tile. */
  const nextTheme = () => {
    const i = THEMES.findIndex(x => x[0] === theme());
    const n = document.querySelector(`[data-theme-choice="${THEMES[(i + 1) % THEMES.length][0]}"]`);
    if (n) n.click();
    return !!n;
  };
  window.SiteTheme = { next: nextTheme, name: themeName, isLight: () => THEMES.findIndex(x => x[0] === theme()) % 2 === 1 };

  /* ───────── markup ───────── */
  const home = document.createElement('div');
  home.id = 'adr'; home.className = 'adr-layer';
  home.innerHTML = `
    <div class="adr-home" id="adr-home"></div>
    <nav class="adr-nav" aria-label="Navigation">
      <button type="button" class="adr-nv" data-app="resume" aria-label="Resume viewer" title="Resume viewer"><i class="fa-solid fa-timeline" aria-hidden="true"></i></button>
      <button type="button" class="adr-nv" data-app="portfolio" aria-label="Projects" title="Projects"><i class="fa-solid fa-flask" aria-hidden="true"></i></button>
      <button type="button" class="adr-nv" data-copy="phone" aria-label="Copy phone number" title="Phone"><i class="fa-solid fa-phone" aria-hidden="true"></i></button>
      <button type="button" class="adr-nv" data-copy="email" aria-label="Copy email" title="Email"><i class="fa-solid fa-envelope" aria-hidden="true"></i></button>
    </nav>`;

  const top = document.createElement('div');
  top.id = 'adr-top'; top.className = 'adr-layer';
  top.innerHTML = `
    <div class="adr-frame" aria-hidden="true"></div>
    <div class="adr-scrim" id="adr-scrim"></div>
    <div class="adr-wb adr-wb-l"><span class="adr-pill adr-nicons"></span></div>
    <div class="adr-wb adr-wb-r"><span class="adr-pill adr-sys"><i class="fa-solid fa-wifi"></i><i class="fa-solid fa-battery-three-quarters"></i></span><span class="adr-pill adr-time"></span></div>
    <div class="adr-heads adr-n" id="adr-heads" role="status"></div>
    <section class="adr-shade" id="adr-shade" aria-label="Quick settings and notifications">
      <span class="adr-viz" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
      <div class="adr-sh-in"><div class="adr-sh-pane" inert>
      <div class="adr-qs-head" aria-hidden="true"><b></b><span></span></div>
      <div class="adr-tiles">
        <button class="adr-tile" data-tile="theme" type="button"><span class="ic"><i class="fa-solid fa-palette"></i></span><span class="tx"><b>Theme</b><small></small></span></button>
        <button class="adr-tile" data-tile="chat" type="button" aria-haspopup="dialog"><span class="ic"><i class="fa-solid fa-user-astronaut" aria-hidden="true"></i></span><span class="tx"><b>Chat</b></span></button>
        <button class="adr-tile" data-tile="sysinfo" type="button" aria-haspopup="dialog"><span class="ic"><i class="fa-solid fa-desktop"></i></span><span class="tx"><b>System</b><small>Information</small></span></button>
        <button class="adr-tile" data-tile="qm" type="button" aria-haspopup="dialog"><span class="ic"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i></span><span class="tx"><b>Quick</b><small>Message</small></span></button>
      </div>
      <div class="adr-rounds">
        <button class="adr-round" type="button" data-round="restart" aria-label="Restart" title="Restart"><i class="fa-solid fa-power-off" aria-hidden="true"></i></button>
        <button class="adr-round" type="button" data-round="closeall" aria-label="Close all chat bubbles" title="Close all chat bubbles"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
        <button class="adr-round" type="button" data-round="resume" aria-label="Download resume" title="Download resume"><i class="fa-solid fa-download" aria-hidden="true"></i></button>
        <button class="adr-round" type="button" data-round="mute" aria-pressed="false" aria-label="Mute notifications" title="Mute notifications"><i class="fa-solid fa-bell" aria-hidden="true"></i></button>
      </div>
      <div class="adr-cs hx-low" role="group" aria-label="Contrast">
        <div class="hx-row"><label><i class="fa-solid fa-circle-half-stroke" aria-hidden="true"></i><input type="range" min="70" max="130" value="100" aria-label="Contrast"></label><button class="hx-reset" type="button" aria-label="Reset contrast" title="Reset contrast" disabled><i class="fa-solid fa-rotate-left" aria-hidden="true"></i></button></div>
      </div>
      <div class="adr-nhead"><span class="adr-lab">Notifications</span><button class="adr-clear" type="button">CLEAR ALL</button></div>
      <div class="adr-list" role="log" aria-live="polite"></div>
      <div class="adr-foot">
        <div class="adr-grab" tabindex="0" role="button" aria-label="Close quick settings"><span class="adr-cava" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span></div>
      </div></div>
    </section>
    <div class="adr-status" id="adr-status" role="button" tabindex="0" aria-label="Open quick settings" aria-expanded="false"></div>`;

  document.body.append(home, top);

  /* First load: the top notch and bottom notch fade in through the CSS animations in lineageos.min.css. The icon fonts
     (Solid and Brands are separate files) can arrive after that fade, so icons popped in one by one. html.adr-wait
     only PAUSES those existing fades until the fonts are in; it never swaps one animation for another (swapping
     replays them, which was the "loads again" bug). The timeout means a failed font can never keep them hidden. */
  (() => {
    const de = document.documentElement;
    de.classList.add('adr-wait');
    const go = () => requestAnimationFrame(() => de.classList.remove('adr-wait'));
    const t = setTimeout(go, 1000);
    if (!document.fonts || !document.fonts.load) { go(); return; }
    Promise.all([
      document.fonts.load('900 1em "Font Awesome 7 Free"'),
      document.fonts.load('400 1em "Font Awesome 7 Brands"')
    ]).catch(() => {}).then(() => { clearTimeout(t); go(); });
  })();


  const scrim = $('#adr-scrim', top), shade = $('#adr-shade'), list = $('.adr-list', shade), heads = $('#adr-heads'), scroller = $('#adr-home');

  /* ───────── home (read from the page, so it stays in sync with it) ───────── */
  let aboutCollapsed = false;                                        // About me starts open; Experience, Skills and Projects start folded
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function typer(el, items) {
    if (!el || !items.length) return;
    if (reduceMotion) { el.textContent = items[0]; return; }
    let i = 0, j = 0, del = false;
    (function step() {
      if (!el.isConnected) return;                       // the home was re-rendered: stop this loop
      const w = items[i]; j += del ? -1 : 1; el.textContent = w.slice(0, j);
      let d = del ? 40 : 85;
      if (!del && j === w.length) { del = true; d = 1500; }
      else if (del && j === 0) { del = false; i = (i + 1) % items.length; d = 350; }
      setTimeout(step, d);
    })();
  }

  const clone = (sel) => {
    const src = $(sel); if (!src) return '';
    const c = src.cloneNode(true);
    c.removeAttribute('id'); $$('[id]', c).forEach(n => n.removeAttribute('id'));
    return c.outerHTML;
  };

  /* social links live in the hero applet now. Each icon is copied from the page's own link to the same site
     (top-bar connect icons / desktop hero), so they always match; the Font Awesome class below is only the fallback. */
  const SOCIALS = {
    linkedin: ['linkedin.com', 'https://www.linkedin.com/in/jpldl/', 'LinkedIn', 'fa-brands fa-linkedin-in'],
    github: ['github.com/jpldeleon', 'https://github.com/jpldeleon', 'GitHub', 'fa-brands fa-github']
  };
  const siteIcon = (host, fallback) => {
    const links = $$(`.panel-connect a[href*="${host}"], #hero a[href*="${host}"]`).filter(a => !a.closest('.adr-layer'));
    for (const a of links) { const i = $('i', a); if (i && /\bfa-(brands|solid|regular)\b/.test(i.className)) return i.className.replace(/\s+/g, ' ').trim(); }
    return fallback;
  };
  const social = k => { const [host, url, name, fb] = SOCIALS[k]; return `<a href="${url}" target="_blank" rel="noopener"><i class="${esc(siteIcon(host, fb))}"></i>${name}</a>`; };

  let lastHomeHtml = '', homeShown = false;
  function renderHome() {
    const keep = homeShown ? scroller.scrollTop : 0;   // first render: nothing to preserve, and reading scrollTop here forces a layout
    const items = (($('#hero .typed') || {}).dataset || {}).typedItems;
    const aboutBody = $('#about-body');
    const about = aboutBody ? aboutBody.innerHTML.replace(/\sid="[^"]*"/g, '') : '';
    const html = `
      <section class="adr-hero adr-glass" aria-label="Profile">
        ${clone('#hero .sidebar-avatar')}
        <h1>John Paul <span>De Leon</span></h1>
        <div class="code-container role-code" aria-hidden="true">
          <span class="role-string"><span class="brace">{</span><span class="quote">"</span>SEO &amp; Web Specialist<span class="quote">"</span><span class="brace">}</span></span>
          <span class="role-comment">// <span class="typed adr-typed"></span><span class="adr-cursor">|</span></span>
        </div>
        <p class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)">SEO &amp; Web Specialist</p>
        <p class="adr-sum">${esc(txt($('#hero .sidebar-summary')))}</p>
        <div class="adr-actions">
          <button type="button" data-copy="email"><i class="fa-solid fa-envelope"></i>Email</button>
          <button type="button" data-copy="phone"><i class="fa-solid fa-phone"></i>Phone</button>
          ${social('linkedin')}
          ${social('github')}
          <a href="assets/johnpauldeleon_resume.pdf" download><i class="fa-solid fa-download"></i>Resume</a>
        </div>
      </section>
      <section class="adr-about adr-glass${aboutCollapsed ? ' is-collapsed' : ''}" aria-label="About me">
        <button class="adr-about-bar" type="button" data-about-toggle aria-expanded="${!aboutCollapsed}" aria-controls="adr-about-body">
          <i class="fa-solid fa-chevron-down" aria-hidden="true"></i><span>About me</span>
        </button>
        <div class="adr-about-body" id="adr-about-body">${about}</div>
      </section>
      <div class="adr-conky">${clone('#exp-widget')}${clone('#skills')}${clone('#prj-widget')}</div>`;
    if (html === lastHomeHtml) return;                 // nothing changed (init runs 3x): do not rebuild, so the widgets never re-pop
    lastHomeHtml = html;
    scroller.innerHTML = html;
    setupConky();
    typer($('.adr-typed', scroller), items ? items.split(',').filter(Boolean) : ['On-Page SEO']);
    if (keep) scroller.scrollTop = keep;               // skip the write when at the top: setting scrollTop forces a layout
    if (!homeShown) {                                  // first render: wait for the images (astronaut) to decode, then fade everything in together
      homeShown = true;
      const imgs = Array.from(scroller.querySelectorAll('img')).map(i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()));
      Promise.race([Promise.all(imgs), new Promise(r => setTimeout(r, 1200))])
        .then(() => requestAnimationFrame(() => scroller.classList.add('adr-in')));
    }
  }

  /* ───────── conky cards (Experience, Skills): tap the title row to expand / collapse ─────────
     Same details as the desktop widgets (conky-widget.js), read from the Resume window's own DOM, nothing duplicated.
     The cloned widgets are rebuilt with the home, so this runs after every renderHome(). */
  const flat = n => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '');
  const cxMore = inner => `<div class="cx-more"><div class="cx-more-inner">${inner}</div></div>`;
  const cxChips = items => `<ul class="cx-chips">${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;

  function conkyDetails(card) {
    if (card.classList.contains('exp-widget')) {
      const jobs = $$('#rv-view-experience .rv-job');
      $$(':scope > .cky-block', card).forEach((b, i) => {
        const job = jobs[i]; if (!job) return;
        const place = $$('.rv-meta span', job).map(flat).filter(Boolean).join(' · ');
        const items = $$('ul > li', job).map(l => `<li>${esc(flat(l))}</li>`).join('');
        if (place || items) b.insertAdjacentHTML('beforeend', cxMore((place ? `<p class="cx-note">${esc(place)}</p>` : '') + (items ? `<ul class="cx-list">${items}</ul>` : '')));
      });
    } else if (card.classList.contains('skl-widget')) {
      const blocks = $$('#rv-view-skills .rv-card').map(c => {
        const items = $$('.rv-chips li', c).map(flat).filter(Boolean);
        if (!items.length) return '';
        const ic = $('h3 i', c), n = items.length;
        return `<div class="cky-block"><div class="cky-row"><span class="cky-label">${ic ? `<i class="${esc(ic.className)}" aria-hidden="true"></i>` : ''}${esc(flat($('h3', c)))}</span><span class="cky-val">${n < 10 ? '0' : ''}${n}</span></div>${cxChips(items)}</div>`;
      }).join('');
      if (blocks) card.insertAdjacentHTML('beforeend', cxMore(blocks));
    } else if (card.classList.contains('prj-widget')) {
      $$('.prj-list > li', card).forEach(li => {
        const link = $('.prj-link', li); if (!link) return;
        const key = link.getAttribute('data-app') || '';
        const pc = key ? $(`.pj-card[data-app="${key}"]`) : null;
        const short = flat($('.skl-desc', li)), long = pc ? flat($('.pj-sub', pc)) : '';
        const extra = li.getAttribute('data-details') || '';
        const note = extra || (long && long.toLowerCase() !== short.toLowerCase() ? long : '');
        const tech = (li.getAttribute('data-tech') || '').split(',').map(t => t.trim()).filter(Boolean);
        const open = `<a class="cx-open" href="${esc(link.getAttribute('href') || '#')}"${key ? ` data-app="${esc(key)}"` : ''}>Open project</a>`;
        li.insertAdjacentHTML('beforeend', cxMore((note ? `<p class="cx-note">${esc(note)}</p>` : '') + (tech.length ? cxChips(tech) : '') + open));
      });
    }
  }

  /* The desktop CSS stretches each project link over its row with .prj-link::after. In this cloned card the row is not a
     positioned box, so every link stretched over the whole card and the last one painted on top: a tap anywhere opened
     JamporuDEX. Each row is the containing block here, and the details can grow to their full height. */
  const cxFix = document.createElement('style');
  cxFix.textContent = '.adr-conky .prj-list>li{position:relative}' +
    '.adr-conky .cx.is-expanded{max-height:none!important;overflow:visible!important;transform:none!important}' +
    '.adr-conky .cx.is-expanded .cx-more{grid-template-rows:1fr;opacity:1;visibility:visible}' +
    '.adr-conky .cx-more-inner{min-height:0;overflow:hidden}' +
    '.adr-conky .prj-list>li>.cx-more{grid-column:2;min-width:0;position:relative;z-index:1}' +
    '.adr-conky .prj-list>li>.cx-more .cx-more-inner{min-width:0}' +
    '.adr-conky .cx-more .cx-note,.adr-conky .cx-more .cx-open{overflow-wrap:anywhere}' +
    '.adr-conky .cx-open{position:relative;z-index:2}';
  document.head.appendChild(cxFix);

  const conkyOff = new Set(['exp', 'skl', 'prj']);                     // collapsed cards, kept across home rebuilds like About me; all start collapsed
  const conkyKey = card => card.classList.contains('exp-widget') ? 'exp' : card.classList.contains('prj-widget') ? 'prj' : 'skl';

  function setupConky() {
    $$('.adr-conky .cky-widget', scroller).forEach(card => {
      card.classList.remove('cx', 'is-expanded', 'is-collapsed');      // drop anything copied from the desktop widgets
      $$('.cx-more, .cx-btn', card).forEach(n => n.remove());
      conkyDetails(card);
      const head = $('.cky-head', card);
      if (!head) return;
      card.classList.add('cx');
      const off = conkyOff.has(conkyKey(card));
      card.classList.toggle('is-collapsed', off);
      head.setAttribute('data-cx-toggle', '');
      head.setAttribute('role', 'button');
      head.setAttribute('tabindex', '0');
      head.setAttribute('aria-expanded', String(!off));
      if ($('.cx-more', card)) {                                       // details toggle sits at the bottom of the card
        card.insertAdjacentHTML('beforeend', '<button type="button" class="cx-btn" aria-expanded="false"><span>Show details</span><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></button>');
      }
    });
  }

  /* title row: collapse the whole card to just its title (same as About me) */
  function collapseConky(card) {
    const off = !card.classList.contains('is-collapsed');
    card.classList.toggle('is-collapsed', off);
    off ? conkyOff.add(conkyKey(card)) : conkyOff.delete(conkyKey(card));
    const head = $('.cky-head', card); if (head) head.setAttribute('aria-expanded', String(!off));
  }

  /* bottom button: show / hide the extra details */
  function toggleConky(card) {
    const on = !card.classList.contains('is-expanded');
    card.classList.toggle('is-expanded', on);
    const btn = $('.cx-btn', card);
    if (btn) { btn.setAttribute('aria-expanded', String(on)); const t = $('span', btn); if (t) t.textContent = on ? 'Show less' : 'Show details'; }
  }

  scroller.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const head = ev.target.closest && ev.target.closest('.adr-conky .cx > .cky-head');
    if (head) { ev.preventDefault(); collapseConky(head.parentElement); }
  });

  scroller.addEventListener('click', ev => {
    const pl = ev.target.closest && ev.target.closest('.adr-conky .prj-link');
    const row = pl && pl.closest('li');
    if (row) {
      const r = row.getBoundingClientRect();
      if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) { ev.stopPropagation(); ev.preventDefault(); }
    }
  }, true);

  scroller.addEventListener('click', ev => {
    if (ev.target.closest('.sidebar-avatar a')) { ev.preventDefault(); return; }
    const ck = ev.target.closest('.adr-conky .cx > .cky-head');
    if (ck) { collapseConky(ck.parentElement); return; }
    const cb = ev.target.closest('.adr-conky .cx-btn');
    if (cb) { toggleConky(cb.parentElement); return; }
    const c = ev.target.closest('[data-copy]');          // reuses the page's own copy buttons, so the notification flow is unchanged
    if (c) { const b = $(`#hero .js-copy-trigger[data-copy-type="${c.dataset.copy}"]`); if (b) b.click(); return; }
    const t = ev.target.closest('[data-about-toggle]');
    if (t) {
      aboutCollapsed = !aboutCollapsed;
      t.parentElement.classList.toggle('is-collapsed', aboutCollapsed);
      t.setAttribute('aria-expanded', String(!aboutCollapsed));
    }
  });

  /* ───────── notifications ───────── */
  const events = [];                       // everything notifications.js reports
  let shadeOpen = false, headsT = 0;
  const when = ts => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'now' : m + 'm'; };

  /* heads-up pill: sits just under the top notch */
  function showHeads(icon, title, ms) {
    heads.innerHTML = `<i class="fa-solid ${icon}"></i><span>${esc(title)}</span>`;
    const sb = $('#adr-status', top), r = sb ? sb.getBoundingClientRect() : null;
    heads.style.top = (r ? Math.round(r.bottom) + 6 : 34) + 'px';
    heads.style.zIndex = '60';
    heads.classList.add('show'); clearTimeout(headsT);
    headsT = setTimeout(() => heads.classList.remove('show'), ms);
  }

  function push(key, icon, title, text) {
    const i = events.findIndex(e => e.key === key); if (i > -1) events.splice(i, 1);
    const n = { key, icon, title, text, ts: Date.now() };
    events.unshift(n); render();
    if (!shadeOpen) showHeads(icon, title, 2600);           // heads-up pill in the status bar
  }
  const row = (icon, title, ts, text) => `<div class="adr-n"${text ? ` title="${esc(text)}"` : ''}><i class="fa-solid ${icon}" aria-hidden="true"></i><span class="nt">${esc(title)}</span><time>${when(ts)}</time></div>`;

  function render() {
    const html = events.map(e => row(e.icon, e.title, e.ts, e.text)).join('');
    const keep = render.done ? list.scrollTop : 0;      // first render: nothing to preserve, and the read would force a layout
    render.done = true;
    (list.querySelector('.adr-events') || list.appendChild(Object.assign(document.createElement('div'), { className: 'adr-events' }))).innerHTML = html || '<div class="adr-empty">No notifications</div>';
    if (keep) list.scrollTop = keep;
    if (shadeOpen) fitShade();
    $('.adr-clear', shade).style.display = events.length ? '' : 'none';
    $('.adr-nicons', top).innerHTML = events.map(e => `<i class="fa-solid ${e.icon}"></i>`).join('');
    $('[data-tile="theme"] small', shade).textContent = themeName();
    /* quick tile state: Theme is always lit; Hobbies, Restart and Tools are momentary */
    $$('.adr-tile[data-tile]', shade).forEach(b => {
      const k = b.dataset.tile;
      const on = k === 'theme';
      b.classList.toggle('on', on);
      if (k === 'theme') b.setAttribute('aria-pressed', String(on));
    });
  }

  /* what feeds the notifications: notifications.js reports every event (theme, copy, resume, project, social and
     outbound links, restart) with "notif:added", so the phone shade shows exactly what the desktop bell does */
  const N_ICONS = {
    theme: 'fa-palette', phone: 'fa-phone', email: 'fa-envelope', resume: 'fa-download', link: 'fa-arrow-up-right-from-square',
    social: 'fa-share-nodes', project: 'fa-window-maximize', restart: 'fa-rotate-right', message: 'fa-paper-plane'
  };
  let leftFor = null;                      // an outbound link opened another tab: show its notification again on return
  document.addEventListener('notif:added', e => {
    const d = e.detail || {};
    push(d.type + '|' + d.key, N_ICONS[d.type] || 'fa-bell', d.text, '');
    leftFor = (d.type === 'link' || d.type === 'social') ? { icon: N_ICONS[d.type], title: d.text, ts: Date.now() } : null;
  });
  /* toast only (window.NotifToast): the heads-up pill, without adding a row to the shade */
  document.addEventListener('notif:toast', e => {
    const d = e.detail || {};
    if (!shadeOpen) showHeads(N_ICONS[d.type] || 'fa-bell', d.text, 2600);
  });
  /* Restart: the phone shade starts clean too (events and any heads-up pill still showing). */
  document.addEventListener('desktop:restart', () => {
    events.length = 0; leftFor = null;
    clearTimeout(headsT); heads.classList.remove('show');
    render();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !leftFor) return;
    const n = leftFor; leftFor = null;
    if (Date.now() - n.ts > 10 * 60 * 1000 || shadeOpen) return;
    showHeads(n.icon, n.title, 3200);
  });

  /* ───────── top notch = the panel. Collapsed it is a small notch (CAVA only); tap it or swipe down on it and it morphs in place
     (width, height, radius, same springs as the desktop notch) into the Quick Settings panel. CAVA / swipe up / tap outside / Esc close it. ───────── */
  const pane = $('.adr-sh-pane', shade), status = $('#adr-status', top);
  const fitShade = () => {                                   // open height = half the screen, whatever the number of notifications; only the list scrolls
    const prev = list.style.display;
    pane.style.height = 'auto'; list.style.display = 'none';
    const controls = pane.offsetHeight;                      // everything except the list (tiles, contrast, header, footer)
    list.style.display = prev; pane.style.height = '';
    const h = Math.max(Math.round(innerHeight / 2), controls + 60);   // on very short screens keep the controls plus a couple of rows
    const key = innerWidth + 'x' + innerHeight;
    const next = Math.max(Math.min(h, Math.round(innerHeight * .92)), fitShade.key === key ? fitShade.h : 0);
    fitShade.key = key; fitShade.h = next;
    shade.style.setProperty('--adr-open-h', next + 'px');
  };
  let shadeFitFrame = 0;
  window.addEventListener('resize', () => {
    if (!shadeOpen || shadeFitFrame) return;
    shadeFitFrame = requestAnimationFrame(() => {
      shadeFitFrame = 0;
      if (shadeOpen) fitShade();
    });
  });
  function setShade(open) {
    shadeOpen = open;
    pane.inert = !open; shade.classList.toggle('open', open); scrim.classList.toggle('show', open);
    status.classList.toggle('shade-open', open); status.setAttribute('aria-expanded', String(open));
    if (open) { const now = new Date(); $('.adr-qs-head b', shade).textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); $('.adr-qs-head span', shade).textContent = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }
    if (open) { heads.classList.remove('show'); fitShade(); if (window.HobStats && HobStats.refresh) HobStats.refresh(); }
    render();                               // events are kept
  }

  /* open: tap the notch, or swipe down on it */
  let drag = null;
  status.addEventListener('pointerdown', ev => { drag = { x: ev.clientX, y: ev.clientY }; status.setPointerCapture(ev.pointerId); });
  status.addEventListener('pointerup', ev => {
    if (!drag) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; drag = null;
    if ((Math.abs(dx) < 10 && Math.abs(dy) < 10) || dy > 30) setShade(true);
  });
  status.addEventListener('pointercancel', () => { drag = null; });
  status.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setShade(true); } });

  /* close: swipe up anywhere on the panel (the notification list keeps its own scrolling first) or on the dimmed screen (the scrim) */
  const closeSwipe = el => {
    let tc = null;
    el.addEventListener('touchstart', ev => { tc = shadeOpen && ev.touches.length === 1 ? { y: ev.touches[0].clientY, dy: 0, block: false } : null; }, { passive: true });
    el.addEventListener('touchmove', ev => {
      if (!tc) return;
      tc.dy = ev.touches[0].clientY - tc.y;
      const inList = ev.target.closest && ev.target.closest('.adr-list');
      if (inList && list.scrollTop + list.clientHeight < list.scrollHeight - 2) tc.block = true;
    }, { passive: true });
    el.addEventListener('touchend', () => { const was = tc; tc = null; if (was && !was.block && was.dy < -60) setShade(false); });
    el.addEventListener('touchcancel', () => { tc = null; });
  };
  scrim.style.touchAction = 'none';                        // the scrim is only a swipe / tap target: no native scrolling on it
  closeSwipe(shade); closeSwipe(scrim);

  /* open: swipe down from anywhere on the home screen while it sits at the very top (like pulling the shade down on a phone).
     Sideways drags, inputs and anything that has scrolled down are left alone. */
  scroller.style.overscrollBehaviorY = 'contain';          // no browser pull-to-refresh bounce on the home
  const homeAtTop = t => { for (let n = t; n && n !== home; n = n.parentElement) if (n.scrollTop > 0) return false; return true; };
  let po = null;
  document.addEventListener('touchstart', ev => {
    po = null;
    if (shadeOpen || ev.touches.length !== 1) return;
    const t = ev.target;
    if (!t || !t.closest || !home.contains(t) || t.closest('input, textarea, [contenteditable]') || !homeAtTop(t)) return;
    po = { x: ev.touches[0].clientX, y: ev.touches[0].clientY, live: false, dy: 0 };
  }, { passive: true });
  document.addEventListener('touchmove', ev => {
    if (!po) return;
    if (shadeOpen || ev.touches.length !== 1) { po = null; return; }
    const t = ev.touches[0], dx = t.clientX - po.x, dy = t.clientY - po.y;
    if (!po.live) {
      if (dy < -10 || (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) || !homeAtTop(ev.target)) { po = null; return; }   // scrolling up / sideways / not at the top any more
      if (dy < 12) return;
      po.live = true;
    }
    po.dy = dy;
    if (ev.cancelable) ev.preventDefault();
  }, { passive: false });
  const endPull = () => { const was = po; po = null; if (was && was.live && was.dy > 70) setShade(true); };
  document.addEventListener('touchend', endPull);
  document.addEventListener('touchcancel', () => { po = null; });
  scrim.addEventListener('click', () => setShade(false));
  $('.adr-grab', shade).addEventListener('click', () => setShade(false));
  $('.adr-grab', shade).addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') setShade(false); });

  shade.addEventListener('click', ev => {
    const t = ev.target.closest('.adr-tile[data-tile]');
    if (t) {
      const k = t.dataset.tile;
      if (k === 'theme') {
        if (nextTheme()) {
          closeWindows(); resetContrast();
          /* the shade closes with the theme change: inside the ink transition when one is playing (it vanishes behind the
             spreading ink), straight away otherwise */
          if (window.InkTheme && InkTheme.active()) InkTheme.queue(() => setShade(false)); else setShade(false);
        }
      }
      else if (k === 'chat') { setShade(false); if (window.jptOpen) jptOpen(); }
      else if (k === 'qm') { setShade(false); if (window.QuickMessage) QuickMessage.open(); }
      else if (k === 'sysinfo') { setShade(false); if (window.SysInfo) SysInfo.open(); }
      else if (k === 'restart') { setShade(false); closeWindows(); resetContrast(); const r = $('#panel-restart-btn'); if (r) r.click(); else location.reload(); }
      return;
    }
    if (ev.target.closest('.adr-clear')) { events.length = 0; render(); return; }
    if (ev.target.closest('[data-app],[data-toolbox-open]')) setShade(false);       // Resume / Projects buttons: the window opens, the shade closes
  });
  /* circular tiles: each reuses the page's existing action */
  const muteBtn = $('[data-round="mute"]', shade);
  const paintMute = () => {
    const off = !!window.NotifSound && !NotifSound.on, label = off ? 'Unmute notifications' : 'Mute notifications';
    muteBtn.setAttribute('aria-pressed', String(off)); muteBtn.setAttribute('aria-label', label); muteBtn.title = label;
    muteBtn.firstElementChild.className = 'fa-solid fa-' + (off ? 'bell-slash' : 'bell');
  };
  $('.adr-rounds', shade).addEventListener('click', ev => {
    const b = ev.target.closest('[data-round]');
    if (!b) return;
    const k = b.dataset.round;
    if (k === 'restart') { setShade(false); closeWindows(); resetContrast(); const r = $('#panel-restart-btn'); if (r) r.click(); else location.reload(); }
    else if (k === 'closeall') closeWindows();
    else if (k === 'resume') { const a = $('a[download][href$=".pdf"]'); if (a) a.click(); }
    else if (window.NotifSound) { NotifSound.toggle(); paintMute(); }
  });
  document.addEventListener('notif:sound', paintMute);
  window.addEventListener('load', paintMute); paintMute();
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && shadeOpen) setShade(false); });

  /* ───────── contrast slider (replaces the Tools tile): thin bar 50%-150%, reset button sits on the end of the bar, remembered ───────── */
  const PHONE_Q = '(max-width:768px),(hover:none) and (pointer:coarse) and (orientation:portrait) and (max-width:1100px),(hover:none) and (pointer:coarse) and (max-height:500px)';
  const phoneMQ = window.matchMedia(PHONE_Q);
  const CS_KEY = 'jp-contrast';
  const csBox = $('.adr-cs', shade), csIn = $('input', csBox), csReset = $('.hx-reset', csBox);
  let contrast = 100;
  try { const v = parseInt(localStorage.getItem(CS_KEY), 10); if (v) contrast = Math.min(130, Math.max(70, v)); } catch (e) { /* storage blocked: start at 100% */ }
  const applyContrast = () => { document.documentElement.style.filter = phoneMQ.matches && contrast !== 100 ? 'contrast(' + (contrast / 100) + ')' : ''; };
  const paintContrast = () => {
    csIn.style.setProperty('--p', (contrast - 70) / 0.6 + '%');
    csIn.value = String(contrast);
    csIn.setAttribute('aria-valuetext', contrast + ' percent');
    csReset.disabled = contrast === 100;
    csBox.classList.toggle('changed', contrast !== 100);
  };
  const saveContrast = () => { try { localStorage.setItem(CS_KEY, String(contrast)); } catch (e) { /* ignore */ } };
  csIn.addEventListener('input', () => { contrast = +csIn.value; paintContrast(); applyContrast(); });
  csIn.addEventListener('change', saveContrast);
  const resetContrast = () => { contrast = 100; paintContrast(); applyContrast(); saveContrast(); };
  csReset.addEventListener('click', resetContrast);
  /* theme change / restart: every open window (Project, Certificate, Resume, Projects, chat, Tools) closes and contrast goes back to 100% */
  const closeWindows = () => { if (window.adrBubbles && window.adrBubbles.closeAll) window.adrBubbles.closeAll(); };
  /* dragging the slider must not be read as a swipe-up that closes the shade */
  ['touchstart', 'touchmove'].forEach(t => csBox.addEventListener(t, ev => ev.stopPropagation(), { passive: true }));
  phoneMQ.addEventListener ? phoneMQ.addEventListener('change', applyContrast) : phoneMQ.addListener(applyContrast);
  paintContrast(); applyContrast();

  /* Email / Phone in the bottom notch: reuse the page's own copy buttons, same as the hero actions */
  $('.adr-nav', home).addEventListener('click', ev => {
    const c = ev.target.closest('[data-copy]');
    if (!c) return;
    const b = $(`#hero .js-copy-trigger[data-copy-type="${c.dataset.copy}"]`);
    if (b) b.click();
  });

  /* ───────── clock + start-up ───────── */
  const tick = () => {
    const n = new Date(), t = n.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
    $('.adr-time', top).textContent = t;
  };
  tick();
  setInterval(() => { if (!document.hidden) tick(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  window.addEventListener('focus', tick);
  setInterval(() => { if (shadeOpen) render(); }, 60000);          // keep "2m" ages fresh
  const init = () => { renderHome(); render(); };
  init();
  document.addEventListener('desktop:booted', init);
  window.addEventListener('load', () => setTimeout(init, 600));
})();

/* ═════════════ app bubbles (Project / Certificate / Resume / Projects windows) ═════════════ */
/*!
 * App bubbles: phone layout (phones, phones in landscape, touch tablets in portrait). Android 16 style "app bubbles" for the Project, Certificate,
 * Resume and Projects windows. It does not touch app.js: it watches #wm-layer and decorates those windows.
 *
 *   window open     -> every project/certificate has a round bubble; they sit in a row at the top, centred, with the open
 *                      one filled and a small pointer on the sheet. A "+" bubble opens the Projects list.
 *   tap open bubble -> the sheet shrinks into its bubble and the bubbles float free as chat heads (edge-snapping, stacking)
 *   tap other one   -> switch (only one sheet is open at a time)
 *   drag a bubble   -> the X target appears at the bottom; drop on it to close that window (floating stack: closes every head in it)
 *   swipe the title bar down -> same as tapping the open bubble
 */
(() => {
  'use strict';
  const mq = window.matchMedia('(max-width:768px),(hover:none) and (pointer:coarse) and (orientation:portrait) and (max-width:1100px),(hover:none) and (pointer:coarse) and (max-height:500px)');   // same query as app.js ANDROID_MQ and lineageos.min.css (phones, phones in landscape, touch tablets in portrait)
  const still = () => window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const KINDS = /^(?:(?:project|cert):.+|resume|portfolio)$/;
  /* sizes come from the --adr-* CSS variables (lineageos.min.css "AUTO-FIT"), so short / narrow phones get smaller bubbles automatically */
  let S = 56, M = 6, TOP = 40, BOTTOM = 130;         // floating chat head: size, edge margin, top limit, space kept for the bottom notch
  let R = 46, G = 10, ROWTOP = 40;                    // bubble row: size, gap, y
  let PANEL_TOP = 106, PANEL_BOTTOM = 126;            // sheet sits between the bubble row and the bottom notch
  let XS = 60, XB = 100;                              // close target size + distance from the bottom
  const metrics = () => {
    const cs = getComputedStyle(document.documentElement), v = (n, d) => { const x = parseFloat(cs.getPropertyValue(n)); return x > 0 ? x : d; };
    S = v('--adr-bub', 56); R = v('--adr-bub-row', 46); XS = S + 4;
    const navH = v('--adr-nav-h', 56);
    G = Math.round(R * 0.22); BOTTOM = navH + 24; PANEL_BOTTOM = navH + 14;
    PANEL_TOP = ROWTOP + R + 20; XB = navH + 40;
  };
  metrics();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const vw = () => window.innerWidth, vh = () => window.innerHeight;
  const STEP = 6, STEPY = 5, MAXSTEP = 3;            // stacked chat heads: how far each one peeks out behind the front one
  const recs = new Map();                             // window id -> record
  const stack = { side: 'r', y: 150 };                // where the stack of floating heads sits (edge + height)
  let seq = 0;                                        // collapse order: newest head is on top
  let host, xt, plus;

  const build = () => {
    host = document.createElement('div');
    host.id = 'adr-bubbles'; host.className = 'adr-layer';
    host.innerHTML = '<div class="adr-bx" aria-hidden="true"><i class="fa-solid fa-xmark"></i></div>' +
      '<button type="button" class="adr-bub adr-plus" data-app="portfolio" aria-label="All projects"><i class="fa-solid fa-plus" aria-hidden="true"></i></button>';
    document.body.appendChild(host);
    xt = host.children[0]; plus = host.children[1];
  };

  const active = () => { for (const r of recs.values()) if (!r.collapsed && r.el.isConnected) return r; return null; };

  /* ───────── layout: bubble row while a sheet is open, floating chat heads otherwise ───────── */
  let dragging = false;                                 // a bubble is being dragged: layout() waits
  const layout = () => {
    if (dragging) return;
    const act = mq.matches ? active() : null, list = [...recs.values()].filter(r => r.bub);
    host.classList.toggle('row', !!act);
    document.documentElement.classList.toggle('adr-sheet-chat', !!act && act.kind === 'chat');
    if (act) {
      metrics();
      const showPlus = !recs.has('portfolio'), n = list.length + (showPlus ? 1 : 0), room = vw() - 24;
      /* many projects: tighten the gap, then let the bubbles overlap like a stack (the open one stays on top) so the row never leaves the screen */
      let step = R + G;
      if (n > 1 && n * R + (n - 1) * G > room) step = Math.max(14, Math.min(R + 4, (room - R) / (n - 1)));
      const total = R + (n - 1) * step, x0 = Math.round((vw() - total) / 2), ovl = step < R;
      host.classList.toggle('ovl', ovl);
      list.forEach((r, i) => {
        r.tx = Math.round(x0 + i * step); r.ty = ROWTOP; r.ts = R;
        const b = r.bub;
        b.classList.add('show', 'inrow'); b.classList.toggle('active', r === act);
        b.style.zIndex = r === act ? String(60) : (ovl ? String(10 + i) : ''); b.style.filter = ''; b.style.setProperty('--sc', '1');
        b.style.left = r.tx + 'px'; b.style.top = r.ty + 'px';
      });
      plus.style.left = Math.round(x0 + list.length * step) + 'px'; plus.style.top = ROWTOP + 'px'; plus.style.zIndex = ovl ? '70' : '';
      plus.classList.toggle('show', showPlus); plus.classList.add('inrow');
    } else {
      plus.classList.remove('show', 'inrow'); host.classList.remove('ovl'); metrics();
      /* floating: every head sits on top of the others in ONE stack on a screen edge, newest in front */
      const col = list.filter(r => r.collapsed).sort((a, b) => b.seq - a.seq);
      list.forEach(r => { if (!r.collapsed) r.bub.classList.remove('show', 'inrow', 'active'); });
      const baseY = clamp(stack.y, TOP, vh() - S - BOTTOM - MAXSTEP * STEPY);
      col.forEach((r, i) => {
        const k = Math.min(i, MAXSTEP), b = r.bub;
        r.step = k; r.ts = S;
        r.tx = stack.side === 'l' ? M - k * STEP : vw() - S - M + k * STEP;   // behind heads slide toward the screen edge, not the middle
        r.ty = baseY + k * STEPY;
        b.classList.remove('inrow', 'active'); b.classList.add('show');
        b.classList.toggle('l', stack.side === 'l'); b.classList.toggle('r', stack.side === 'r');
        b.style.zIndex = String(100 - i);
        b.style.setProperty('--sc', String(1 - k * 0.05)); b.style.filter = k ? 'brightness(' + (1 - k * 0.12) + ')' : '';
        b.style.left = r.tx + 'px'; b.style.top = r.ty + 'px';
      });
    }
  };

  /* the sheet: below the bubble row, above the bottom notch. Applied through CSS variables so app.js's own sizing can't undo it. */
  const fit = rec => {
    const el = rec.el;
    if (!mq.matches || !el.isConnected) return;
    metrics();
    const chat = rec.kind === 'chat', topY = PANEL_TOP;
    let avail = Math.max(240, vh() - PANEL_BOTTOM - PANEL_TOP);
    if (chat) {                                          // same left edge + width as the other sheets (read from an open window)
      const w = document.querySelector('.wm-window.adr-sheet');
      if (w && w.offsetWidth > 100) { el.style.setProperty('--adr-left', w.offsetLeft + 'px'); el.style.setProperty('--adr-w', w.offsetWidth + 'px'); }
    }
    const ae = document.activeElement;
    if (chat && ae && el.contains(ae) && /^(input|textarea)$/i.test(ae.tagName)) {   // keyboard is up: use the visible area
      const vv = window.visualViewport, bottom = vv ? vv.height + vv.offsetTop : vh();
      if (bottom < vh() - 80) avail = Math.min(avail, Math.max(160, bottom - 8 - topY));   // a real keyboard only: never taller than the normal sheet
    }
    let top = topY, h = avail;
    if (el.classList.contains('is-lite')) {            // certificate: hugs the image, centred in the free space
      const h0 = parseFloat(el.style.height) || avail;
      h = Math.min(h0, avail); top = Math.round(PANEL_TOP + (avail - h) / 2);
    }
    if (el.style.getPropertyValue('--adr-top') !== top + 'px') el.style.setProperty('--adr-top', top + 'px');
    if (el.style.getPropertyValue('--adr-h') !== h + 'px') el.style.setProperty('--adr-h', h + 'px');
  };

  /* ───────── collapse / expand ───────── */
  const collapse = (rec, instant) => {
    if (rec.collapsed || !mq.matches || !rec.el.isConnected) return;
    rec.collapsed = true; rec.seq = ++seq;
    layout();
    const el = rec.el, r = el.getBoundingClientRect();
    const fin = a => {
      el.classList.add('adr-bubbled'); el.classList.remove('is-focused'); el.style.transformOrigin = '';
      if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
      if (a) a.cancel();
      if (!active()) {                                  // floating again: show the name for a moment
        rec.bub.classList.add('tipon');
        clearTimeout(rec.tipT); rec.tipT = setTimeout(() => rec.bub.classList.remove('tipon'), 1900);
      }
    };
    if (instant || still()) return fin();
    el.style.transformOrigin = (rec.tx + rec.ts / 2 - r.left) + 'px ' + (rec.ty + rec.ts / 2 - r.top) + 'px';
    const a = el.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.06)', opacity: 0 }],
      { duration: 260, easing: 'cubic-bezier(.3,0,.8,.15)', fill: 'forwards' });
    a.onfinish = () => fin(a); a.oncancel = () => fin(null);
  };

  const expand = (rec, instant) => {
    if (!rec.collapsed || !rec.el.isConnected) return;
    rec.collapsed = false;
    recs.forEach(o => { if (o !== rec && !o.collapsed && mq.matches) collapse(o); });   // one open sheet at a time
    layout(); fit(rec);
    const el = rec.el;
    el.classList.remove('adr-bubbled'); rec.bub.classList.remove('unread');
    el.dispatchEvent(new Event('pointerdown'));         // app.js focuses a window on pointerdown: raises it above the others
    if (instant || still()) return;
    const r = el.getBoundingClientRect();
    el.style.transformOrigin = (rec.tx + rec.ts / 2 - r.left) + 'px ' + (rec.ty + rec.ts / 2 - r.top) + 'px';
    const a = el.animate([{ transform: 'scale(.06)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
      { duration: 360, easing: 'cubic-bezier(.05,.7,.1,1)' });
    a.onfinish = a.oncancel = () => { el.style.transformOrigin = ''; };
  };

  const dismiss = rec => {                              // dropped on the X: the bubble shrinks away, the window closes
    rec.bub.classList.add('dying');
    setTimeout(() => { if (rec.close) rec.close(); else { const c = rec.el.querySelector('.wm-close'); if (c) c.click(); } }, 180);
  };

  /* ───────── a bubble ───────── */
  const makeBubble = rec => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'adr-bub'; b.dataset.kind = rec.kind;
    b.setAttribute('aria-label', rec.title);
    b.innerHTML = (rec.iconHTML || '<i class="' + rec.icon + '" aria-hidden="true"></i>') + '<span class="tip"></span>';
    b.querySelector('.tip').textContent = rec.title;
    host.insertBefore(b, plus); rec.bub = b;

    let d = null;
    b.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      d = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: b.offsetLeft, oy: b.offsetTop, sz: b.offsetWidth, moved: false, near: false, row: !!active(), fol: [] };
      if (!d.row) recs.forEach(o => { if (o !== rec && o.collapsed && o.bub) d.fol.push([o.bub, o.bub.offsetLeft, o.bub.offsetTop, o.bub.offsetWidth, o.bub.offsetHeight]); });   // the heads behind: where they were
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.sx, dy = e.clientY - d.sy, sz = d.sz;
      if (!d.moved) {
        if (Math.hypot(dx, dy) < 8) return;
        d.moved = true; dragging = true; host.classList.add('dragging'); b.classList.add('drag'); b.classList.remove('tipon'); xt.classList.add('show');
      }
      let x = clamp(d.ox + dx, 0, vw() - sz), y = clamp(d.oy + dy, TOP - 8, vh() - sz);
      const tx = vw() / 2, ty = vh() - XB - XS / 2;     // centre of the X target
      d.near = Math.hypot(x + sz / 2 - tx, y + sz / 2 - ty) < 84;
      xt.classList.toggle('near', d.near);
      if (d.near) { x = tx - sz / 2; y = ty - sz / 2; } // magnet
      b.style.left = x + 'px'; b.style.top = y + 'px';
      d.fol.forEach(f => {                              // the heads behind move by exactly the same distance, so the stack stays together
        f[0].style.left = clamp(f[1] + (x - d.ox), -24, vw() - f[3] + 24) + 'px';
        f[0].style.top = clamp(f[2] + (y - d.oy), 0, vh() - f[4]) + 'px';
      });
    });
    const up = (e, cancelled) => {
      if (!d || e.pointerId !== d.id) return;
      const dd = d; d = null;
      b.classList.remove('drag'); xt.classList.remove('show', 'near'); dragging = false; host.classList.remove('dragging');
      if (!dd.moved) { if (!cancelled) (rec.collapsed ? expand(rec) : collapse(rec)); return; }   // tap: open, or fold the open one away
      if (dd.near && !cancelled) {
        if (dd.row) dismiss(rec); else [...recs.values()].filter(o => o.collapsed && o.bub).forEach(dismiss);
        return;
      }
      if (!dd.row) {                                    // floating: the whole stack snaps to the nearest edge
        stack.side = b.offsetLeft + S / 2 < vw() / 2 ? 'l' : 'r';
        stack.y = clamp(b.offsetTop - (rec.step || 0) * STEPY, TOP, vh() - S - BOTTOM);
      }
      layout();                                         // in the row: spring back into place
    };
    b.addEventListener('pointerup', e => up(e, false));
    b.addEventListener('pointercancel', e => up(e, true));
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); rec.collapsed ? expand(rec) : collapse(rec); } });
  };

  /* ───────── resume sheet: one continuous scroll, chips jump to a section, name joins the summary ───────── */
  const resumeSheet = el => {
    let lock = 0, spyFrame = 0;
    const views = () => [...el.querySelectorAll('.rv-view')];
    const mark = name => {
      el.querySelectorAll('.rv-item').forEach(it => {
        const on = it.dataset.view === name;
        if (it.getAttribute('aria-selected') === String(on)) return;
        it.setAttribute('aria-selected', String(on)); it.tabIndex = on ? 0 : -1;
        const tree = it.closest('.rv-tree');
        if (on && tree) tree.scrollTo({ left: tree.scrollLeft + it.getBoundingClientRect().left - tree.getBoundingClientRect().left - (tree.clientWidth - it.offsetWidth) / 2, behavior: still() ? 'auto' : 'smooth' });
      });
    };
    const go = name => {
      const sc = el.querySelector('.rv-scroll');
      const run = () => {
        const v = el.querySelector('#rv-view-' + name);
        if (!v || !sc) return;
        lock = Date.now() + 800; mark(name);
        sc.scrollTo({ top: sc.scrollTop + v.getBoundingClientRect().top - sc.getBoundingClientRect().top - 4, behavior: still() ? 'auto' : 'smooth' });
      };
      if (sc && sc.offsetParent === null) {               // PDF view is showing: switch back to the text first
        const t = el.querySelector('.rv-mode[data-mode="text"]'); if (t) t.click();
        requestAnimationFrame(run);
      } else run();
    };
    el.addEventListener('click', e => {                   // capture: the viewer's own tab switching is replaced by scrolling
      if (!mq.matches) return;
      const it = e.target.closest && e.target.closest('.rv-item');
      if (!it) return;
      e.preventDefault(); e.stopPropagation(); go(it.dataset.view);
    }, true);
    el.addEventListener('scroll', e => {                  // scroll-spy keeps the highlighted chip in step
      const sc = e.target;
      if (!mq.matches || !sc.classList || !sc.classList.contains('rv-scroll') || spyFrame) return;
      spyFrame = requestAnimationFrame(() => {
        spyFrame = 0;
        if (!mq.matches || Date.now() < lock || !sc.isConnected) return;
        const vs = views(), base = sc.getBoundingClientRect().top + 24;
        let cur = null;
        vs.forEach(v => { if (v.getBoundingClientRect().top <= base) cur = v; });
        if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4) cur = vs[vs.length - 1];
        if (cur) mark(cur.id.replace('rv-view-', ''));
      });
    }, true);

    const prep = () => {                                  // idempotent: runs until the viewer's markup is in the window
      if (!mq.matches) return false;
      const ng = el.querySelector('.btn-github'); if (ng) ng.remove();                  // no "open in new tab"
      const box = el.querySelector('.rv-profile > div');
      if (!box) return false;
      if (!box.querySelector('.rv-person') && !box.querySelector('.adr-rv-name')) {   // the viewer's own <h2 class="rv-person"> is the name
        const t = el.querySelector('.rv-title'), h = document.createElement('h2');
        h.className = 'rv-h adr-rv-name'; h.textContent = t ? t.textContent.trim() : 'John Paul De Leon';
        box.insertBefore(h, box.firstChild);
      }
      return true;
    };
    if (!prep()) {
      const mo = new MutationObserver(() => { if (prep()) mo.disconnect(); });
      mo.observe(el, { childList: true, subtree: true });
    }
  };

  /* ───────── decorate project / certificate windows ───────── */
  /* a sheet = any element that gets a bubble: a .wm-window (setup below) or a custom one such as the chat (window.adrBubbles.add) */
  const register = o => {
    const el = o.el;
    if (!o.id || !el || recs.has(o.id)) return recs.get(o.id) || null;
    const rec = {
      id: o.id, el, kind: o.kind || o.id.split(':')[0], collapsed: false, seq: 0, step: 0, bub: null, tx: 0, ty: 0, ts: R,
      icon: o.icon || 'fa-solid fa-window-maximize', iconHTML: o.iconHTML || '', title: o.title || o.id, close: o.close || null
    };
    recs.set(o.id, rec);
    el.classList.add('adr-sheet');
    makeBubble(rec);
    recs.forEach(x => { if (x !== rec && !x.collapsed && mq.matches) collapse(x); });   // opening a new one folds the old one away
    fit(rec); layout();

    if (!o.close) new MutationObserver(() => fit(rec)).observe(el, { attributes: true, attributeFilter: ['style'] });   // app.js resized it
    else {                                                                                                              // custom sheet: refit when the keyboard comes and goes
      el.addEventListener('focusin', () => fit(rec));
      el.addEventListener('focusout', () => setTimeout(() => fit(rec), 80));
    }

    /* swipe the title bar down to fold the sheet into its bubble */
    const bar = o.bar || el.querySelector('.wm-titlebar');
    if (bar) {
      let sy = null;
      const end = () => { sy = null; el.style.translate = ''; };
      bar.addEventListener('pointerdown', e => { if (mq.matches && !e.target.closest('.wm-btn,button')) sy = e.clientY; });
      bar.addEventListener('pointermove', e => {
        if (sy == null) return;
        const dy = e.clientY - sy;
        el.style.translate = dy > 0 ? '0 ' + Math.min(dy, 120) * 0.6 + 'px' : '';
        if (dy > 70) { end(); collapse(rec); }
      });
      bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
    }
    return rec;
  };

  const setup = el => {
    const id = el.getAttribute('data-wm-app');
    if (!id || !KINDS.test(id) || recs.has(id)) return;
    const ic = el.querySelector('.wm-title i');
    const rec = register({ id, el, icon: ic ? ic.className : '', title: el.getAttribute('aria-label') || id });
    if (rec && rec.kind === 'resume') resumeSheet(el);
  };

  const teardown = id => {
    const rec = recs.get(id); if (!rec) return;
    clearTimeout(rec.tipT);
    if (rec.bub) rec.bub.remove();
    recs.delete(id);
    rec.el.classList.remove('adr-bubbled');
    layout();
  };

  /* ───────── wiring ───────── */
  const start = layer => {
    build();
    window.adrBubbles = {                               // used by chatbot.js (Ask Jampol) to become a chat head too
      add: register, remove: teardown,
      has: id => recs.has(id),
      closeAll: () => {                                 // theme change / restart: close every sheet, tracked or not
        const done = new Set();
        [...recs.values()].forEach(r => {
          done.add(r.el);
          if (r.closing) return; r.closing = true; setTimeout(() => { r.closing = false; }, 800);
          try { if (r.close) r.close(); else { const c = r.el.querySelector('.wm-close'); if (c) c.click(); } } catch (e) { /* ignore */ }
        });
        document.querySelectorAll('.wm-window').forEach(w => { if (done.has(w)) return; const c = w.querySelector('.wm-close'); if (c) c.click(); });
      },
      open: id => { const r = recs.get(id); if (r) expand(r); },
      isCollapsed: id => { const r = recs.get(id); return !!(r && r.collapsed); },
      badge: (id, on) => { const r = recs.get(id); if (r && r.bub) r.bub.classList.toggle('unread', !!on); }
    };
    document.dispatchEvent(new Event('adr:bubbles'));
    new MutationObserver(list => list.forEach(m => {
      m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.matches('.wm-window')) setup(n); });
      m.removedNodes.forEach(n => { if (n.nodeType === 1 && n.matches('.wm-window')) teardown(n.getAttribute('data-wm-app')); });
    })).observe(layer, { childList: true });
    layer.querySelectorAll('.wm-window').forEach(setup);

    /* tapping that project in the Projects grid while it is folded away opens it */
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('[data-app]');
      const rec = a && recs.get(a.getAttribute('data-app'));
      if (rec && rec.collapsed) expand(rec);
    }, true);

    /* Messenger-style: while a sheet is open, a tap anywhere outside it (home, notches, top panel, margins) folds it into its
       bubble. Only the sheet itself and the bubbles are "inside" (tapping a bubble swaps or folds through its own handler).
       Real controls (notches, panel, anything that opens an app) still do their job on that same tap; a tap on plain
       content is swallowed, so it only dismisses and doesn't also press whatever sat behind the sheet. */
    const CONTROLS = '#adr-top, .adr-nav, [data-app], [data-toolbox-open], button, a, input';
    document.addEventListener('pointerdown', e => {
      if (!mq.matches || e.button > 0 || !e.target.closest) return;
      const rec = active();
      if (!rec || rec.el.contains(e.target) || e.target.closest('#adr-bubbles')) return;
      collapse(rec);
      if (e.target.closest(CONTROLS)) return;
      const swallow = ev => { ev.stopPropagation(); ev.preventDefault(); };
      document.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => document.removeEventListener('click', swallow, true), 450);
    }, true);

    let bubbleResizeFrame = 0, bubbleResizeLayout = false;
    const scheduleBubbleResize = withLayout => {
      bubbleResizeLayout = bubbleResizeLayout || withLayout;
      if (bubbleResizeFrame) return;
      bubbleResizeFrame = requestAnimationFrame(() => {
        bubbleResizeFrame = 0;
        recs.forEach(fit);
        if (bubbleResizeLayout) { bubbleResizeLayout = false; layout(); }
      });
    };
    window.addEventListener('resize', () => scheduleBubbleResize(true));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => scheduleBubbleResize(false));
    const sync = () => { if (!mq.matches) recs.forEach(r => expand(r, true)); layout(); };   // back on desktop: every window opens normally
    mq.addEventListener ? mq.addEventListener('change', sync) : mq.addListener(sync);
  };

  const boot = () => {
    const layer = document.getElementById('wm-layer');
    if (layer) start(layer); else setTimeout(boot, 250);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
;/* Android: swipe left/right through Home > Resume > Projects */
(() => {
  const mq = matchMedia('(max-width:768px),(hover:none) and (pointer:coarse) and (orientation:portrait) and (max-width:1100px),(hover:none) and (pointer:coarse) and (max-height:500px)');
  const PAGES = [null, 'resume', 'portfolio'];
  const SKIP = 'input,textarea,select,video,audio,[contenteditable],.wm-titlebar,#adr-bubbles,.adr-shade,.adr-nav,.jpt,.qm-window,.qm-sheet,.um-sheet,.glightbox-container';
  const sheet = () => document.querySelector('.wm-window.adr-sheet:not(.adr-bubbled):not(.is-minimized)');
  const scrollsX = el => {
    for (; el && el !== document.body; el = el.parentElement)
      if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
    return false;
  };
  const slide = (el, dir) => {
    if (el && !matchMedia('(prefers-reduced-motion:reduce)').matches)
      el.animate([{ transform: `translateX(${dir * 48}px)`, opacity: .4 }, { transform: 'none', opacity: 1 }],
        { duration: 240, easing: 'cubic-bezier(.2,0,0,1)' });
  };
  const go = dir => {
    const cur = sheet(), i = PAGES.indexOf(cur ? cur.dataset.wmApp : null), next = i + dir;
    if (!cur) return;                                     // on the home screen: swipes open nothing
    const nav = document.querySelector('.adr-nav');
    if (i < 0 || next < 0 || next >= PAGES.length || !nav) return;
    // a press on the nav folds the open sheet, same as tapping it
    nav.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    if (!PAGES[next]) return slide(document.getElementById('adr-home'), dir);
    nav.querySelector(`[data-app="${PAGES[next]}"]`)?.click();
    requestAnimationFrame(() => slide(sheet(), dir));
  };
  let s = null;
  addEventListener('touchstart', e => {
    const t = e.target;
    s = mq.matches && e.touches.length === 1 && t.closest && t.closest('#adr,.wm-window') && !t.closest(SKIP) && !scrollsX(t)
      ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null;
  }, { capture: true, passive: true });
  addEventListener('touchmove', e => { if (e.touches.length > 1) s = null; }, { capture: true, passive: true });
  addEventListener('touchcancel', () => { s = null; }, { capture: true, passive: true });
  addEventListener('touchend', e => {
    if (!s) return;
    const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y, quick = Date.now() - s.t < 600;
    s = null;
    // ignore mostly-vertical drags
    if (quick && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.7) go(dx < 0 ? 1 : -1);
  }, { capture: true, passive: true });
})();

/* ═════════════ Android HyprXpand: second page of the Quick Settings panel (swipe left / right) ═════════════ */
(() => {
  'use strict';
  const shade = document.getElementById('adr-shade'), H = window.HyperX;
  if (!shade || !H) return;
  const host = shade.querySelector('.adr-sh-in'), main = host.querySelector('.adr-sh-pane'), cs = main.querySelector('.adr-cs input');
  const root = document.documentElement;
  const ic = n => `<i class="fa-solid fa-${n}" aria-hidden="true"></i>`;
  const btn = (a, i, t) => `<button type="button" data-x="${a}" aria-label="${t}">${ic(i)}</button>`;
  const pill = (a, i, t) => `<button type="button" class="ax-pill" data-x="${a}">${ic(i)}<span>${t}</span></button>`;
  const range = (a, i, min, max, t, r, rt) => `<div class="hx-row"><label>${ic(i)}<input type="range" data-x="${a}" min="${min}" max="${max}" aria-label="${t}"></label><button type="button" class="hx-reset" data-x="${r}" aria-label="${rt}" title="${rt}">${ic('rotate-left')}</button></div>`;
  const x = document.createElement('div');
  x.className = 'ax-pane'; x.inert = true;
  x.innerHTML = `<div class="ax-clocks hx-clocks"></div>
    <div class="ax-pills">${pill('anim', 'play', 'Animations')}${pill('wall', 'user-astronaut', 'Wallpaper')}${pill('theme', 'palette', 'Theme')}${pill('john', 'gamepad', 'John off the wall')}</div>
    <div class="hx-low">${range('vol', 'volume-low', 0, 100, 'Music volume', 'vreset', 'Reset volume')}${range('con', 'circle-half-stroke', 70, 130, 'Contrast', 'creset', 'Reset contrast')}</div>
    <section class="ax-media" aria-label="Media player">
      <div class="ax-row"><span class="ax-art"><img alt="" hidden>${ic('music')}</span><span class="ax-meta"><b></b><small></small></span>${btn('shuf', 'shuffle', 'Shuffle')}${btn('play', 'play', 'Play')}</div>
      <div class="ax-row">${btn('prev', 'backward-step', 'Previous')}<div class="ax-seek" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100"><svg aria-hidden="true"><path class="ax-rest"/><path class="ax-done"/><circle r="6" cy="12"/></svg></div>${btn('next', 'forward-step', 'Next')}</div>
    </section>`;
  const foot = main.querySelector('.adr-foot').cloneNode(true);          // same CAVA bars, same tap-to-close
  foot.classList.add('ax-foot');
  host.append(x, foot);
  const q = s => x.querySelector(s);
  H.addClocks(q('.ax-clocks'));
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  let page = 0, drag = null, scrub = null, raf = 0, phase = 0;
  const live = () => page === 1 && shade.classList.contains('open');

  function wave() {
    const s = H.state(), w = q('.ax-seek').clientWidth - 12;
    if (w <= 0) return;
    const r = scrub !== null ? scrub : s.len ? Math.min(1, s.pos / s.len) : 0, end = 6 + w * r;
    let d = 'M6 12';
    for (let i = 6; i <= end; i += 3) d += 'L' + i + ' ' + (12 + (s.playing ? 3 : 0) * Math.sin(i / 5 - phase)).toFixed(1);
    q('.ax-done').setAttribute('d', d);
    q('.ax-rest').setAttribute('d', 'M' + end + ' 12H' + (w + 6));
    q('circle').setAttribute('cx', end);
    q('.ax-seek').setAttribute('aria-valuenow', Math.round(r * 100));
  }
  function loop() {
    raf = 0;
    if (!live() || !H.state().playing || still.matches || root.classList.contains('fx-off') || document.hidden) return;
    phase += .12; wave(); raf = requestAnimationFrame(loop);
  }
  function paint() {
    if (!shade.classList.contains('open')) return;
    const s = H.state(), off = root.classList.contains('fx-off'), img = q('.ax-art img');
    q('.ax-meta b').textContent = s.title; q('.ax-meta small').textContent = s.artist;
    if (s.art && img.getAttribute('src') !== s.art) { img.src = s.art; img.hidden = false; }
    const icon = (a, n) => { q(`[data-x=${a}] i`).className = 'fa-solid fa-' + n; };
    icon('play', s.playing ? 'pause' : 'play'); q('[data-x=play]').setAttribute('aria-label', s.playing ? 'Pause' : 'Play');
    icon('anim', off ? 'pause' : 'play');
    q('[data-x=anim]').setAttribute('aria-pressed', !off);
    q('[data-x=shuf]').setAttribute('aria-pressed', s.shuffle);
    q('[data-x=wall] span').textContent = s.wall;
    q('[data-x=wall]').setAttribute('aria-pressed', s.wall !== 'Original');
    q('[data-x=theme]').setAttribute('aria-pressed', !!(window.SiteTheme && SiteTheme.isLight()));
    q('[data-x=theme] span').textContent = window.SiteTheme ? SiteTheme.name() : 'Theme';
    [['vol', s.vol, 0, 100], ['con', +cs.value, 70, 130]].forEach(([a, v, lo, hi]) => { const e = q(`input[data-x=${a}]`); e.value = v; e.style.setProperty('--p', (v - lo) / (hi - lo) * 100 + '%'); });
    q('[data-x=vreset]').disabled = s.vol === 30;
    q('[data-x=creset]').disabled = +cs.value === 100;
    wave(); if (!raf) loop();
  }
  /* The panel keeps Normal Expand's size. Clocks take the height that is left; very short screens scale the page. */
  function fit() {
    if (!shade.classList.contains('open')) return;
    const box = q('.ax-clocks'), h = parseFloat(getComputedStyle(shade).getPropertyValue('--adr-open-h')) || innerHeight / 2;
    x.style.zoom = ''; x.classList.remove('ax-short');
    const other = [...x.children].reduce((n, c) => n + (c === box ? 0 : c.offsetHeight), 0) + 74;
    const room = h - other;
    x.classList.toggle('ax-short', room < 140);
    x.style.setProperty('--ax-face', Math.max(40, room < 140 ? Math.min(72, room - 6) : Math.min(104, room - 66)) + 'px');
    const need = other + box.offsetHeight;
    if (need > h) x.style.zoom = h / need;
    wave();
  }
  /* a = Normal Expand, b = HyprXpand, in % of the panel width */
  const put = (a, b) => { host.style.setProperty('--ax-a', a + '%'); host.style.setProperty('--ax-b', b + '%'); };
  function go(n, off = n ? -1 : 1) {                       // off: the side the hidden page rests on
    page = n; host.classList.remove('ax-drag');
    put(n ? off * 100 : 0, n ? 0 : off * 100);
    const open = shade.classList.contains('open');
    main.inert = !open || n === 1; x.inert = !open || n === 0;
    if (n === 1) { H.tickClocks(); H.paintClocks(); paint(); }
  }

  host.addEventListener('touchstart', e => {
    drag = null;
    if (!shade.classList.contains('open') || e.touches.length !== 1 || e.target.closest('input, .adr-cs, .hx-row, .ax-seek')) return;
    const t = e.touches[0];
    drag = { x: t.clientX, y: t.clientY, t: e.timeStamp, dx: 0, on: false };
  }, { passive: true });
  host.addEventListener('touchmove', e => {
    if (!drag) return;
    const dx = e.touches[0].clientX - drag.x, dy = e.touches[0].clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.2) { drag = null; return; }
      drag.on = true; host.classList.add('ax-drag'); fit(); paint();
    }
    drag.dx = dx;
    if (e.cancelable) e.preventDefault();
    const d = Math.max(-1, Math.min(1, dx / host.clientWidth)) * 100, other = d < 0 ? d + 100 : d - 100;
    if (page) put(other, d); else put(d, other);
  }, { passive: false });
  let swiped = 0;
  const end = e => {
    const d = drag; drag = null;
    if (!d || !d.on) return;
    e.stopPropagation(); swiped = Date.now();                          // not also a swipe-up-to-close or a tap
    const far = Math.abs(d.dx) > host.clientWidth * .28 || (Math.abs(d.dx) > 40 && Math.abs(d.dx) / (e.timeStamp - d.t) > .5);
    const dir = d.dx < 0 ? -1 : 1;
    if (e.type === 'touchend' && far) go(1 - page, dir); else go(page, -dir);
  };
  host.addEventListener('touchend', end);
  host.addEventListener('touchcancel', end);
  host.addEventListener('click', e => { if (Date.now() - swiped < 350) { e.preventDefault(); e.stopPropagation(); } }, true);

  const close = () => shade.querySelector('.adr-grab').click();
  let openedAt = 0;
  foot.addEventListener('click', () => { if (Date.now() - openedAt > 450) close(); });
  foot.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close(); } });
  x.addEventListener('click', e => {
    const b = e.target.closest('button[data-x]');
    if (!b) return;
    const k = b.dataset.x;
    if (k === 'theme' || k === 'wall') { b.classList.remove('ax-flip'); void b.offsetWidth; b.classList.add('ax-flip'); }
    if (k === 'anim') H.anim(); else if (k === 'wall') H.wall();
    else if (k === 'theme') { if (window.SiteTheme) setTimeout(() => { SiteTheme.next(); paint(); }, 320); }      // let the switch play first
    else if (k === 'john') { close(); setTimeout(() => window.openHobbies && openHobbies(), 0); }
    else if (k === 'vreset') H.setVol(30);
    else if (k === 'creset') { cs.value = 100; cs.dispatchEvent(new Event('input')); cs.dispatchEvent(new Event('change')); }
    else if (k === 'play') H.toggle(); else if (k === 'prev') H.prev(); else if (k === 'next') H.next(); else if (k === 'shuf') H.shuffle();
    paint();
  });
  x.addEventListener('input', e => {
    const k = e.target.dataset.x, v = e.target.value;
    if (k === 'vol') H.setVol(v);
    else { cs.value = v; cs.dispatchEvent(new Event('input')); cs.dispatchEvent(new Event('change')); }
    paint();
  });
  const seek = q('.ax-seek');
  const at = e => { const r = seek.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
  seek.addEventListener('pointerdown', e => { seek.setPointerCapture(e.pointerId); scrub = at(e); wave(); });
  seek.addEventListener('pointermove', e => { if (scrub !== null) { scrub = at(e); wave(); } });
  seek.addEventListener('pointerup', e => { const r = at(e); scrub = null; H.seek(r); wave(); });
  seek.addEventListener('pointercancel', () => { scrub = null; wave(); });
  seek.addEventListener('keydown', e => { const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key], s = H.state(); if (d && s.len) { e.preventDefault(); H.seek(Math.max(0, s.pos + d) / s.len); } });
  ['touchstart', 'touchmove', 'touchend'].forEach(t => x.querySelectorAll('input, .ax-seek').forEach(el => el.addEventListener(t, e => e.stopPropagation(), { passive: true })));

  document.addEventListener('hx:sync', () => { if (live()) paint(); });
  setInterval(() => { if (live() && !document.hidden) H.tickClocks(); }, 1000);
  new MutationObserver(() => { if (live()) { H.paintClocks(); paint(); fit(); } }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  let was = false;
  new MutationObserver(() => {
    const open = shade.classList.contains('open');
    if (open === was) { if (open) fit(); return; }   // panel height changed: refit
    was = open;
    if (open) { openedAt = Date.now(); go(0); requestAnimationFrame(fit); } else { x.inert = true; setTimeout(() => { if (!was) go(0); }, 600); }
  }).observe(shade, { attributes: true, attributeFilter: ['class', 'style'] });
  addEventListener('resize', () => requestAnimationFrame(fit));
})();

/* ═════════════ Jampol "1 New Message" notification (Normal Expand). The chatbot keeps the only conversation:
   this reads its messages and replies through its own input and Send button. ═════════════ */
(() => {
  'use strict';
  const shade = document.getElementById('adr-shade'), list = shade && shade.querySelector('.adr-list');
  if (!list) return;
  const card = document.createElement('div');
  card.className = 'jn';
  card.innerHTML = `<div class="jn-top"><button type="button" class="jn-open"><i class="fa-solid fa-user-astronaut" aria-hidden="true"></i><span><b>Jampol <em>1 New Message</em></b><small>Hi there! 👋 I'm Jampol. Ask me anything about my work.</small></span></button><button type="button" class="jn-reply" aria-expanded="false">Reply</button></div>
    <form class="jn-form" hidden><input type="text" maxlength="200" placeholder="Reply to Jampol" aria-label="Reply to Jampol" enterkeyhint="send" autocomplete="off"><button type="submit" aria-label="Send" disabled><i class="fa-solid fa-paper-plane" aria-hidden="true"></i></button></form>`;
  list.prepend(card);
  const form = card.querySelector('form'), input = form.querySelector('input'), sendBtn = form.querySelector('button'), reply = card.querySelector('.jn-reply');
  let unread = true, seen = 0, root = null;
  const bubbles = () => window.adrBubbles;
  const viewing = () => !!root && root.classList.contains('open') && !(bubbles() && bubbles().has('chat') && bubbles().isCollapsed('chat'));
  const collapseReply = () => { form.hidden = true; input.value = ''; sendBtn.disabled = true; reply.setAttribute('aria-expanded', 'false'); shade.classList.remove('replying'); };
  function paint() {
    card.hidden = false;                                  // stays as the way into Jampol
    card.querySelector('em').hidden = !unread;
    shade.classList.add('has-jn');
    if (!unread) collapseReply();
    if (bubbles() && bubbles().has('chat')) bubbles().badge('chat', unread);
  }
  function read() {
    const lines = [...root.querySelectorAll('.jpt-out .jpt-ln:not(.u)')].filter(l => !l.querySelector('.jpt-wait'));
    const last = lines[lines.length - 1];
    if (viewing()) unread = false; else if (lines.length > seen) unread = true;
    seen = lines.length;
    if (last && last.textContent.trim()) card.querySelector('small').textContent = last.textContent.trim();
    paint();
  }
  const wait = setInterval(() => {                       // chatbot.js loads after the page does
    const out = document.querySelector('.jpt-out');
    if (!out) return;
    clearInterval(wait);
    root = out.closest('.jpt');
    new MutationObserver(read).observe(out, { childList: true, subtree: true, characterData: true });
    const state = new MutationObserver(() => { if (viewing()) { unread = false; paint(); } });
    [root, root.querySelector('#jpt-win')].forEach(el => el && state.observe(el, { attributes: true, attributeFilter: ['class'] }));
    read();
  }, 500);
  function openChat(text) {
    if (!window.jptOpen) return;
    shade.querySelector('.adr-grab').click();             // close the panel
    jptOpen();
    const box = document.querySelector('.jpt-in input'), go = document.querySelector('.jpt-send');
    if (text && box && go) { box.value = text; box.dispatchEvent(new Event('input')); go.click(); }
  }
  card.querySelector('.jn-open').addEventListener('click', () => openChat());
  reply.addEventListener('click', () => { form.hidden = false; reply.setAttribute('aria-expanded', 'true'); shade.classList.add('replying'); input.focus(); list.scrollTop = 0; });
  input.addEventListener('input', () => { sendBtn.disabled = !input.value.trim(); });
  form.addEventListener('submit', e => { e.preventDefault(); const text = input.value.trim(); if (text) openChat(text); });
  new MutationObserver(() => { if (!shade.classList.contains('open') && !form.hidden) collapseReply(); }).observe(shade, { attributes: true, attributeFilter: ['class'] });
  paint();
})();
