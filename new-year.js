/**
 * Roohira Collection - Happy New Year 2027 Celebration
 * Features:
 * - Professional luxury Happy New Year 2027 greeting modal on site open (once per session)
 * - Continuous "mal wedi" (fireworks) canvas effect inside the main header (nav#navbar)
 * - Automatically stops on 2027-01-20 00:00:00 (local time)
 */

(function () {
  'use strict';

  if (window.__roohiraNewYearInitialized) return;
  window.__roohiraNewYearInitialized = true;

  // Stop automatically on 2027/01/20 at 00:00:00
  const END_TIMESTAMP = new Date(2027, 0, 20, 0, 0, 0).getTime();
  const SESSION_KEY = 'roohira_ny_2027_wished';

  function isNewYearActive() {
    return Date.now() < END_TIMESTAMP;
  }

  function isExcludedPage() {
    const path = (window.location.pathname || '').toLowerCase();
    return path.endsWith('/admin.html') || path.endsWith('/database.html') || path === 'admin.html' || path === 'database.html';
  }

  if (!isNewYearActive() || isExcludedPage()) {
    return;
  }

  let headerAnimId = null;
  let modalAnimId = null;
  let expiryCheckInterval = null;
  let resizeObserver = null;
  let resizeHandler = null;
  let visibilityHandler = null;

  function injectStyles() {
    if (document.getElementById('roohira-ny-styles')) return;

    const style = document.createElement('style');
    style.id = 'roohira-ny-styles';
    style.textContent = `
      nav#navbar.ny-fireworks-active {
        overflow: hidden;
      }
      nav#navbar.ny-fireworks-active > *:not(.ny-header-canvas) {
        position: relative;
        z-index: 2;
      }
      .ny-header-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 1;
        display: block;
      }

      /* Professional Light-Theme Editorial New Year Wish Modal */
      .ny-wish-backdrop {
        position: fixed;
        inset: 0;
        z-index: 100000;
        background: rgba(26, 15, 10, 0.34);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1.25rem;
        opacity: 0;
        transition: opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .ny-wish-backdrop.is-visible {
        opacity: 1;
      }
      .ny-wish-backdrop.is-closing {
        opacity: 0;
        pointer-events: none;
      }
      .ny-modal-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 0;
      }
      .ny-wish-card {
        position: relative;
        z-index: 1;
        width: 100%;
        max-width: 490px;
        background: linear-gradient(165deg, #FFFFFF 0%, #FAF7F2 100%);
        border: 1px solid rgba(198, 162, 107, 0.5);
        box-shadow: 0 28px 64px rgba(26, 15, 10, 0.18), 0 0 0 1px rgba(255, 255, 255, 0.8) inset;
        padding: 2.75rem 2.4rem 2.4rem;
        text-align: center;
        color: #1D140F;
        transform: translateY(18px) scale(0.97);
        transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
        overflow: hidden;
      }
      .ny-wish-backdrop.is-visible .ny-wish-card {
        transform: translateY(0) scale(1);
      }
      .ny-wish-card::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        background: linear-gradient(90deg, transparent, #C6A26B, #9F7D47, #C6A26B, transparent);
      }
      .ny-wish-card::after {
        content: '';
        position: absolute;
        inset: 10px;
        border: 1px solid rgba(198, 162, 107, 0.22);
        pointer-events: none;
      }
      .ny-wish-close {
        position: absolute;
        top: 18px;
        right: 18px;
        z-index: 2;
        width: 32px;
        height: 32px;
        border: 1px solid #E8DFD5;
        background: #FFFFFF;
        color: #6E6157;
        font-size: 1.2rem;
        line-height: 1;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
      }
      .ny-wish-close:hover {
        background: #FAF7F2;
        color: #1A0F0A;
        border-color: #C6A26B;
        transform: rotate(90deg);
      }
      .ny-wish-brand {
        font-family: 'Plus Jakarta Sans', sans-serif;
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: 0.34em;
        text-transform: uppercase;
        color: #9F7D47;
        margin-bottom: 0.9rem;
      }
      .ny-wish-year-badge {
        display: inline-block;
        padding: 5px 15px;
        border: 1px solid rgba(198, 162, 107, 0.45);
        background: #F3ECE1;
        color: #885B33;
        font-family: 'Plus Jakarta Sans', sans-serif;
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.24em;
        text-transform: uppercase;
        margin-bottom: 1.1rem;
      }
      .ny-wish-title {
        font-family: 'Playfair Display', 'Cormorant Garamond', Georgia, serif;
        font-size: clamp(1.9rem, 4.5vw, 2.5rem);
        font-weight: 700;
        line-height: 1.16;
        margin: 0 0 0.85rem;
        color: #1A0F0A;
        letter-spacing: -0.01em;
      }
      .ny-wish-title span {
        color: #9F7D47;
      }
      .ny-wish-divider {
        width: 52px;
        height: 1px;
        background: linear-gradient(90deg, transparent, #C6A26B, transparent);
        margin: 0 auto 1.2rem;
      }
      .ny-wish-message {
        font-family: 'Plus Jakarta Sans', sans-serif;
        font-size: 0.94rem;
        line-height: 1.75;
        color: #4A3B32;
        margin: 0 0 0.9rem;
        font-weight: 400;
      }
      .ny-wish-signature {
        font-family: 'Cormorant Garamond', 'Playfair Display', Georgia, serif;
        font-size: 1.02rem;
        font-style: italic;
        color: #885B33;
        margin: 0 0 1.75rem;
      }
      .ny-wish-cta {
        position: relative;
        z-index: 2;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 0.9rem 2.2rem;
        background: #1A0F0A;
        color: #FAF7F2;
        border: 1px solid #1A0F0A;
        font-family: 'Plus Jakarta Sans', sans-serif;
        font-size: 0.8rem;
        font-weight: 700;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        cursor: pointer;
        transition: background 0.25s ease, border-color 0.25s ease, transform 0.2s ease, box-shadow 0.2s ease;
        box-shadow: 0 10px 24px rgba(26, 15, 10, 0.16);
      }
      .ny-wish-cta:hover {
        background: #9F7D47;
        border-color: #9F7D47;
        color: #FFFFFF;
        transform: translateY(-2px);
        box-shadow: 0 14px 28px rgba(159, 125, 71, 0.28);
      }
      @media (max-width: 480px) {
        .ny-wish-card {
          padding: 2.2rem 1.5rem 1.9rem;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // High-contrast luxury festive palette for light header background
  const HEADER_COLORS = [
    '#C6A26B', // Champagne Gold
    '#B8860B', // Burnished Gold
    '#D92D20', // Crimson Red
    '#2563EB', // Royal Blue
    '#059669', // Emerald
    '#7C3AED', // Amethyst
    '#D97706'  // Warm Amber
  ];

  // Brighter palette for dark modal backdrop
  const MODAL_COLORS = [
    '#FFE599',
    '#DFCA9B',
    '#C6A26B',
    '#FF7A59',
    '#60A5FA',
    '#34D399',
    '#F472B6'
  ];

  function createFireworkEngine(canvas, options) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const palette = options.palette;
    const isHeader = Boolean(options.isHeader);
    const rockets = [];
    const sparks = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastTime = performance.now();
    let spawnTimer = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function launchRocket() {
      const x = width * (0.06 + Math.random() * 0.88);
      const targetY = isHeader
        ? height * (0.16 + Math.random() * 0.46)
        : height * (0.14 + Math.random() * 0.42);
      const color = palette[Math.floor(Math.random() * palette.length)];
      const vx = (Math.random() - 0.5) * (isHeader ? 0.55 : 1.1);
      const vy = isHeader
        ? -(2.1 + Math.random() * 1.1)
        : -(5.5 + Math.random() * 2.8);

      rockets.push({
        x,
        y: height + 2,
        vx,
        vy,
        targetY,
        color,
        trail: []
      });
    }

    function burst(x, y, color) {
      const count = isHeader ? (18 + Math.floor(Math.random() * 10)) : (34 + Math.floor(Math.random() * 18));
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = isHeader
          ? (0.75 + Math.random() * 1.65)
          : (1.5 + Math.random() * 3.8);
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: isHeader ? (0.018 + Math.random() * 0.014) : (0.012 + Math.random() * 0.012),
          size: isHeader ? (1.4 + Math.random() * 1.4) : (1.8 + Math.random() * 1.8),
          color: Math.random() < 0.25 ? '#D4AF37' : color
        });
      }
    }

    function step(now) {
      const dt = Math.min(32, Math.max(8, now - lastTime)) / 16.67;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      spawnTimer += dt * 16.67;
      const spawnEvery = isHeader ? 480 : 520;
      if (spawnTimer >= spawnEvery) {
        spawnTimer = 0;
        if (rockets.length < (isHeader ? 4 : 6)) {
          launchRocket();
        }
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > (isHeader ? 5 : 8)) r.trail.shift();

        r.x += r.vx * dt;
        r.y += r.vy * dt;

        // Draw subtle rocket trail
        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          ctx.globalAlpha = ((t + 1) / r.trail.length) * (isHeader ? 0.45 : 0.65);
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, isHeader ? 1.3 : 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = isHeader ? 0.85 : 1;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, isHeader ? 1.8 : 2.3, 0, Math.PI * 2);
        ctx.fill();

        if (r.y <= r.targetY) {
          burst(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= Math.pow(0.965, dt);
        s.vy = s.vy * Math.pow(0.965, dt) + (isHeader ? 0.025 : 0.045) * dt;
        s.alpha -= s.decay * dt;

        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = Math.max(0, s.alpha * (isHeader ? 0.82 : 0.95));
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
    }

    resize();
    // Seed an immediate initial burst so the effect is visible right away
    launchRocket();

    return {
      resize,
      step,
      resetClock() {
        lastTime = performance.now();
      }
    };
  }

  function initHeaderFireworks() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;
    if (navbar.querySelector('.ny-header-canvas')) return;

    navbar.classList.add('ny-fireworks-active');
    const canvas = document.createElement('canvas');
    canvas.className = 'ny-header-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    navbar.insertBefore(canvas, navbar.firstChild);

    const engine = createFireworkEngine(canvas, {
      palette: HEADER_COLORS,
      isHeader: true
    });
    if (!engine) return;

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => engine.resize());
      resizeObserver.observe(navbar);
    } else {
      resizeHandler = () => engine.resize();
      window.addEventListener('resize', resizeHandler);
    }

    visibilityHandler = () => {
      if (!document.hidden) {
        engine.resetClock();
      }
    };
    document.addEventListener('visibilitychange', visibilityHandler);

    function loop(now) {
      if (!isNewYearActive()) {
        cleanup();
        return;
      }
      if (!document.hidden) {
        engine.step(now);
      }
      headerAnimId = requestAnimationFrame(loop);
    }

    headerAnimId = requestAnimationFrame(loop);
  }

  function showNewYearWishModal() {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') return;
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch (e) {
      // Proceed even if sessionStorage is restricted
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'ny-wish-backdrop';
    backdrop.id = 'roohira-ny-wish-modal';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'ny-wish-title');

    backdrop.innerHTML = `
      <canvas class="ny-modal-canvas" aria-hidden="true"></canvas>
      <div class="ny-wish-card">
        <button type="button" class="ny-wish-close" aria-label="Close New Year greeting">&times;</button>
        <div class="ny-wish-brand">Roohira Collection</div>
        <div class="ny-wish-year-badge">Season&rsquo;s Greetings &middot; 2027</div>
        <h2 class="ny-wish-title" id="ny-wish-title">Happy New Year <span>2027</span></h2>
        <div class="ny-wish-divider"></div>
        <p class="ny-wish-message">
          May the year ahead bring you timeless elegance, lasting prosperity, and moments worth celebrating.
          Thank you for choosing Roohira Collection as your style destination.
        </p>
        <p class="ny-wish-signature">With warm regards, The Roohira Collection Team</p>
        <button type="button" class="ny-wish-cta">Explore Collection</button>
      </div>
    `;

    document.body.appendChild(backdrop);

    const modalCanvas = backdrop.querySelector('.ny-modal-canvas');
    const modalEngine = modalCanvas
      ? createFireworkEngine(modalCanvas, { palette: MODAL_COLORS, isHeader: false })
      : null;

    function modalLoop(now) {
      if (!document.body.contains(backdrop) || !isNewYearActive()) {
        if (modalAnimId) cancelAnimationFrame(modalAnimId);
        modalAnimId = null;
        return;
      }
      if (modalEngine && !document.hidden) {
        modalEngine.step(now);
      }
      modalAnimId = requestAnimationFrame(modalLoop);
    }

    if (modalEngine) {
      modalAnimId = requestAnimationFrame(modalLoop);
    }

    requestAnimationFrame(() => {
      backdrop.classList.add('is-visible');
    });

    function closeModal() {
      backdrop.classList.add('is-closing');
      backdrop.classList.remove('is-visible');
      document.removeEventListener('keydown', onKeyDown);
      setTimeout(() => {
        if (modalAnimId) {
          cancelAnimationFrame(modalAnimId);
          modalAnimId = null;
        }
        if (backdrop.parentNode) {
          backdrop.parentNode.removeChild(backdrop);
        }
      }, 380);
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') closeModal();
    }

    const closeBtn = backdrop.querySelector('.ny-wish-close');
    const ctaBtn = backdrop.querySelector('.ny-wish-cta');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (ctaBtn) ctaBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });
    document.addEventListener('keydown', onKeyDown);
  }

  function cleanup() {
    if (headerAnimId) {
      cancelAnimationFrame(headerAnimId);
      headerAnimId = null;
    }
    if (modalAnimId) {
      cancelAnimationFrame(modalAnimId);
      modalAnimId = null;
    }
    if (expiryCheckInterval) {
      clearInterval(expiryCheckInterval);
      expiryCheckInterval = null;
    }
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    if (resizeHandler) {
      window.removeEventListener('resize', resizeHandler);
      resizeHandler = null;
    }
    if (visibilityHandler) {
      document.removeEventListener('visibilitychange', visibilityHandler);
      visibilityHandler = null;
    }

    const navbar = document.getElementById('navbar');
    if (navbar) {
      navbar.classList.remove('ny-fireworks-active');
      const canvas = navbar.querySelector('.ny-header-canvas');
      if (canvas && canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    }

    const modal = document.getElementById('roohira-ny-wish-modal');
    if (modal && modal.parentNode) {
      modal.parentNode.removeChild(modal);
    }
  }

  function start() {
    if (!isNewYearActive()) return;
    injectStyles();
    initHeaderFireworks();
    showNewYearWishModal();

    // Also periodically verify expiration in case tab stays open past 2027-01-20 00:00:00
    expiryCheckInterval = setInterval(() => {
      if (!isNewYearActive()) {
        cleanup();
      }
    }, 30000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
