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
    b.innerHTML = '<i aria-hidden="true" class="fa-regular fa-paper-plane"></i><span class="taskbar-label">Quick Message</span>';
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
    b.addEventListener('click', open);
    return b;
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

    // android bar (bottom .adr-bar): Message sits with Email / Phone, same icon-over-label style as its neighbours
    const bar = document.querySelector('.adr-bar');
    if (bar && !bar.querySelector('.qm-android-bar')) {
      const phone = bar.querySelector('[data-copy="phone"]');
      const b = launcher('Send me a message', 'adr-app qm-launch qm-android-bar');
      if (phone) after(phone, b); else bar.appendChild(b);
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
  function observe() {
    installLaunchers();
    new MutationObserver(installLaunchers).observe(document.documentElement, { childList: true, subtree: true });
  }

  function loaderMarkup() {
    let path = 'M0 6Q5.5 -1 11 6';
    for (let k = 1; k < 32; k++) path += 'T' + (11 * (k + 1)) + ' 6';
    return '<div class="wm-loading qm-loading" role="status"><div class="wm-wave" style="--p:4"><div class="wm-wave-clip"><svg class="wm-wv" width="352" height="12" viewBox="0 0 352 12" aria-hidden="true"><path d="' + path + '"/></svg></div><b class="wm-wave-dot"></b></div><span class="wm-load-label">Quick Message</span></div>';
  }
  function formMarkup() {
    return '<form class="qm-form" novalidate>' +
      '<div class="qm-intro"><h2>Let’s talk.</h2><p>Have a question or an opportunity? Drop me a message.</p></div>' +
      '<label>Name<input name="name" type="text" autocomplete="name" maxlength="100" required placeholder="Your name"></label>' +
      '<label>Email<input name="email" type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com"></label>' +
      '<label>Message<textarea name="message" rows="4" maxlength="4000" required placeholder="Write your message…"></textarea></label>' +
      '<div class="qm-honey" aria-hidden="true"><label>Leave this field empty<input name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<p class="qm-status" role="status" aria-live="polite"></p>' +
      '<button class="qm-submit" type="submit"><span>Send Message</span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>' +
      '</form>';
  }
  function open() {
    if (active) {
      if (active.classList.contains('qm-sheet')) { const b = window.adrBubbles; if (b && b.isCollapsed && b.isCollapsed('quick-message') && b.open) b.open('quick-message'); return; }
      restoreWin(active); return;
    }
    const isMobile = mobileMQ.matches;
    if (isMobile) { openMobileBubble(); return; }
    const root = document.createElement('div');   // not <section>: main.css gives every section an opaque background + 60px padding, which hid the space scene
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
    form.addEventListener('submit', send);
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
    function escClose(e) { if (e.key === 'Escape' && active === root) close(); }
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
      if (bubbles.isCollapsed && bubbles.isCollapsed('quick-message')) bubbles.open('quick-message');
      return;
    }
    const root = document.createElement('div');
    root.className = 'qm-sheet adr-layer';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Quick Message');
    root.innerHTML = '<header class="um-m-bar qm-mobile-bar"><span><i class="fa-regular fa-paper-plane" aria-hidden="true"></i> Quick Message</span><button type="button" class="qm-mobile-close wm-close" aria-label="Close Quick Message"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></header>' +
      '<div class="um-m-body qm-mobile-body">' + loaderMarkup() + formMarkup() + '</div>';
    document.body.appendChild(root);
    active = root;
    const header = root.querySelector('.qm-mobile-bar');
    const form = root.querySelector('.qm-form');
    form.addEventListener('submit', send);
    root.querySelector('.qm-mobile-close').addEventListener('click', close);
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
      close: () => {
        if (root.isConnected) root.remove();
        if (active === root) active = null;
      }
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
      const dx = Math.max(8 - rect.left, Math.min(window.innerWidth - 8 - rect.right, e.clientX - sx));
      const dy = Math.max(8 - rect.top, Math.min(window.innerHeight - 8 - rect.bottom, e.clientY - sy));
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
    const status = form.querySelector('.qm-status');
    const data = Object.fromEntries(new FormData(form).entries());
    data.name = String(data.name || '').trim();
    data.email = String(data.email || '').trim();
    data.message = String(data.message || '').trim();
    data.website = String(data.website || '');
    if (!data.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || !data.message) {
      status.textContent = 'Please enter your name, a valid email, and a message.';
      status.dataset.state = 'error';
      return;
    }
    if (button.disabled) return;
    button.disabled = true;
    button.querySelector('span').textContent = 'Sending…';
    status.textContent = '';
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      let result = {};
      try { result = await response.json(); } catch (_) {}
      if (!response.ok) throw new Error(result.error || 'Message could not be sent. Please try again.');
      form.innerHTML = '<div class="qm-success"><i class="fa-solid fa-circle-check" aria-hidden="true"></i><h2>Message sent.</h2><p>Thanks for reaching out. I’ll get back to you as soon as I can.</p><button type="button" class="qm-submit qm-done">Done</button></div>';
      form.querySelector('.qm-done').addEventListener('click', close);
    } catch (error) {
      status.textContent = error.message || 'Something went wrong. Please try again.';
      status.dataset.state = 'error';
      button.disabled = false;
      button.querySelector('span').textContent = 'Try Again';
    }
  }
  document.addEventListener('desktop:restart', () => { if (active) close(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observe, { once: true });
  else observe();
})();