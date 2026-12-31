/*!
 * chatbot.js - "Ask Jampol", a chat box for jpldeleon.github.io
 * Embed: <script src="assets/js/min/chatbot.min.js" defer></script> before </body>
 */
(() => {
  'use strict';
  if (window.__jpt) return;
  window.__jpt = true;

  /* answers come from the Cloudflare Worker, which holds the facts and the personality */
  const API = 'https://jampol.jpldeleon-paul.workers.dev/chat';
  const convo = [];   // recent turns, sent along so follow-up questions make sense

  const norm = s => s.toLowerCase().replace(/[^a-z0-9+#.\- ]+/g, ' ').replace(/\s+/g, ' ').trim();

  const ICON = new URL(
  'assets/img/astrobot.webp',
  window.location.href
).href;

  const css = `
/* Palette hierarchy (all from the site's theme variables, so every theme and light/dark variant follows):
   window = --surface-color, conversation = --surface-sunken-color, assistant bubble = --surface-color,
   user bubble + composer + menu = --surface-raised-color. Solid, matte: no borders, lines, gradients, blur or shadows. */
.jpt{--win:var(--surface-color);--well:var(--surface-sunken-color);--raise:var(--surface-raised-color);--hov:color-mix(in srgb,var(--raise) 88%,var(--default-color));--hov2:color-mix(in srgb,var(--win) 88%,var(--default-color));--hov3:color-mix(in srgb,var(--raise) 80%,var(--default-color));--fg:var(--default-color);--hd:var(--heading-color);--dim:var(--muted-color);--ac:var(--accent-color);--on:var(--on-accent-color);--cm:var(--typed-color);
  font-family:inherit;font-size:13.5px;line-height:1.6;color:var(--fg);position:fixed;left:0;right:0;top:var(--jpt-top,0px);height:var(--jpt-vh,100%);z-index:2147483000;display:none;align-items:flex-end;justify-content:center;padding:16px 16px var(--jpt-bot,64px)}
.jpt,.jpt *{box-sizing:border-box}
.jpt.open{display:flex}
.jpt-svg{position:absolute;width:0;height:0;overflow:hidden;pointer-events:none}
.jpt{pointer-events:none}
.jpt-win{pointer-events:auto}
.jpt-back{display:none!important}

/* the applet: one solid surface, centered above the taskbar */
.jpt-win{position:relative;display:flex;flex-direction:column;width:min(560px,100%);height:min(560px,100%);max-height:none;padding:0!important;margin:0!important;background:var(--win);border:0;border-radius:16px;box-shadow:none;overflow:visible;animation:jpt-in .15s ease-out}
@keyframes jpt-in{from{opacity:0}to{opacity:1}}

/* taskbar mode (desktop): the applet rises from the taskbar launcher */
.jpt.jpt-tb{justify-content:flex-start;padding-left:var(--jpt-left,16px);pointer-events:none}
.jpt.jpt-tb .jpt-win{pointer-events:auto;transform-origin:bottom right;animation-name:jpt-rise}
@keyframes jpt-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}

/* header: avatar, name, existing controls */
.jpt-bar{display:flex;align-items:center;gap:10px;padding:12px 12px 10px 16px;flex:none}
.jpt-ico{display:block;width:30px;height:30px;flex:none;object-fit:contain;filter:url(#jpt-tint);user-select:none;-webkit-user-drag:none}
.jpt-ttl{flex:1;min-width:0;display:flex;align-items:center;line-height:1.25}
.jpt-ttl b{font-weight:600;font-size:15px;color:var(--hd)}
.jpt-ib{background:none;border:0;padding:0;color:var(--dim);width:32px;height:32px;display:grid;place-items:center;border-radius:8px;cursor:pointer;flex:none;transition:background-color .15s ease,color .15s ease}
.jpt-ib svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.jpt-ib:hover{color:var(--fg);background:var(--hov2)}
.jpt-ib:focus-visible{outline:0;color:var(--on);background:var(--ac)}

/* conversation: a recessed surface inside the applet */
.jpt-out{flex:1 1 0;min-height:0;overflow-y:auto;margin:0 12px;padding:16px 14px;display:flex;flex-direction:column;gap:10px;border-radius:12px;background:var(--well);overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--raise) transparent}
.jpt-out::-webkit-scrollbar{width:6px}.jpt-out::-webkit-scrollbar-thumb{background:var(--raise);border-radius:3px}
.jpt-ln{margin:0;padding:10px 14px;max-width:92%;overflow-wrap:anywhere;border-radius:12px;background:var(--win);color:var(--fg);align-self:flex-start}
.jpt-ln.u{align-self:flex-end;background:var(--raise);max-width:85%}
.jpt-ln b{color:var(--hd);font-weight:600}
.jpt-li{display:block;padding-left:2ch;text-indent:-2ch;margin:3px 0}
.jpt-gap{display:block;height:8px}
.jpt-ln code{font-family:ui-monospace,Menlo,Consolas,monospace;color:var(--cm);background:var(--well);padding:1px 5px;border-radius:4px}

/* hyperlinks: same colour as the text, no underline or marker. Accent colour on hover/focus only. */
.jpt .jpt-ln a{color:inherit;text-decoration:none;border-radius:3px;transition:color .18s ease}
.jpt .jpt-ln a:hover{color:var(--ac)}
.jpt .jpt-ln a:focus-visible{outline:0;color:var(--on);background:var(--ac)}
/* in-answer command links share that behaviour; a tonal background keeps them recognisable as tappable */
.jpt .jpt-ln .jpt-cmd{font:inherit;color:inherit;background:var(--well);border:0;margin:0;padding:0 6px;border-radius:5px;cursor:pointer;text-align:left;text-decoration:none;transition:color .18s ease}
.jpt .jpt-ln .jpt-cmd:hover{color:var(--ac)}
.jpt .jpt-ln .jpt-cmd:focus-visible{outline:0;color:var(--on);background:var(--ac)}


/* flat, solid surface shared with the notch; tonal bubbles; conversation rests above the input */
html:root body .jpt .jpt-win.jpt-win:not(#_){--jpt-base:var(--ui,var(--shell-surface,var(--surface-color)));background:var(--jpt-base)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
html:root body .jpt .jpt-win .jpt-out:not(#_){background:transparent!important}
html:root body .jpt .jpt-win .jpt-out .jpt-ln:not(#_){background:color-mix(in srgb,var(--default-color) 9%,var(--jpt-base))!important;color:var(--default-color);border:0;box-shadow:none}
html:root body .jpt .jpt-win .jpt-out .jpt-ln.u:not(#_){background:color-mix(in srgb,var(--accent-color) 22%,var(--jpt-base))!important}
.jpt-out>:first-child{margin-top:auto}

/* composer: + on the left, the field in the middle, send on the right */
.jpt-comp{position:relative;flex:none;padding:10px 12px 12px}
.jpt-in{display:flex;align-items:center;gap:4px;min-height:54px;padding:6px 8px;border-radius:16px;background:var(--hov);border:0;transition:background-color .15s ease}
.jpt-in:focus-within{background:var(--hov3)}
.jpt-in input{flex:1;min-width:0;height:40px;padding:0 6px;background:none;border:0;outline:0;box-shadow:none;color:var(--fg);font:inherit;font-size:14px;caret-color:var(--ac)}
.jpt-in input::placeholder{color:var(--dim)}
.jpt-in .jpt-ib{width:38px;height:38px;border-radius:10px}
.jpt-in .jpt-ib svg{width:18px;height:18px}
.jpt-plus[aria-expanded=true]{color:var(--on);background:var(--ac)}
.jpt-plus svg{transition:transform .18s ease}
.jpt-plus[aria-expanded=true] svg{transform:rotate(45deg)}
.jpt-send:not(:disabled){color:var(--on);background:var(--ac)}
.jpt-send:not(:disabled):hover{color:var(--on);background:var(--ac);filter:brightness(1.08)}
.jpt-send:disabled{opacity:.45;cursor:default}

/* + menu: compact capability list above the composer */
.jpt-menu{position:fixed;left:var(--jpt-mx,12px);bottom:var(--jpt-my,64px);z-index:5;pointer-events:auto;width:248px;max-width:calc(100vw - 16px);max-height:min(372px,64vh);overflow-y:auto;padding:6px;margin:0;list-style:none;border-radius:14px;background:var(--hov);scrollbar-width:thin;scrollbar-color:var(--dim) transparent;animation:jpt-in .12s ease-out}
.jpt-menu[hidden]{display:none}
.jpt-mh{padding:6px 10px 4px;font-size:11.5px;color:var(--dim)}
.jpt-mi{display:flex;align-items:center;gap:10px;width:100%;padding:5px 10px;border:0;border-radius:9px;background:none;color:var(--fg);font:inherit;font-size:13px;text-align:left;cursor:pointer;transition:background-color .12s ease}
.jpt-mi i{flex:none;width:16px;text-align:center;font-size:13px;color:var(--dim)}
.jpt-mi:hover,.jpt-mi:focus-visible{outline:0;background:var(--hov3);font-weight:600}
.jpt-mi:hover i{color:var(--ac)}
.jpt-mi:focus-visible{color:var(--on);background:var(--ac)}
.jpt-mi:focus-visible i{color:var(--on)}

.jpt-caret{display:inline-block;width:.5em;height:1em;margin-left:1px;vertical-align:text-bottom;background:var(--ac);animation:jpt-blink 1s steps(1) infinite}
@keyframes jpt-blink{50%{opacity:0}}
.jpt-wait{display:flex;align-items:center;gap:8px;color:var(--dim)}
.jpt-wait .jpt-ico{animation:jpt-float 1.6s ease-in-out infinite}
.jpt-hop{display:inline-flex;gap:3px}
.jpt-hop b{width:5px;height:5px;border-radius:50%;background:var(--ac);animation:jpt-hop 1s ease-in-out infinite}
.jpt-hop b:nth-child(2){animation-delay:.15s}.jpt-hop b:nth-child(3){animation-delay:.3s}
@keyframes jpt-float{0%,100%{transform:translateY(2px) rotate(-12deg)}50%{transform:translateY(-3px) rotate(12deg)}}
@keyframes jpt-hop{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-5px);opacity:1}}
@keyframes jpt-d{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}

/* phone (<=768px): same surfaces inside the Android bubble sheet. Flat, no borders, no shadows. */
@media (max-width:768px),(hover:none) and (pointer:coarse) and (orientation:portrait) and (max-width:1100px),(hover:none) and (pointer:coarse) and (max-height:500px){
.jpt.adr-on{display:block;padding:0;pointer-events:none;z-index:2147480000}
.jpt.adr-on .jpt-back{display:none}
.jpt.adr-on .jpt-win{position:fixed;left:var(--adr-left,8px);right:auto;top:var(--adr-top,106px);bottom:auto;width:var(--adr-w,calc(100% - 16px));height:var(--adr-h,calc(100dvh - 232px));max-height:none;padding:0!important;pointer-events:auto;background:var(--win);border:0;border-radius:20px;box-shadow:none;animation:none;overflow:visible}
.jpt.adr-on .jpt-win.adr-bubbled{visibility:hidden;pointer-events:none}
.jpt.adr-on .jpt-bar{min-height:56px;padding:8px 8px 8px 18px}
.jpt.adr-on .jpt-ib{width:40px;height:40px;border-radius:50%}
.jpt.adr-on .jpt-x{display:none}
.jpt.adr-on .jpt-out{padding:14px 12px}
.jpt.adr-on .jpt-ln{max-width:90%;font-size:14px}
.jpt.adr-on .jpt-comp{padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px))}
.jpt.adr-on .jpt-in{min-height:52px}
.jpt.adr-on .jpt-in input{height:100%;font-size:16px}
.jpt.adr-on .jpt-in .jpt-ib{width:40px;height:40px;border-radius:50%}
}
@media (max-width:480px){.jpt{padding:10px 10px var(--jpt-bot,64px)}.jpt-in input{font-size:16px}}
@media (prefers-reduced-motion:reduce){.jpt-win,.jpt-menu,.jpt-wait .jpt-ico,.jpt-hop b,.jpt-caret,.jpt-plus svg{animation:none!important;transition:none!important}.jpt *{scroll-behavior:auto!important;transition:none!important}}
`;

  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* line layout: '• ' lines become hanging-indent bullets, blank lines become a small gap, other lines break with <br> */
  const layout = (a, l) => {
    const t = !l.trim() ? 'g' : /^•\s/.test(l) ? 'li' : 'p';
    const h = t === 'g' ? '<span class="jpt-gap"></span>' : t === 'li' ? '<span class="jpt-li">' + l + '</span>' : l;
    return { out: a.out + (t === 'p' && a.prev === 'p' ? '<br>' : '') + h, prev: t };
  };
  const fmt = s => esc(s)
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (m, label, href) =>
      /\.pdf([?#]|$)/i.test(href)
        /* PDFs download directly instead of opening the browser's PDF viewer */
        ? '<a href="' + href + '" download rel="noopener">' + label + '</a>'
        : '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + label + '</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\{\{([^}]+)\}\}/g, '<button type="button" class="jpt-cmd" data-q="$1">$1</button>')
    .split('\n').reduce(layout, { out: '', prev: '' }).out;

  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'jpt';
  root.innerHTML = `
    <svg class="jpt-svg" aria-hidden="true" focusable="false" width="0" height="0">
      <filter id="jpt-tint" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
        <feFlood id="jpt-tint-flood" flood-color="#83c092" result="flood"/>
        <feBlend in="flood" in2="SourceGraphic" mode="color" result="blend"/>
        <feComposite in="blend" in2="SourceGraphic" operator="in" result="clip"/>
        <feComposite in="clip" in2="SourceGraphic" operator="arithmetic" k1="0" k2="0.55" k3="0.45" k4="0"/>
      </filter>
    </svg>
    <div class="jpt-back"></div>
    <ul class="jpt-menu" id="jpt-menu" role="menu" aria-label="Topics" hidden></ul>
    <section class="jpt-win" id="jpt-win" role="dialog" aria-label="Ask Jampol">
      <div class="jpt-bar">
        <div class="jpt-ttl"><b>Ask Jampol</b></div>
        <button class="jpt-ib jpt-clr" type="button" aria-label="Clear chat" title="Clear chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/></svg></button>
        <button class="jpt-ib jpt-x" type="button" aria-label="Close chat" title="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="jpt-out" role="log" aria-live="polite"></div>
      <div class="jpt-comp">
        <div class="jpt-in">
          <button class="jpt-ib jpt-plus" type="button" aria-label="Choose a topic" title="Topics" aria-haspopup="menu" aria-expanded="false" aria-controls="jpt-menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
<input type="text" id="jpt-chat-input" name="jpt-chat-question" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ask me anything" aria-label="Ask Jampol a question">
          <button class="jpt-ib jpt-send" type="button" aria-label="Send" title="Send" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg></button>
        </div>
      </div>
    </section>`;
  document.body.appendChild(root);
  document.body.appendChild(root.querySelector('.jpt-svg'));

  /* theme-aware (static) tint for the astronaut: follows --accent-color, re-synced when the theme changes */
  const de = document.documentElement;
  const flood = document.getElementById('jpt-tint-flood');
  const tint = () => {
    const c = getComputedStyle(de).getPropertyValue('--accent-color').trim();
    if (c && flood.getAttribute('flood-color') !== c) flood.setAttribute('flood-color', c);
  };
  tint();
  new MutationObserver(tint).observe(de, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  document.addEventListener('click', ev => {
    if (ev.target.closest('[data-theme-choice]')) { requestAnimationFrame(tint); setTimeout(tint, 150); }
  });
  const $ = s => root.querySelector(s);
  const out = $('.jpt-out'), input = $('.jpt-in input');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hist = []; let hi = 0, booted = false;
  let launcher = null;   // the taskbar button (set by mountLauncher)

  /* + menu: the existing sections, each opening its existing answer */
  const MENU = [
    ['About me', 'about', 'fa-user'], ['Experience', 'experience', 'fa-briefcase'], ['Skills', 'skills', 'fa-screwdriver-wrench'],
    ['Projects', 'projects', 'fa-folder-open'], ['Education', 'education', 'fa-graduation-cap'], ['Certifications', 'certs', 'fa-certificate'],
    ['Resume', 'resume', 'fa-file-lines'], ['Contact', 'contact', 'fa-envelope']
  ];
  const menuEl = $('.jpt-menu'), plusBtn = $('.jpt-plus');
  menuEl.innerHTML = '<li role="presentation" class="jpt-mh">Ask about</li>' + MENU.map(m =>
    '<li role="none"><button type="button" role="menuitem" class="jpt-mi" data-q="' + m[1] + '" data-label="' + m[0] + '"><i class="' + (/\bfa-brands\b/.test(m[2]) ? m[2] : 'fa-solid ' + m[2]) + '" aria-hidden="true"></i><span>' + m[0] + '</span></button></li>').join('');
  const menuItems = () => [...menuEl.querySelectorAll('.jpt-mi')];
  const menuOpen = () => !menuEl.hidden;
  let anchor = plusBtn;
  const plusBtns = () => [plusBtn];
  const placeMenu = () => {
    const r = anchor.getBoundingClientRect();
    root.style.setProperty('--jpt-mx', Math.round(Math.max(8, Math.min(r.left, innerWidth - 248 - 8))) + 'px');
    root.style.setProperty('--jpt-my', Math.round(innerHeight - r.top + 8) + 'px');
  };
  const setMenu = (open, back, from) => {
    if (from) anchor = from;
    if (open) placeMenu();
    menuEl.hidden = !open;
    plusBtns().forEach(b => b.setAttribute('aria-expanded', open && b === anchor ? 'true' : 'false'));
    if (open) menuItems()[0].focus();
    else if (back) anchor.focus();
  };
  const plusKeys = ev => {
    if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { toggleMenuFrom(ev.currentTarget, true); ev.preventDefault(); }
    else if (ev.key === 'Escape' && menuOpen()) { setMenu(false, true); ev.stopPropagation(); }
  };
  const toggleMenuFrom = (btn, forceOpen) => {
    if (menuOpen() && anchor === btn && !forceOpen) { setMenu(false); return; }
    if (!isOpen()) toggle(true);
    setMenu(true, false, btn);
  };
  addEventListener('resize', () => { if (menuOpen()) placeMenu(); });
  plusBtn.addEventListener('click', () => toggleMenuFrom(plusBtn));
  plusBtn.addEventListener('keydown', plusKeys);
  menuEl.addEventListener('click', ev => {
    const it = ev.target.closest('.jpt-mi');
    if (!it) return;
    setMenu(false);
    run(it.dataset.q, it.dataset.label);
    focusIn();
  });
  menuEl.addEventListener('keydown', ev => {
    const its = menuItems(), i = its.indexOf(document.activeElement);
    if (ev.key === 'ArrowDown') { its[(i + 1) % its.length].focus(); ev.preventDefault(); }
    else if (ev.key === 'ArrowUp') { its[(i - 1 + its.length) % its.length].focus(); ev.preventDefault(); }
    else if (ev.key === 'Home') { its[0].focus(); ev.preventDefault(); }
    else if (ev.key === 'End') { its[its.length - 1].focus(); ev.preventDefault(); }
    else if (ev.key === 'Escape') { setMenu(false, true); ev.stopPropagation(); ev.preventDefault(); }
    else if (ev.key === 'Tab') setMenu(false);
  });
  document.addEventListener('click', ev => { if (menuOpen() && !ev.target.closest('.jpt-menu,.jpt-plus')) setMenu(false); });

  const print = (html, cls = '') => {
    const p = document.createElement('div');
    p.className = 'jpt-ln ' + cls;
    p.innerHTML = html;
    out.appendChild(p);
    out.scrollTop = out.scrollHeight;
    return p;
  };

  const isOpen = () => root.classList.contains('open');

  /* ───────────── phone: Android-style chat head ─────────────
   * window.adrBubbles comes from lineageos.js (the app-bubbles block). On <=768px this chat registers there as a sheet:
   * it opens under the bubble row, folds into a round astronaut head that stacks with the project heads, shows a red dot when a
   * reply arrives while folded, and closes when its head is dragged to the X. */
  const win = $('#jpt-win'), mqp = matchMedia("(max-width:768px),(hover:none) and (pointer:coarse) and (orientation:portrait) and (max-width:1100px),(hover:none) and (pointer:coarse) and (max-height:500px)");
  const bub = () => window.adrBubbles || null;
  function openHead() {
    const B = bub();
    root.classList.add('open', 'adr-on');
    if (B.has('chat')) B.open('chat');
    else B.add({
      id: 'chat', kind: 'chat', el: win, bar: $('.jpt-bar'), title: 'Ask Jampol', close: closeHead,
      icon: 'fa-solid fa-user-astronaut'
    });
    boot();
  }
  function closeHead() {
    if (typer) typer.skip();
    const B = bub();
    if (B && B.has('chat')) B.remove('chat');
    win.classList.remove('adr-sheet', 'adr-bubbled');
    ['--adr-top', '--adr-h'].forEach(p => win.style.removeProperty(p));
    win.style.translate = '';
    root.classList.remove('open', 'adr-on');
  }

  /* one greeting per page load, never the same as the previous load */
  const GREETINGS = [
    "Hi there! 👋 I'm **Jampol**. It's lovely to have you here. What would you like to know?",
    "Hello, friend! 😊 Thank you for stopping by. I'm **Jampol**, happy to help.",
    "You found me! 🚀 I'm **Jampol**. Ask away, no spacesuit required.",
    "Welcome aboard! 🪐 I'm **Jampol**, your humble guide around this little corner of space.",
    "Hey! Thanks for visiting, it really means a lot. 💚 I'm **Jampol**. What are you curious about?",
    "Beep boop... just kidding, hi! 😄 I'm **Jampol**. Ask me about my work or what I'm into.",
    "Hi, stargazer! ✨ I'm **Jampol**. I'm so glad you orbited by.",
    "Good to see you! I'm **Jampol**. I'll do my best to answer, so ask me anything. 🙂"
  ];
  let last = -1;
  try { last = Number(localStorage.getItem('jpt-greeting') ?? -1); } catch (e) { /* storage blocked */ }
  let pick = Math.floor(Math.random() * GREETINGS.length);
  if (pick === last) pick = (pick + 1) % GREETINGS.length;
  try { localStorage.setItem('jpt-greeting', pick); } catch (e) { /* storage blocked */ }
  const GREETING = GREETINGS[pick];

  function boot() {
    if (booted) return;
    booted = true;
    print(fmt(GREETING), 's');
  }

  /* typewriter for bot replies: reveals text node by node so links, bold and
     command buttons keep working and only appear once the typing reaches them */
  let typer = null;
  function typeInto(el) {
    if (typer) typer.skip();
    const nodes = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      if (!n.nodeValue) continue;
      const p = n.parentElement;
      const host = p && p !== el ? p.closest('button,a,b,code') : null;
      nodes.push({ n, t: n.nodeValue, host: host && el.contains(host) ? host : null });
    }
    const total = nodes.reduce((a, x) => a + x.t.length, 0);
    if (!total) return;
    nodes.forEach(x => { x.n.nodeValue = ''; if (x.host) x.host.style.display = 'none'; });
    const caret = document.createElement('span');
    caret.className = 'jpt-caret';
    const ticks = Math.max(1, Math.min(1600, Math.max(450, total * 10)) / 18);
    const per = Math.max(1, Math.ceil(total / ticks));
    let ni = 0, ci = 0, last = null, timer = 0;
    const finish = () => {
      clearInterval(timer);
      nodes.forEach(x => { x.n.nodeValue = x.t; if (x.host) x.host.style.display = ''; });
      caret.remove();
      out.scrollTop = out.scrollHeight;
      out.setAttribute('aria-busy', 'false');
      if (typer === t) typer = null;
    };
    const step = () => {
      let budget = per;
      while (budget > 0 && ni < nodes.length) {
        const x = nodes[ni];
        if (ci === 0 && x.host) x.host.style.display = '';
        const take = Math.min(budget, x.t.length - ci);
        ci += take; budget -= take; last = x;
        x.n.nodeValue = x.t.slice(0, ci);
        if (ci >= x.t.length) { ni++; ci = 0; }
      }
      if (last) { const ref = last.host || last.n; ref.parentNode.insertBefore(caret, ref.nextSibling); }
      out.scrollTop = out.scrollHeight;
      if (ni >= nodes.length) finish();
    };
    const t = { skip: finish };
    typer = t;
    out.setAttribute('aria-busy', 'true');
    timer = setInterval(step, 18);
    step();
  }
  /* bot output: typed when the window is open, instant when it arrives while closed */
  function say(html, cls = '') {
    const p = print(html, cls);
    const B = bub();
    if (B && B.has('chat') && B.isCollapsed('chat')) B.badge('chat', true);
    if (!reduce && isOpen()) typeInto(p);
    return p;
  }

  function clearChat() {
    if (typer) typer.skip();
    out.innerHTML = '';
    convo.length = 0;
    print(fmt('Fresh start! Ask me anything, or type {{help}} to begin again.'), 's');
    setMenu(false);
  }

  const sendBtn = $('.jpt-send');
  const syncSend = () => { sendBtn.disabled = !input.value.trim(); };
  const send = () => { const v = input.value; input.value = ''; syncSend(); run(v); focusIn(); };
  input.addEventListener('input', syncSend);
  input.addEventListener('keyup', syncSend);
  sendBtn.addEventListener('click', send);
  $('.jpt-clr').addEventListener('click', () => { clearChat(); focusIn(); });
  out.addEventListener('click', ev => { if (typer && !ev.target.closest('a,button')) typer.skip(); });

  /* on phones keep the centered box inside the visible area when the on-screen keyboard is up */
  const vv = window.visualViewport;
  const syncVV = () => {
    if (!vv) return;
    if (vv.scale > 1.01) { root.style.removeProperty('--jpt-top'); root.style.removeProperty('--jpt-vh'); return; }
    root.style.setProperty('--jpt-top', Math.round(vv.offsetTop) + 'px');
    root.style.setProperty('--jpt-vh', Math.round(vv.height) + 'px');
  };
  if (vv) syncVV();

  /* sit the box on the notch's top edge (measured, so it follows the taskbar's real height) */
  const place = () => {
    const tb = document.getElementById('top-panel');
    if (!tb || !isOpen()) return;
    const t = tb.getBoundingClientRect(), r = root.getBoundingClientRect();
    if (t.height && t.top > r.top) root.style.setProperty('--jpt-bot', Math.round(r.bottom - t.top) + 'px');   // flush on the notch's top edge
    /* line the box's right edge up with the launcher, kept inside the screen */
    if (launcher && root.classList.contains('jpt-tb')) {
      const s = launcher.getBoundingClientRect(), w = Math.min(560, innerWidth - 32);
      root.style.setProperty('--jpt-left', Math.round(Math.max(16, Math.min(s.right - w, innerWidth - w - 16))) + 'px');
    }
  };
  /* taskbar mode is on when the taskbar launcher exists and we are not on the phone layout */
  const useTb = () => !!launcher && launcher.isConnected && !mqp.matches;
  const focusIn = () => input.focus();
  let viewportFrame = 0;
  const scheduleViewportSync = () => {
    if (viewportFrame) return;
    viewportFrame = requestAnimationFrame(() => {
      viewportFrame = 0;
      syncVV();
      place();
    });
  };
  addEventListener('resize', scheduleViewportSync);
  if (vv) {
    vv.addEventListener('resize', scheduleViewportSync);
    vv.addEventListener('scroll', scheduleViewportSync);
  }

  let closeT = 0;
  function toggle(open) {
    if (!open && typer) typer.skip();
    const B = bub();
    if (!open && B && B.has('chat')) { closeHead(); return; }
    if (open && B && mqp.matches) { openHead(); return; }
    if (open) root.classList.toggle('jpt-tb', useTb());
    clearTimeout(closeT);
    root.classList.remove('jpt-closing');
    if (!open && isOpen() && !mqp.matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('jpt-closing');                    // play the notch retract, then hide
      closeT = setTimeout(() => root.classList.remove('open', 'jpt-closing'), 300);   // = --bn-t-c in bot-notch.min.css (.28s) + a hair
    } else root.classList.toggle('open', open);
    if (!open) setMenu(false);
    if (open) { place(); boot(); setTimeout(() => { if (!menuOpen()) focusIn(); }, 30); }
  }

  /* shown until the answer arrives: a floating astrobot, hopping dots and a line that changes while you wait */
  const WAITING = ['Thinking', 'Floating through my memory', 'Asking mission control', 'Checking with Bucky and Loki', 'Signal from space is slow', 'Almost back on Earth'];
  function showThinking() {
    const row = print('<span class="jpt-wait"><img class="jpt-ico" src="' + ICON + '" alt="" draggable="false"><span></span><span class="jpt-hop" aria-hidden="true"><b></b><b></b><b></b></span></span>', 's');
    const label = row.querySelector('.jpt-wait > span');
    let n = 0;
    label.textContent = WAITING[0];
    const timer = setInterval(() => {
      if (!row.isConnected) return clearInterval(timer);      // chat was cleared
      label.textContent = WAITING[n = Math.min(n + 1, WAITING.length - 1)];
    }, 2500);
    return { stop() { clearInterval(timer); row.remove(); } };
  }

  function run(q, shown) {
    q = q.trim();
    if (!q) return;
    if (typer) typer.skip();
    print(esc(shown || q), 'u');
    hist.push(q); hi = hist.length;
    const n = norm(q);
    if (n === 'clear' || n === 'cls') { clearChat(); return; }
    if (['exit', 'quit', 'q', ':q', 'close'].includes(n)) { toggle(false); return; }
    const wait = reduce ? 0 : 220;
    const thinking = showThinking();
    setTimeout(async () => {

  try {
    const response = await fetch(API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: q,
        history: convo.slice(-10)
      })
    });

    const data = await response.json();

    if (!response.ok || !data.ok || !data.reply) {
      throw new Error(data.error || 'Unable to get a response.');
    }

    convo.push({ role: 'user', content: q }, { role: 'assistant', content: data.reply });
    say(fmt(data.reply));

  } catch (error) {
    console.error('Jampol error:', error);
    say(fmt('Sorry, I couldn’t answer just now. Please try again, or reach me on [LinkedIn](https://www.linkedin.com/in/jpldl/) or see my [resume](https://jpldeleon.github.io/assets/johnpauldeleon_resume.pdf).'));
  } finally {
    thinking.stop();
  }
}, wait);
  }
  $('.jpt-x').addEventListener('click', () => toggle(false));
  $('.jpt-back').addEventListener('click', () => toggle(false));
  root.addEventListener('click', ev => {
    const b = ev.target.closest('.jpt-cmd');
    if (b) { run(b.dataset.q, b.dataset.label); focusIn(); }
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && isOpen()) toggle(false);
  });
  input.addEventListener('keydown', ev => {
    if (ev.key === 'Enter') { send(); }
    else if (ev.key === 'ArrowUp') { if (hi > 0) input.value = hist[--hi]; ev.preventDefault(); }
    else if (ev.key === 'ArrowDown') { input.value = hi < hist.length - 1 ? hist[++hi] : (hi = hist.length, ''); ev.preventDefault(); }
    else if (ev.key === 'l' && ev.ctrlKey) { ev.preventDefault(); clearChat(); }
  });

  /* ───────────── taskbar launcher: the astronaut button ─────────────
   * Opens and closes the chat above it. Hidden on the phone layout (see bot-notch.min.css), which has its own bar. */
  const mountLauncher = () => {
    if (launcher && launcher.isConnected) return;
    const bell = document.querySelector('.top-panel.taskbar .panel-notif-menu');
    if (!bell) return;
    const ref = document.querySelector('#panel-theme-pop') && document.querySelector('#panel-theme-pop').closest('.panel-menu').querySelector('button');
    const wrap = document.createElement('div');
    wrap.className = 'panel-menu jpt-menu-slot';
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'taskbar-ask';
    b.className = ((ref ? ref.className.replace(/\b(is-)?(active|open)\b/g, '') : '') + ' jpt-launch').trim();
    b.setAttribute('aria-label', 'Ask Jampol'); b.title = 'Ask Jampol';
    b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', String(isOpen()));
    b.innerHTML = '<i class="fa-solid fa-user-astronaut" aria-hidden="true"></i>';
    b.addEventListener('click', () => toggle(!isOpen() || root.classList.contains('jpt-closing')));
    wrap.append(b); bell.before(wrap);
    launcher = b;
  };
  new MutationObserver(() => {
    if (launcher) launcher.setAttribute('aria-expanded', String(isOpen() && !root.classList.contains('jpt-closing')));
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
  mountLauncher();
  { let n = 0; const t = setInterval(() => { mountLauncher(); if (launcher || ++n > 20) clearInterval(t); }, 500); }   // the taskbar may be built a moment later
  document.addEventListener('DOMContentLoaded', mountLauncher);
  document.addEventListener('desktop:booted', mountLauncher);
  addEventListener('load', mountLauncher);

  /* optional hooks for other buttons */
  window.jptReset = () => {
    if (typer) typer.skip();
    out.innerHTML = ''; booted = false; hist.length = 0; hi = 0; setMenu(false);
    input.value = ''; syncSend(); toggle(false);
  };
  window.jptOpen = () => toggle(true);
  window.jptClose = () => toggle(false);
})();

