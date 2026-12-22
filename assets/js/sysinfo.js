/* System Information: one shared <dialog>, built on first use. Launchers: any [data-sysinfo-open]. */
(() => {
  const root = document.documentElement;
  const fa = c => `<i class="${c}" aria-hidden="true"></i>`;
  const head = t => `<h2>${t}</h2>`;
  /* [icon, value, label read by screen readers] */
  const rows = a => '<ul>' + a.map(([i, v, k]) => `<li>${fa(i)}<span aria-hidden="true">::</span>${k ? `<span class="visually-hidden">${k}: </span>` : ''}<span>${v}</span></li>`).join('') + '</ul>';
  const grid = a => rows(a).replace('<ul>', '<ul class="si-two">');
  const score = (n, label) => `<li class="si-score"><b style="--v:${parseInt(n, 10)}"><span>${n}</span></b>${label}</li>`;
  const PAGES = [
    ['Overview', head('Portfolio Information') + rows([['fa-solid fa-user', "JP's Portfolio", 'Project'], ['fa-solid fa-window-restore', 'Interactive Web Portfolio', 'Type'],
      ['fa-solid fa-server', 'GitHub Pages', 'Hosting'], ['fa-brands fa-github', 'jpldeleon/jpldeleon.github.io', 'Repository']]) +
      head('Design Information') + rows([['fa-brands fa-linux', 'Linux desktop-inspired environment', 'Interface'],
      ['fa-solid fa-palette', 'Hyprland and Android', 'Design influences'], ['fa-solid fa-layer-group', 'Interactive multi-window portfolio', 'Architecture']])],
    ['Technology', head('Software Information') + grid([['fa-brands fa-html5', 'HTML5'], ['fa-brands fa-css3-alt', 'CSS3'], ['fa-brands fa-js', 'JavaScript ES6+'],
      ['fa-brands fa-bootstrap', 'Bootstrap 5'], ['fa-brands fa-font-awesome', 'Font Awesome'], ['fa-solid fa-images', 'GLightbox'], ['fa-solid fa-keyboard', 'Typed.js'],
      ['fa-solid fa-paintbrush', 'Canvas API'], ['fa-solid fa-font', 'JetBrains Mono'], ['fa-solid fa-sitemap', 'Schema.org'], ['fa-solid fa-icons', 'Iconify'], ['fa-solid fa-shapes', 'theSVG']])],
    ['Infrastructure', head('Infrastructure Information') + rows([['fa-solid fa-bolt', 'esbuild and Lightning CSS'], ['fa-brands fa-github', 'GitHub Pages'],
      ['fa-brands fa-cloudflare', 'Cloudflare Workers'], ['fa-solid fa-paper-plane', 'Resend'], ['fa-solid fa-chart-line', 'Google Analytics 4'],
      ['fa-brands fa-google', 'Google Search Console'], ['fa-solid fa-font', 'Google Fonts'], ['fa-solid fa-cloud', 'cdnjs']])],
    ['Performance and quality', head('PageSpeed Insights') + '<ul class="si-scores">' + score(99, 'Performance') + score(96, 'Accessibility') +
      score(100, 'Best Practices') + score(100, 'SEO') + '<li class="si-agent"><b>2/2</b>Agentic Browsing</li></ul>']
  ];
  let dlg, track, dots, index = 0;

  /* darkest of the theme's own colours, whichever theme is active */
  function paint() {
    const probe = dlg.appendChild(document.createElement('i'));
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const c = ['--surface-sunken-color', '--background-color', '--default-color'].map(v => {
      probe.style.color = `var(${v})`;
      const col = getComputedStyle(probe).color;
      cv.fillStyle = col; cv.fillRect(0, 0, 1, 1);
      const [r, g, b] = cv.getImageData(0, 0, 1, 1).data;
      return { v, col, l: .2126 * r + .7152 * g + .0722 * b };
    });
    probe.remove();
    const bg = c.reduce((a, b) => (b.l < a.l ? b : a));
    const light = bg.v === '--default-color';
    dlg.style.setProperty('--si-bg', bg.col);
    dlg.style.setProperty('--si-fg', c[light ? 1 : 2].col);
    dlg.style.setProperty('--si-lift', light ? '45%' : '100%');
  }

  const mark = i => { index = i; dots.forEach((d, n) => d.setAttribute('aria-current', String(n === i))); };
  const go = (i, instant) => {
    i = Math.max(0, Math.min(PAGES.length - 1, i));
    const still = instant || matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left: i * track.clientWidth, behavior: still ? 'auto' : 'smooth' });
  };
  function close() {
    if (!dlg.open || dlg.classList.contains('closing')) return;
    dlg.classList.add('closing');
    setTimeout(() => { dlg.close(); dlg.classList.remove('closing'); }, 140);
  }

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'si';
    dlg.setAttribute('aria-label', 'System Information');
    dlg.innerHTML = `<div class="si-win"><button type="button" class="si-x" aria-label="Close">&times;</button>
      <div class="si-main"><div class="si-art" role="img"></div>
      <div class="si-col"><div class="si-track" tabindex="0">${PAGES.map(([n, h]) => `<div class="si-page" role="group" aria-label="${n}">${h}</div>`).join('')}</div>
      <div class="si-dots">${PAGES.map(([n]) => `<button type="button" aria-label="${n}"></button>`).join('')}</div></div></div>
      <figure class="si-graph" aria-label="PageSpeed Insights scores"><figcaption>${[['Performance', 99], ['Accessibility', 96], ['Best Practices', 100], ['SEO', 100]]
        .map(([n, v]) => `<span><i></i>${n} <b>${v}</b></span>`).join('')}</figcaption>
      <svg viewBox="0 -4 300 108" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100C40 100 50 1 110 1H300"/><path d="M0 100C70 100 80 4 170 4H300"/><path d="M0 100C20 100 30 0 70 0H300"/><path d="M0 100C100 100 130 0 220 0H300"/></svg></figure></div>`;
    document.body.appendChild(dlg);
    track = dlg.querySelector('.si-track');
    dots = [...dlg.querySelectorAll('.si-dots button')];
    dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
    dlg.querySelector('.si-x').addEventListener('click', close);
    dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
    /* outside = the press AND the release both land on the dialog's own backdrop */
    let outside = false;
    dlg.addEventListener('pointerdown', e => { outside = e.target === dlg; });
    dlg.addEventListener('click', e => { e.stopPropagation(); if (outside && e.target === dlg) close(); });
    track.addEventListener('scroll', () => {
      const i = Math.round(track.scrollLeft / (track.clientWidth || 1));
      if (i !== index) mark(i);
    }, { passive: true });
    track.addEventListener('keydown', e => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (step) { e.preventDefault(); go(index + step); }
    });
    /* mouse / pen drag pages the track; touch uses native scroll snapping */
    let drag = null;
    track.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || e.button) return;
      e.preventDefault();
      drag = { x: e.clientX, left: track.scrollLeft, from: index };
      track.setPointerCapture(e.pointerId);
      track.classList.add('dragging');
    });
    track.addEventListener('pointermove', e => { if (drag) track.scrollLeft = drag.left - (e.clientX - drag.x); });
    const end = e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, from = drag.from;
      drag = null;
      go(from + (dx < -40 ? 1 : dx > 40 ? -1 : 0));
      /* restore snapping only once the glide is over, so it cannot jump */
      setTimeout(() => track.classList.remove('dragging'), 400);
    };
    track.addEventListener('pointerup', end);
    track.addEventListener('pointercancel', end);
    new MutationObserver(() => { if (dlg.open) paint(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }

  function open() {
    if (!dlg) build();
    if (dlg.open) return;
    /* logo follows the layout: LineageOS in the Android view, KDE Plasma on desktop (same query as app.js) */
    const phone = matchMedia('(max-width:768px),(hover:none) and (pointer:coarse) and (orientation:portrait) and (max-width:1100px),(hover:none) and (pointer:coarse) and (max-height:500px)').matches;
    const art = dlg.querySelector('.si-art');
    art.classList.toggle('si-lineage', phone);
    art.setAttribute('aria-label', phone ? 'LineageOS logo' : 'KDE Plasma logo');
    dlg.showModal();
    paint();
    go(0, true);
    mark(0);
  }

  window.SysInfo = { open };
  document.addEventListener('click', e => { if (e.target.closest('[data-sysinfo-open]')) open(); });
})();
