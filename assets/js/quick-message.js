(function () {
  'use strict';
  const ENDPOINT = 'https://quick-message.jpldeleon-paul.workers.dev';
  const mobileMQ = window.matchMedia('(max-width: 768px), (hover: none) and (pointer: coarse) and (orientation: portrait) and (max-width: 1100px), (hover: none) and (pointer: coarse) and (max-height: 500px)');
  let active = null;

  function launcher(label, cls) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.setAttribute('aria-label', label);
    b.title = label;
    b.innerHTML = '<i class="fa-solid fa-paper-plane" aria-hidden="true"></i>' + (/qm-notch-mini|qm-hero-launch|qm-android-hero/.test(cls) ? '' : '<span>Message</span>');
    b.addEventListener('click', open);
    return b;
  }
  function add(parent, selector, cls) {
    if (!parent || parent.querySelector(':scope > .' + cls.trim().split(/\s+/).join('.'))) return;
    parent.appendChild(launcher('Send me a message', cls));
  }
  function installLaunchers() {
    const hero = document.querySelector('#hero .sidebar-contact');
    if (hero) add(hero, null, 'qm-launch qm-hero-launch');

    const mini = document.querySelector('.di-mini');
    if (mini) add(mini, null, 'di-mini-btn qm-launch qm-notch-mini');

    const body = document.querySelector('.di-body-in');
    const grid = body && body.querySelector('.di-grid');
    if (body && grid && !body.querySelector('.qm-notch-expanded')) {
      const b = launcher('Send me a message', 'di-chip di-act qm-launch qm-notch-expanded');
      grid.insertAdjacentElement('afterend', b);
    }

    const actions = document.querySelector('#adr-home .adr-actions');
    if (actions && !actions.querySelector('.qm-android-hero')) {
      const phone = actions.querySelector('[data-copy="phone"]');
      const b = launcher('Send me a message', 'qm-launch qm-android-hero');
      if (phone) phone.insertAdjacentElement('afterend', b);
      else actions.appendChild(b);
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
    if (active) { active.classList.remove('is-minimized'); active.classList.add('is-open'); return; }
    const isMobile = mobileMQ.matches;
    if (isMobile) { openMobileBubble(); return; }
    const root = document.createElement('section');
    root.className = isMobile ? 'qm-overlay qm-mobile' : 'qm-overlay qm-desktop';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Quick Message');
    root.innerHTML = '<div class="qm-window">' +
      '<header class="wm-titlebar qm-titlebar"><span class="wm-title"><i class="fa-regular fa-paper-plane"></i><span>Quick Message</span></span>' +
      '<div class="wm-controls"><button class="wm-btn wm-min qm-min" type="button" aria-label="Minimize" title="Minimize"></button><button class="wm-btn wm-close qm-close" type="button" aria-label="Close" title="Close"></button></div></header>' +
      '<div class="qm-content">' + loaderMarkup() + formMarkup() + '</div></div>';
    document.body.appendChild(root);
    active = root;
    const win = root.querySelector('.qm-window');
    root.querySelector('.qm-close').addEventListener('click', close);
    root.querySelector('.qm-min').addEventListener('click', () => root.classList.add('is-minimized'));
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
    if (!bubbles || typeof bubbles.add !== 'function') {
      // If the bubble manager has not initialized yet, retry after its normal boot.
      setTimeout(openMobileBubble, 250);
      return;
    }
    if (bubbles.has && bubbles.has('quick-message')) {
      if (bubbles.isCollapsed && bubbles.isCollapsed('quick-message')) bubbles.open('quick-message');
      return;
    }
    const root = document.createElement('section');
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
    if (active.classList.contains('qm-sheet') && window.adrBubbles) window.adrBubbles.remove('quick-message');
    active.remove();
    active = null;
  }
  function drag(win, bar) {
    let startX = 0, startY = 0, left = 0, top = 0, moving = false;
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      const r = win.getBoundingClientRect();
      startX = e.clientX; startY = e.clientY; left = r.left; top = r.top; moving = true;
      bar.setPointerCapture(e.pointerId);
      win.style.left = left + 'px'; win.style.top = top + 'px'; win.style.transform = 'none';
    });
    bar.addEventListener('pointermove', e => {
      if (!moving) return;
      const x = Math.max(8, Math.min(window.innerWidth - win.offsetWidth - 8, left + e.clientX - startX));
      const y = Math.max(8, Math.min(window.innerHeight - win.offsetHeight - 8, top + e.clientY - startY));
      win.style.left = x + 'px'; win.style.top = y + 'px';
    });
    bar.addEventListener('pointerup', () => { moving = false; });
    bar.addEventListener('pointercancel', () => { moving = false; });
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
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observe, { once: true });
  else observe();
})();