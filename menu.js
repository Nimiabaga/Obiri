// OBÍRÍ — shared menu script: live prices from the Google Sheet + Christmas touch.
(function () {
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbzglCNUwMTg89aylX0vfv5_w9N1x2Ay1JKtNCq2AiP64vJ8ZuJjzaL9oHipM_-yJmxsww/exec';
  const TOKEN = 'Forgive1988@';

  // Same slug rule the old pages used for their price-* ids.
  function slug(name) {
    return String(name)
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]/gi, '-')
      .replace(/-+/g, '-')
      .toLowerCase()
      .replace(/^-|-$/g, '');
  }
  function naira(n) {
    return (!n || isNaN(n)) ? '₦0' : '₦' + Number(n).toLocaleString();
  }

  // Stagger the entrance animation of rows/cards.
  document.querySelectorAll('.item, .link-row, .f-card').forEach((el, i) => el.style.setProperty('--i', i));

  // Static prices written in the page (data-price) — shown as-is.
  document.querySelectorAll('[data-price]').forEach(el => {
    const p = el.querySelector('.item-price');
    if (p) p.textContent = naira(el.dataset.price);
  });

  // Live prices: rows with data-key are filled from the sheet.
  const keyed = document.querySelectorAll('[data-key]');
  if (keyed.length) {
    const type = document.body.dataset.type || '';
    const cats = (document.body.dataset.cats || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    fetch(`${ENDPOINT}?token=${encodeURIComponent(TOKEN)}`)
      .then(r => r.json())
      .then(res => {
        if (!res.ok || !Array.isArray(res.rows)) return;
        const byKey = {};
        res.rows.forEach(item => {
          if (!item.name) return;
          if (type && item.type !== type) return;
          const cat = (item.cat || '').toLowerCase();
          if (cats.length && !cats.some(c => cat.includes(c))) return;
          byKey[slug(item.name)] = item; // later rows win, as before
        });
        keyed.forEach(el => {
          const item = byKey[el.dataset.key];
          const p = el.querySelector('.item-price');
          if (!item || !p) return;
          p.textContent = naira(item.price);
          el.classList.toggle('soldout', item.available !== true);
          if (item.available !== true) {
            p.insertAdjacentHTML('beforeend', '<span class="soldout-label">Sold out</span>');
          }
        });
      })
      .catch(() => {});
  }

  // ---------- Christmas touch (1 Dec – 6 Jan) ----------
  const now = new Date();
  const m = now.getMonth(), d = now.getDate();
  const festive = (m === 11) || (m === 0 && d <= 6);
  const root = document.documentElement;
  if (!festive) { document.body.classList.remove('xmas'); root.classList.remove('splash-pending'); return; }
  if (!document.body.classList.contains('xmas')) { root.classList.remove('splash-pending'); return; }

  // Splash: the inline script in <head> sets .splash-pending on the first page of a visit.
  if (root.classList.contains('splash-pending')) {
    const sp = document.createElement('div');
    sp.id = 'splash';
    sp.setAttribute('aria-hidden', 'true');
    sp.innerHTML =
      '<img class="sp-logo" src="images/obiri.png" alt="" />' +
      '<div class="sp-holly"><svg viewBox="0 0 24 24"><path fill="#2f7a55" d="M11 12c-2-3-6-3-8-1 2 0 3 1 3 3 1-1 3-1 5-2Zm2 0c2-3 6-3 8-1-2 0-3 1-3 3-1-1-3-1-5-2Z"/><circle cx="10.5" cy="13.5" r="1.8" fill="#c0392b"/><circle cx="13.5" cy="13.5" r="1.8" fill="#c0392b"/><circle cx="12" cy="11" r="1.8" fill="#e04b3c"/></svg></div>' +
      '<p class="sp-title">Merry Christmas</p>' +
      '<p class="sp-sub">&amp; a Happy New Year</p>' +
      '<span class="sp-hint">Tap to continue</span>';
    document.body.appendChild(sp);
    root.classList.remove('splash-pending');
    try { sessionStorage.setItem('obiri-splash', '1'); } catch (e) {}
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      sp.classList.add('out');
      setTimeout(() => sp.remove(), 700);
    };
    // No tap: move on quietly.
    const autoClose = setTimeout(close, 5000);
    // Tap: phones only allow sound after a tap, so the tune starts here.
    sp.addEventListener('click', () => {
      if (closed) return;
      clearTimeout(autoClose);
      sp.classList.add('playing');
      sp.querySelector('.sp-hint').textContent = '♪ ♫ ♪';
      playTune();
      setTimeout(close, 3500);
    }, { once: true });
  }

  // Short Christmas tune (~10 s), fades out and stops by itself.
  function playTune() {
    try {
      const a = new Audio('audio/christmas.mp3');
      a.volume = 0.5;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
      const fade = setInterval(() => {
        if (a.currentTime >= 8.5) a.volume = Math.max(0, a.volume - 0.05);
        if (a.currentTime >= 10 || a.volume === 0 || a.ended) {
          a.pause();
          clearInterval(fade);
        }
      }, 100);
      setTimeout(() => { a.pause(); clearInterval(fade); }, 12000); // hard stop

    } catch (e) {}
  }

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let w, h, dpr;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = innerWidth * dpr;
    h = canvas.height = innerHeight * dpr;
  }
  resize();
  addEventListener('resize', resize);

  const flakes = Array.from({ length: innerWidth < 600 ? 28 : 45 }, () => ({
    x: Math.random(), y: Math.random(),
    r: 0.8 + Math.random() * 1.8,
    s: 0.00025 + Math.random() * 0.0006,
    drift: Math.random() * Math.PI * 2,
    a: 0.25 + Math.random() * 0.45
  }));

  function tick() {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.s;
      f.drift += 0.01;
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      const x = (f.x + Math.sin(f.drift) * 0.01) * w;
      ctx.beginPath();
      ctx.arc(x, f.y * h, f.r * dpr, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${f.a})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