/* Desktop only: the Ask Jampol chat acts like a window.
   Focus / click inside it (its window, topic menu or the taskbar launcher) brings it to the front.
   A click or focus anywhere else (another window, the desktop, the taskbar) sends it behind the windows.
   CSS side: window-frame.min.css section 10 (.jpt-behind). Android uses its own bubble/sheet logic and is skipped. */
(function () {
  'use strict';
  var mq = window.matchMedia("(not ((max-width:768px) or ((hover:none) and (pointer:coarse) and (orientation:portrait) and (max-width:1100px)) or ((hover:none) and (pointer:coarse) and (max-height:500px))))");
  var root = null;

  function chat() { return root && root.isConnected ? root : (root = document.querySelector('.jpt')); }
  function inChat(t) {
    return !!(t && t.closest && t.closest('.jpt-win, .jpt-menu, #taskbar-ask'));
  }
  function setFront(front) {
    var r = chat();
    if (!r) return;
    if (!mq.matches || r.classList.contains('adr-on')) { r.classList.remove('jpt-behind'); return; }
    r.classList.toggle('jpt-behind', !front);
  }
  function onFocus(e) { setFront(inChat(e.target)); }

  document.addEventListener('pointerdown', onFocus, true);
  document.addEventListener('focusin', onFocus, true);

  /* opening the chat always starts it in front */
  var wasOpen = false;
  function watch() {
    var r = chat();
    if (!r) return false;
    new MutationObserver(function () {
      var open = r.classList.contains('open');
      if (open && !wasOpen) setFront(true);
      wasOpen = open;
    }).observe(r, { attributes: true, attributeFilter: ['class'] });
    wasOpen = r.classList.contains('open');
    return true;
  }
  var tries = 0;
  (function wait() { if (!watch() && ++tries < 40) setTimeout(wait, 250); })();

  /* leaving the desktop layout (resize / rotate): never leave the class behind */
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function () { setFront(true); });
})();