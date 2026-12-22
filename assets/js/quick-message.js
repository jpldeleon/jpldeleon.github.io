(function () {
  'use strict';
  const ENDPOINT = 'https://quick-message.jpldeleon-paul.workers.dev';
  const mobileMQ = window.matchMedia('(max-width: 768px), (hover: none) and (pointer: coarse) and (orientation: portrait) and (max-width: 1100px), (hover: none) and (pointer: coarse) and (max-height: 500px)');
  let active = null;
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Desktop taskbar button: same markup/classes as the window manager's own buttons (.taskbar-item in #taskbar-apps).
     Click = restore if minimized, minimize if it is the active window, otherwise bring to front. */
  function setTaskState(root) {
    const b = root._task;
    if (!b) return;
    const min = root.classList.contains('is-minimized');
    const on = !!root._active && !min;
    b.classList.toggle('is-active', on);
    b.classList.toggle('is-minimized', min);
    b.setAttribute('aria-pressed', String(on));
  }
  function setActive(root, on) { root._active = !!on; setTaskState(root); }
  function minimizeWin(root) { root.classList.add('is-minimized'); setActive(root, false); }
  function restoreWin(root) {
    root.classList.remove('is-minimized'); root.classList.add('is-open');
    if (root._front) root._front();
    setActive(root, true);
  }
  function addTaskbarBtn(root) {
    const host = document.getElementById('taskbar-apps');
    if (!host) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'taskbar-item is-active';
    b.setAttribute('data-qm-task', '');
    b.setAttribute('aria-label', 'Quick Message');
    b.setAttribute('aria-pressed', 'true');
    b.title = 'Quick Message';
    b.innerHTML = '<i aria-hidden="true" class="fa-solid fa-paper-plane"></i><span class="taskbar-label">Quick Message</span>';
    b.addEventListener('click', () => {
      if (root.classList.contains('is-minimized')) restoreWin(root);
      else if (root._active) minimizeWin(root);
      else { if (root._front) root._front(); setActive(root, true); }
    });
    host.appendChild(b);
    root._task = b;
    root._active = true;
  }
  function removeTaskbarBtn(root) {
    const b = root._task;
    if (!b) return;
    root._task = null;
    if (reduceMotion() || !b.animate) { b.remove(); return; }
    b.style.pointerEvents = 'none';
    const a = b.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.86)' }], { duration: 160, easing: 'ease' });
    a.onfinish = a.oncancel = () => b.remove();
  }

  function launcher(label, cls) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.setAttribute('aria-label', label);
    b.title = label;
    b.innerHTML = '<i class="fa-solid fa-paper-plane" aria-hidden="true"></i>' + (/qm-notch-mini/.test(cls) ? '' : /qm-hero-launch/.test(cls) ? '<span class="sidebar-link-label">Message</span>' : '<span>Message</span>');
    b.addEventListener('click', () => { closeAppMenu(b); open(); });
    return b;
  }
  /* Desktop: the hero applet is the .app-menu panel. Launching from inside it should dismiss it, otherwise it sits over the window.
     Best effort, since the menu's own open/close code lives elsewhere: use its toggle if it exposes one (aria-controls), then Escape, then an outside click. */
  let ignoreEsc = false;
  function menuShown(m) {
    const r = m.getBoundingClientRect(), cs = getComputedStyle(m);
    return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.01;
  }
  function closeAppMenu(from) {
    const menu = from.closest && from.closest('.app-menu');
    if (!menu || !menuShown(menu)) return;
    const toggle = menu.id && document.querySelector('[aria-controls="' + menu.id + '"][aria-expanded="true"]');
    if (toggle) { toggle.click(); return; }
    ignoreEsc = true;   // our own Escape handler must not close an already-open Quick Message
    try { menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); } finally { ignoreEsc = false; }
    if (!menuShown(menu)) return;
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(t => {
      const Ev = t.startsWith('pointer') && window.PointerEvent ? PointerEvent : MouseEvent;
      document.body.dispatchEvent(new Ev(t, { bubbles: true, cancelable: true, view: window }));
    });
  }
  function add(parent, selector, cls) {
    if (!parent || parent.querySelector(':scope > .' + cls.trim().split(/\s+/).join('.'))) return;
    parent.appendChild(launcher('Send me a message', cls));
  }
  function after(ref, el) { ref.insertAdjacentElement('afterend', el); }
  function installLaunchers() {
    const hero = document.querySelector('#hero .sidebar-contact');
    if (hero) add(hero, null, 'sidebar-contact-item qm-launch qm-hero-launch');

    // collapsed notch: phone, email, then this Message icon (CSS hides the other shortcuts)
    const mini = document.querySelector('.di-mini');
    if (mini && !mini.querySelector('.qm-notch-mini')) {
      const b = launcher('Send me a message', 'di-mini-btn qm-launch qm-notch-mini');
      mini.appendChild(b);
    }

    // expanded notch: chip joins the grid (9 chips = 3 x 3)
    const grid = document.querySelector('.di-body-in .di-grid');
    if (grid && !grid.querySelector('.qm-notch-expanded')) {
      const b = launcher('Send me a message', 'di-chip di-act qm-launch qm-notch-expanded');
      const phone = grid.querySelector('[data-copy-type="phone"]');
      if (phone) after(phone, b); else grid.appendChild(b);
    }

    // android home actions (labelled, like its neighbours)
    const actions = document.querySelector('#adr-home .adr-actions');
    if (actions && !actions.querySelector('.qm-android-hero')) {
      const phone = actions.querySelector('[data-copy="phone"]') || (actions.querySelector('.fa-phone') || {}).parentElement;
      const b = launcher('Send me a message', 'qm-launch qm-android-hero');
      if (phone) after(phone, b); else actions.appendChild(b);
    }

    // android bottom notch (.adr-nav): Message sits between Projects and Phone, icon only like its neighbours
    const bar = document.querySelector('.adr-nav');
    if (bar && !bar.querySelector('.qm-android-bar')) {
      const phone = bar.querySelector('[data-copy="phone"]');
      const b = launcher('Send me a message', 'adr-nv qm-launch qm-android-bar');
      if (phone) phone.insertAdjacentElement('beforebegin', b); else bar.appendChild(b);
    }

    // notch header toggles it (chevron hidden); only forward if nothing else already toggled it
    const island = document.getElementById('dyn-island');
    if (island && !island._qmHead) {
      island._qmHead = true;
      let before = '';
      island.addEventListener('click', () => { before = island.dataset.state; }, true);
      island.addEventListener('click', e => {
        if (!e.target.closest('.di-head') || e.target.closest('a,button')) return;
        const state = before;
        setTimeout(() => {
          const t = island.querySelector('.di-toggle');
          if (t && island.dataset.state === state) t.click();
        }, 0);
      });
    }
  }
  let launcherFrame = 0;
  function scheduleInstallLaunchers() {
    if (launcherFrame) return;
    launcherFrame = requestAnimationFrame(() => {
      launcherFrame = 0;
      installLaunchers();
    });
  }
  function observe() {
    installLaunchers();
    new MutationObserver(scheduleInstallLaunchers).observe(document.documentElement, { childList: true, subtree: true });
  }

  function loaderMarkup() {
    let path = 'M0 6Q5.5 -1 11 6';
    for (let k = 1; k < 32; k++) path += 'T' + (11 * (k + 1)) + ' 6';
    return '<div class="wm-loading qm-loading" role="status"><div class="wm-wave" style="--p:4"><div class="wm-wave-clip"><svg class="wm-wv" width="352" height="12" viewBox="0 0 352 12" aria-hidden="true"><path d="' + path + '"/></svg></div><b class="wm-wave-dot"></b></div><span class="wm-load-label">Quick Message</span></div>';
  }
  /* ---- form copy + helpers (validation rules are unchanged: name required, email matches EMAIL_RE, message required) ---- */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const FIELDS = {
    name:    { num: '01', label: 'Name',    hint: 'What should I call you?',  ok: 'Nice to meet you.', missing: 'Even a nickname works. Who’s writing?' },
    email:   { num: '02', label: 'Email',   hint: 'So I know where to reply.', ok: 'Looks good.',       missing: 'I need somewhere to send my reply.', invalid: 'That email looks a little off. Try name@site.com' },
    message: { num: '03', label: 'Message', hint: 'The floor is yours.',       ok: 'Looks good.',       missing: 'An empty note is a bit mysterious. Say something!' }
  };
  let uid = 0;
  function fieldMarkup(key, control, n) {
    const f = FIELDS[key];
    return '<label class="qm-field" data-field="' + key + '" data-state="ready">' +
      '<span class="qm-field-head"><span class="qm-num">' + f.num + '</span><span class="qm-name">' + f.label + '</span><span class="qm-lead" aria-hidden="true"></span><span class="qm-tag" data-state="ready" aria-hidden="true">READY</span></span>' +
      control +
      '<span class="qm-note" id="' + n + key + '"><span class="qm-note-text">' + f.hint + '</span>' + (key === 'message' ? '<span class="qm-count" aria-hidden="true">0/4000</span>' : '') + '</span></label>';
  }
  function formMarkup() {
    const n = 'qm' + (++uid) + '-';
    return '<form class="qm-form" novalidate>' +
      '<div class="qm-intro"><div class="qm-eyebrow"><span>New note</span><span class="qm-tag qm-state" data-state="ready" aria-hidden="true">READY</span></div><h2>Send a ping</h2><p>Curious about me, have a question, or have an opportunity in mind? Feel free to drop a message.</p></div>' +
      fieldMarkup('name', '<input name="name" type="text" autocomplete="name" maxlength="100" required placeholder="Your name" aria-label="Name" aria-describedby="' + n + 'name">', n) +
      fieldMarkup('email', '<input name="email" type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com" aria-label="Email" aria-describedby="' + n + 'email">', n) +
      fieldMarkup('message', '<textarea name="message" rows="4" maxlength="4000" required placeholder="Write your message…" aria-label="Message" aria-describedby="' + n + 'message"></textarea>', n) +
      '<div class="qm-honey" aria-hidden="true"><label>Leave this field empty<input name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<p class="qm-status" role="status" aria-live="polite"></p>' +
      '<button class="qm-submit" type="submit"><span>Send Message</span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>' +
      '</form>';
  }
  function checkField(key, value) {
    const v = String(value || '').trim();
    if (!v) return 'missing';
    if (key === 'email' && !EMAIL_RE.test(v)) return 'invalid';
    return 'ready';
  }
  function setField(form, key, state, ok) {
    const label = form.querySelector('.qm-field[data-field="' + key + '"]');
    if (!label) return;
    const f = FIELDS[key];
    label.dataset.state = state;
    const tag = label.querySelector('.qm-tag');
    tag.dataset.state = state;
    tag.textContent = state.toUpperCase();
    label.querySelector('.qm-note-text').textContent = state === 'ready' ? (ok ? f.ok : f.hint) : f[state];
    const input = label.querySelector('input,textarea');
    if (input) input.setAttribute('aria-invalid', state === 'ready' ? 'false' : 'true');
  }
  /* form-level status: state is ready | sending | invalid | error */
  function setStatus(form, state, text) {
    const status = form.querySelector('.qm-status');
    const chip = form.querySelector('.qm-state');
    if (status) { status.dataset.state = state; status.textContent = text || ''; }
    if (chip) { chip.dataset.state = state; chip.textContent = state.toUpperCase(); }
  }
  function setBusy(button, on, label) {
    if (on) button.setAttribute('data-busy', ''); else button.removeAttribute('data-busy');
    button.querySelector('span').textContent = label;
  }
  /* maps a response to friendly copy; raw backend error text is never shown */
  function failureFor(status, retryAfter) {
    if (status === 429) {
      const s = parseInt(retryAfter, 10);
      const wait = s > 0 ? ' Try again in about ' + (s < 90 ? s + ' seconds' : Math.ceil(s / 60) + ' minutes') + '.' : ' Give it a few minutes, then try again.';
      return { state: 'error', text: 'That’s a lot of paper planes!' + wait };
    }
    if (status === 400 || status === 413 || status === 422) return { state: 'invalid', text: 'That note didn’t pass inspection. Give each field a quick look and try again.' };
    if (status === 502 || status === 503 || status === 504) return { state: 'error', text: 'The message service is catching its breath. Your words are safe here, so try again in a moment.' };
    return { state: 'error', text: 'That one didn’t land. Your message is still here, so try again in a moment.' };
  }
  const OFFLINE = { state: 'error', text: 'Looks like you’re offline. Reconnect and your message is ready to go.' };
  const UNAVAILABLE = { state: 'error', text: 'The message service is out of reach right now. Your words are safe here, so try again shortly.' };
  /* live feedback: validate on blur once a field has been touched, and re-check flagged fields as they are fixed */
  function bindForm(form) {
    form.addEventListener('submit', send);
    /* Pressing Send must not blur the field being typed in: the blur runs the focusout check below, which
       rewrites that field's note; if the new note wraps, the button jumps down before the mouse is released
       and the click is lost on part of the button. Keeping focus put means nothing moves mid-click;
       send() validates every field anyway. Keyboard (Enter / Space on a focused button) is unaffected. */
    form.addEventListener('mousedown', e => {
      if (e.button === 0 && e.target.closest('.qm-submit')) e.preventDefault();
    });
    form.addEventListener('input', e => {
      const el = e.target, key = el.name;
      if (!FIELDS[key]) return;
      el.dataset.dirty = '1';
      if (key === 'message') { const c = form.querySelector('.qm-count'); if (c) c.textContent = el.value.length + '/4000'; }
      const label = el.closest('.qm-field');
      if (label && label.dataset.state !== 'ready') {
        const s = checkField(key, el.value);
        setField(form, key, s, s === 'ready');
      }
      const status = form.querySelector('.qm-status');
      if (status && status.dataset.state === 'invalid' && !form.querySelector('.qm-field:not([data-state="ready"])')) setStatus(form, 'ready', '');
    });
    form.addEventListener('focusout', e => {
      const el = e.target, key = el.name;
      if (!FIELDS[key] || !el.dataset.dirty) return;
      const s = checkField(key, el.value);
      setField(form, key, s, s === 'ready');
    });
  }
  function open() {
    if (active && !active.isConnected) active = null;
    if (active) {
      if (active.classList.contains('qm-sheet')) { const b = window.adrBubbles; if (b && b.isCollapsed && b.isCollapsed('quick-message') && b.open) b.open('quick-message'); return; }
      restoreWin(active); return;
    }
    const isMobile = mobileMQ.matches;
    if (isMobile) { openMobileBubble(); return; }
    const root = document.createElement('div');   // not <section>: main.min.css gives every section an opaque background + 60px padding, which hid the space scene
    root.className = isMobile ? 'qm-overlay qm-mobile' : 'qm-overlay qm-desktop';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Quick Message');
    root.innerHTML = '<div class="qm-window">' +
      '<header class="wm-titlebar qm-titlebar"><span class="wm-title"><i class="fa-regular fa-paper-plane"></i><span>Quick Message</span></span>' +
      '<div class="wm-controls"><button class="wm-btn wm-min qm-min" type="button" aria-label="Minimize" title="Minimize"></button><button class="wm-btn wm-close qm-close" type="button" aria-label="Close" title="Close"></button></div></header>' +
      '<div class="qm-content">' + loaderMarkup() + formMarkup() + '</div></div>';
    /* Mount inside #wm-layer (z-index 900), next to the other windows. focusOrder() derives this root's z-index
       from the .wm-window z-indexes (2, 3, 4...), which are only comparable inside that layer. On <body> the root
       got z-index 1 (or "top + 1" / "z - 1"), below the Conky widgets (12) and the notch (899), so the widgets
       drew on top of the window. */
    (document.getElementById('wm-layer') || document.body).appendChild(root);
    active = root;
    focusOrder(root);
    addTaskbarBtn(root);
    const win = root.querySelector('.qm-window');
    root.querySelector('.qm-close').addEventListener('click', close);
    root.querySelector('.qm-min').addEventListener('click', () => minimizeWin(root));
    root.addEventListener('click', e => { if (e.target === root && isMobile) close(); });
    const form = root.querySelector('.qm-form');
    bindForm(form);
    const loader = root.querySelector('.qm-loading');
    const wave = root.querySelector('.wm-wave');
    let progress = 4;
    const timer = setInterval(() => {
      progress += (90 - progress) * .12;
      wave.style.setProperty('--p', progress.toFixed(1));
    }, 100);
    setTimeout(() => {
      clearInterval(timer);
      wave.style.setProperty('--p', 100);
      loader.classList.add('is-done');
      setTimeout(() => { loader.remove(); form.classList.add('is-visible'); }, 280);
    }, 520);
    drag(win, root.querySelector('.qm-titlebar'));
    document.addEventListener('keydown', escClose);
    function escClose(e) { if (e.key === 'Escape' && active === root && !ignoreEsc) close(); }
    root._escClose = escClose;
  }
  function openMobileBubble() {
    const bubbles = window.adrBubbles;
    if (!bubbles || typeof bubbles.add !== 'function' || (typeof bubbles.ready === 'function' && !bubbles.ready())) {
      // If the bubble manager has not initialized yet, retry after its normal boot.
      setTimeout(openMobileBubble, 250);
      return;
    }
    if (bubbles.has && bubbles.has('quick-message')) {
      if (active && active.isConnected) {
        if (bubbles.isCollapsed && bubbles.isCollapsed('quick-message')) bubbles.open('quick-message');
        return;
      }
      if (bubbles.remove) bubbles.remove('quick-message');   // stale registration (sheet is gone): clear it and open a fresh one
    }
    const root = document.createElement('div');
    root.className = 'qm-sheet adr-layer';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Quick Message');
    root.innerHTML = '<header class="um-m-bar qm-mobile-bar"><span><i class="fa-regular fa-paper-plane" aria-hidden="true"></i> Quick Message</span></header>' +
      '<div class="um-m-body qm-mobile-body">' + loaderMarkup() + formMarkup() + '</div>';
    document.body.appendChild(root);
    active = root;
    const header = root.querySelector('.qm-mobile-bar');
    const form = root.querySelector('.qm-form');
    bindForm(form);
    const loader = root.querySelector('.qm-loading');
    const wave = root.querySelector('.wm-wave');
    let progress = 4;
    const timer = setInterval(() => {
      progress += (90 - progress) * .12;
      wave.style.setProperty('--p', progress.toFixed(1));
    }, 100);
    setTimeout(() => {
      clearInterval(timer);
      wave.style.setProperty('--p', 100);
      loader.classList.add('is-done');
      setTimeout(() => { loader.remove(); form.classList.add('is-visible'); }, 280);
    }, 520);
    bubbles.add({
      id: 'quick-message',
      el: root,
      kind: 'message',
      icon: 'fa-solid fa-paper-plane',
      title: 'Quick Message',
      bar: header,
      close: close   // bubble drag-to-dismiss lands here; close() also removes the bubble from the manager
    });
  }
  function close() {
    if (!active) return;
    if (active._escClose) document.removeEventListener('keydown', active._escClose);
    if (active._pd) document.removeEventListener('pointerdown', active._pd, true);
    if (active.classList.contains('qm-sheet') && window.adrBubbles) window.adrBubbles.remove('quick-message');
    removeTaskbarBtn(active);
    active.remove();
    active = null;
  }
  // behaves like any other window: raised when clicked, sits behind another window when that one is clicked
  function zOf(el) { const z = parseInt(getComputedStyle(el).zIndex, 10); return isNaN(z) ? null : z; }
  function focusOrder(root) {
    const front = () => {
      let top = 0;
      document.querySelectorAll('.wm-window').forEach(w => { const z = zOf(w); if (z && z > top) top = z; });
      root.style.zIndex = String(Math.min(2147482999, top + 1));
    };
    front();
    root._front = front;
    root._pd = e => {
      if (root.contains(e.target)) { front(); setActive(root, true); return; }
      if (e.target.closest && e.target.closest('[data-qm-task]')) return;   // its own taskbar button decides
      const w = e.target.closest && e.target.closest('.wm-window');
      const z = w && zOf(w);
      if (z) root.style.zIndex = String(z - 1);
      if (w || (e.target.closest && e.target.closest('.taskbar-item, [data-app]'))) setActive(root, false);
    };
    document.addEventListener('pointerdown', root._pd, true);
  }
  function drag(win, bar) {
    let sx = 0, sy = 0, tx = 0, ty = 0, rect = null, moving = false;
    bar.addEventListener('pointerdown', e => {
      if (e.button > 0 || e.target.closest('button')) return;
      rect = win.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY; moving = true;
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener('pointermove', e => {
      if (!moving) return;
      const a = window.desktopArea ? window.desktopArea() : { left: 8, top: 8, right: window.innerWidth - 8, bottom: window.innerHeight - 8 };
      const dx = Math.max(a.left - rect.left, Math.min(a.right - rect.right, e.clientX - sx));
      const dy = Math.max(a.top - rect.top, Math.min(a.bottom - rect.bottom, e.clientY - sy));
      win.style.translate = (tx + dx) + 'px ' + (ty + dy) + 'px';
    });
    const end = e => {
      if (!moving) return;
      moving = false;
      const m = (win.style.translate || '0px 0px').split(' ');
      tx = parseFloat(m[0]) || 0; ty = parseFloat(m[1]) || 0;
      try { bar.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
  }
  async function send(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const button = form.querySelector('.qm-submit');
    const data = Object.fromEntries(new FormData(form).entries());
    data.name = String(data.name || '').trim();
    data.email = String(data.email || '').trim();
    data.message = String(data.message || '').trim();
    data.website = String(data.website || '');
    const states = { name: checkField('name', data.name), email: checkField('email', data.email), message: checkField('message', data.message) };
    const bad = Object.keys(states).filter(k => states[k] !== 'ready');
    if (bad.length) {
      Object.keys(states).forEach(k => setField(form, k, states[k], states[k] === 'ready'));
      setStatus(form, 'invalid', (bad.length === 1 ? 'One field needs' : bad.length + ' fields need') + ' a second look before this can fly.');
      const first = form.querySelector('[name="' + bad[0] + '"]');
      if (first) first.focus();
      return;
    }
    if (button.disabled) return;
    Object.keys(states).forEach(k => setField(form, k, 'ready', true));
    button.disabled = true;
    setBusy(button, true, 'Sending…');
    setStatus(form, 'sending', 'Folding your paper plane…');
    let fail = null;
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) fail = failureFor(response.status, response.headers && response.headers.get('Retry-After'));
    } catch (error) {
      fail = navigator.onLine === false ? OFFLINE : UNAVAILABLE;
    }
    if (fail) {
      setStatus(form, fail.state, fail.text);
      button.disabled = false;
      setBusy(button, false, 'Try Again');
      return;
    }
    document.dispatchEvent(new CustomEvent('quick-message:sent'));
    form.innerHTML = '<div class="qm-success"><div class="qm-success-head"><span class="qm-success-mark"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i></span><span class="qm-tag" data-state="sent" aria-hidden="true">SENT</span></div><h2>Message sent.</h2><p>Thanks for reaching out. I’ll get back to you as soon as I can.</p><p class="qm-note-line">Your paper plane landed safely.</p><button type="button" class="qm-submit qm-done">Done</button></div>';
    const done = form.querySelector('.qm-done');
    done.addEventListener('click', close);
    done.focus({ preventScroll: true });
  }
  document.addEventListener('desktop:restart', () => { if (active) close(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observe, { once: true });
  else observe();
})();