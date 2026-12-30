/* Reader Mode: one shared state (html[data-reader] + localStorage). Theme, animation and wallpaper settings are never written. */
(() => {
  const root = document.documentElement, KEY = 'reader-mode';
  const MODES = [['ambient', 'meteor', 'Ambient'], ['dark', 'book-open', 'Dark Paper'], ['light', 'newspaper', 'Light Paper']];
  const LOCKED = '#panel-theme-btn,[data-theme-choice],[data-tile=theme],[data-a=theme],[data-a=anim],[data-a=wall],[data-x=theme],[data-x=anim],[data-x=wall]';
  const icon = n => `<i class="fa-solid fa-${n}" aria-hidden="true"></i>`;
  const options = () => MODES.map(([k, i, t]) => `<button type="button" data-rm="${k}" aria-label="${t}" title="${t}">${icon(i)}</button>`).join('');
  let mode = 'ambient';
  try { mode = localStorage.getItem(KEY) || mode; } catch (e) { }

  /* one screen-sized sheet drawn at random, so nothing tiles and no two windows sit on the same fibres */
  let drawn = '';
  function washi() {
    const c = document.querySelector('canvas.rm-grain'), W = innerWidth, H = Math.max(innerHeight, screen.height);
    const key = mode + W + 'x' + H;
    if (!c || mode === 'ambient' || key === drawn) return;
    drawn = key; c.width = W; c.height = H;
    const x = c.getContext('2d'), dark = mode === 'dark', ink = dark ? '226,222,212' : '92,84,68', R = Math.random;
    const noise = (w, h, a) => {
      const n = document.createElement('canvas'); n.width = w; n.height = h;
      const g = n.getContext('2d'), d = g.createImageData(w, h), rgb = ink.split(',');
      for (let i = 0; i < d.data.length; i += 4) { d.data[i] = rgb[0]; d.data[i + 1] = rgb[1]; d.data[i + 2] = rgb[2]; d.data[i + 3] = R() * R() * a; }
      g.putImageData(d, 0, 0); return n;
    };
    if (!dark) { x.fillStyle = '#fbf3e0'; x.fillRect(0, 0, W, H); }                    // ivory sheet, multiplied onto the page
    x.drawImage(noise(Math.ceil(W / 90), Math.ceil(H / 90), dark ? 22 : 30), 0, 0, W, H);   // soft density clouds
    x.drawImage(noise(W, H, dark ? 26 : 34), 0, 0);                                        // fine grain
    x.lineCap = 'round';
    for (let i = W * H / 700; i > 0; i--) {                                                // fibres
      const px = R() * W, py = R() * H, t = R() * 6.283, long = R() < .04, len = long ? 25 + R() * 45 : 3 + R() * 12;
      const dx = Math.cos(t) * len, dy = Math.sin(t) * len;
      x.strokeStyle = `rgba(${ink},${(dark ? .03 : .05) + R() * (dark ? .07 : .1)})`; x.lineWidth = .3 + R() * (long ? .7 : .5);
      x.beginPath(); x.moveTo(px, py);
      x.quadraticCurveTo(px + dx / 2 + (R() - .5) * len * .6, py + dy / 2 + (R() - .5) * len * .6, px + dx, py + dy); x.stroke();
    }
  }
  addEventListener('resize', () => setTimeout(washi, 200));
  function paint() {
    const paper = mode !== 'ambient';
    if (paper) root.dataset.reader = mode; else delete root.dataset.reader;
    washi();
    document.querySelectorAll('[data-rm]').forEach(b => b.setAttribute('aria-pressed', b.dataset.rm === mode));
    document.querySelectorAll('.wb-rm-now i').forEach(i => i.className = 'fa-solid fa-' + (MODES.find(m => m[0] === mode) || MODES[0])[1]);
    const at = MODES.findIndex(m => m[0] === mode), now = MODES[at < 0 ? 0 : at];
    document.querySelectorAll('.rm-tile').forEach(t => {
      t.querySelector('i').className = 'fa-solid fa-' + now[1];
      t.querySelector('small').textContent = now[2];
      t.setAttribute('aria-pressed', paper);
    });
    document.querySelectorAll(LOCKED).forEach(n => paper ? n.setAttribute('aria-disabled', 'true') : n.removeAttribute('aria-disabled'));
  }
  function mount() {
    const mute = document.getElementById('wb-mute');
    if (mute && !document.querySelector('.wb-rm')) {
      mute.insertAdjacentHTML('afterend', `<div class="wb-chip wb-rm" role="group" aria-label="Reader Mode"><button type="button" class="wb-rm-now" aria-label="Reader Mode" title="Reader Mode">${icon('meteor')}</button><span class="wb-rm-opts">${options()}</span></div>`);
    }
    const chat = document.querySelector('#adr-top [data-tile=chat]');
    if (chat) chat.outerHTML = `<button class="adr-tile rm-tile" type="button" data-rm-next><span class="ic">${icon('meteor')}</span><span class="tx"><b>Reader</b><small></small></span></button>`;
    if (!document.querySelector('.rm-grain')) document.body.insertAdjacentHTML('beforeend', '<div class="rm-mono" aria-hidden="true"></div><canvas class="rm-grain" aria-hidden="true"></canvas><svg width="0" height="0" aria-hidden="true" style="position:absolute"><filter id="rm-ink" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.5" xChannelSelector="R" yChannelSelector="G"/></filter><filter id="rm-ink-soft" x="-5%" y="-15%" width="110%" height="130%"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="2" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1" xChannelSelector="R" yChannelSelector="G"/></filter></svg>');
    paint();
  }
  /* same ink spread as the theme switch, then a toast. On phones the panel closes with it, like the Theme tile */
  function choose(next, at, fromPanel) {
    const apply = () => {
      mode = next;
      try { localStorage.setItem(KEY, mode); } catch (err) { }
      paint();
      const grab = fromPanel && document.querySelector('#adr-shade.open .adr-grab');
      if (grab) grab.click();
    };
    const toast = () => { if (window.NotifToast) window.NotifToast('theme', 'Reader Mode: ' + MODES.find(m => m[0] === next)[2]); };
    if (window.InkTheme && !window.InkTheme.active()) window.InkTheme.run(apply, at).then(toast); else { apply(); toast(); }
  }
  addEventListener('click', e => {
    const pick = e.target.closest('[data-rm],[data-rm-next],.wb-rm-now');
    if (pick) {
      e.stopPropagation();
      const next = pick.dataset.rm || MODES[(MODES.findIndex(m => m[0] === mode) + 1) % MODES.length][0];
      if (next !== mode) choose(next, e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : null, !!pick.closest('.rm-tile'));
    } else if (mode !== 'ambient' && e.target.closest(LOCKED)) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);
  addEventListener('storage', e => { if (e.key === KEY) { mode = e.newValue || 'ambient'; paint(); } });
  mount();
  addEventListener('load', () => { mount(); setTimeout(mount, 1500); });   // some controls are built late
})();
