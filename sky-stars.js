(function () {
  if (document.getElementById('itmecSkyCanvas')) return;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Ensure elegant display font for the weBnovA developer credit loads on every page
  if (!document.getElementById('itmecDevBrandFont')) {
    const gf = document.createElement('link');
    gf.id = 'itmecDevBrandFont';
    gf.rel = 'stylesheet';
    gf.href = 'https://fonts.googleapis.com/css2?family=Kaushan+Script&family=Pacifico&display=swap';
    document.head.appendChild(gf);
  }

  // Inject pure Midnight Sky Blue theme, glittering stars, brighter dept title,
  // matching sky-blue hover effects, elegant yellow weBnovA credit, and safe top-layer modal stacking across all 10 pages.
  const style = document.createElement('style');
  style.id = 'itmecSkyStyle';
  style.textContent = `
    #itmecSkyCanvas {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 0;
      pointer-events: none;
      opacity: 0.98;
    }

    /* Lift ONLY content landmarks above the star canvas — never touch fixed modals/nav/preloaders */
    body > .masthead,
    body > header,
    body > main,
    body > section,
    body > footer,
    body > .site-footer {
      position: relative;
      z-index: 1;
    }

    /* Always keep modals, lightboxes & profile biography modal on top with clean blur */
    .profile-modal,
    .admin-modal,
    .modal-overlay {
      position: fixed !important;
      inset: 0 !important;
      z-index: 2147483600 !important;
    }
    .profile-modal.open,
    .admin-modal.open,
    .modal-overlay.open {
      background: rgba(2, 6, 23, 0.78) !important;
      backdrop-filter: blur(14px) !important;
      -webkit-backdrop-filter: blur(14px) !important;
      pointer-events: auto !important;
    }

    .masthead, .section-dark, .site-footer, .hero, .fac-hero, .ud-stage, .portal-hero, .contact-hero, .notes-hero, .gal-hero, .ev-hero, .about-hero {
      background-color: transparent !important;
      background-image:
        radial-gradient(ellipse at 18% 12%, rgba(56, 189, 248, 0.14), transparent 46%),
        radial-gradient(ellipse at 82% 20%, rgba(99, 102, 241, 0.12), transparent 48%),
        radial-gradient(ellipse at 50% 98%, rgba(14, 165, 233, 0.14), transparent 55%) !important;
    }
    .section-dark .aurora-orb, .hero .aurora-orb, .fac-hero .aurora-orb, .ud-stage .aurora-orb {
      opacity: 0.42;
      filter: blur(85px);
      background: radial-gradient(circle, rgba(56, 189, 248, 0.34), rgba(14, 116, 194, 0.14), transparent 72%) !important;
    }
    html, body {
      background: linear-gradient(180deg, #020617 0%, #05112a 32%, #0a1f4a 66%, #0d2b63 86%, #040b1d 100%) fixed !important;
    }

    /* ---------- Matching Sky-Blue Hover Effects ---------- */
    .navbar a {
      transition: color 0.22s ease, background 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease, text-shadow 0.22s ease !important;
    }
    .navbar a:hover,
    .navbar a:focus-visible {
      color: #e0f2fe !important;
      background: linear-gradient(135deg, rgba(14, 165, 233, 0.24), rgba(56, 189, 248, 0.14)) !important;
      border-color: rgba(125, 211, 252, 0.55) !important;
      box-shadow: 0 0 16px rgba(56, 189, 248, 0.3) !important;
      text-shadow: 0 0 10px rgba(56, 189, 248, 0.65) !important;
    }
    .navbar a.nav-cta:hover {
      color: #020617 !important;
      background: linear-gradient(135deg, #38bdf8, #7dd3fc) !important;
      border-color: #bae6fd !important;
      box-shadow: 0 0 24px rgba(56, 189, 248, 0.58), 0 8px 20px rgba(2, 132, 199, 0.36) !important;
      text-shadow: none !important;
    }

    .btn, .btn-primary, .btn-secondary, .btn-gold, .btn-glass,
    .sc-filter-btn, .filter-btn, .cat-btn, .chip, .adm-tab-btn,
    .sc-jump-btn, .soc-btn, .er-reg-btn, .er-filter-btn, .nav-tab {
      transition: transform 0.22s ease, background 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease, color 0.22s ease !important;
    }
    .btn:hover, .btn-primary:hover, .btn-gold:hover, .sc-jump-btn.gold:hover, .er-reg-btn:not(.disabled):hover, .soc-btn:not(.pending):not(.ig):hover {
      border-color: #7dd3fc !important;
      background: linear-gradient(135deg, #0ea5e9, #38bdf8, #7dd3fc) !important;
      color: #020617 !important;
      box-shadow: 0 0 24px rgba(56, 189, 248, 0.5), 0 10px 26px rgba(2, 132, 199, 0.34) !important;
    }
    .btn-secondary:hover, .btn-glass:hover, .sc-jump-btn.glass:hover,
    .sc-filter-btn:hover, .filter-btn:hover, .cat-btn:hover, .chip:hover,
    .adm-tab-btn:hover, .er-filter-btn:hover, .nav-tab:hover {
      border-color: rgba(125, 211, 252, 0.72) !important;
      background: rgba(14, 165, 233, 0.2) !important;
      color: #e0f2fe !important;
      box-shadow: 0 0 18px rgba(56, 189, 248, 0.32) !important;
    }

    /* Card Hover -> Luminous Sky Blue Glow */
    .card:hover, .bento-card:hover, .event-card:hover, .fac-card:hover,
    .pl-card:hover, .ach-card:hover, .bulletin-card:hover, .g-card:hover,
    .soc-card:not(.ig-featured):hover, .er-card:hover, .hs-card:hover,
    .adm-ev-card:hover, .adm-sheet-card:hover, .career-tool-btn:hover,
    .club-card:hover, .feature-card:hover, .ach-box:hover, .stat-card:hover,
    .resource-card:hover, .contact-card:hover, .step-box:hover, .detail-card:hover,
    .portal-card:hover {
      border-color: rgba(56, 189, 248, 0.68) !important;
      box-shadow: 0 0 28px rgba(56, 189, 248, 0.22), 0 18px 42px rgba(2, 8, 28, 0.5) !important;
    }

    /* Links & Contact Hover -> Electric Sky Cyan */
    a.link-arrow:hover, .bulletin-link:hover, .hs-link:hover,
    .pm-contact-item:hover, .er-coord-row:hover {
      color: #7dd3fc !important;
      border-color: rgba(125, 211, 252, 0.55) !important;
      text-shadow: 0 0 10px rgba(56, 189, 248, 0.45) !important;
    }

    /* Inputs / Selects / Textareas Focus & Hover -> Sky Blue Halo */
    input:hover, select:hover, textarea:hover {
      border-color: rgba(56, 189, 248, 0.52) !important;
    }
    input:focus, select:focus, textarea:focus {
      border-color: #38bdf8 !important;
      box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.22), 0 0 16px rgba(14, 165, 233, 0.18) !important;
    }

    ::selection {
      background: rgba(56, 189, 248, 0.35);
      color: #f0f9ff;
    }

    /* Elegant Yellow-Gold weBnovA Developer Credit Wordmark */
    .developer-credit {
      text-align: center !important;
      margin: 18px 0 32px !important;
      opacity: 1 !important;
    }
    .developer-credit > span {
      display: block !important;
      font-size: 0.78rem !important;
      font-weight: 500 !important;
      letter-spacing: 0.14em !important;
      text-transform: uppercase !important;
      color: #cbd5e1 !important;
      margin-bottom: 6px !important;
    }
    .dev-group,
    .admin-modal-brand {
      position: relative !important;
      display: inline-block !important;
      margin: 0 !important;
      padding: 2px 10px 5px !important;
      border: none !important;
      background-color: transparent !important;
      font-family: 'Kaushan Script', 'Pacifico', cursive !important;
      font-weight: 400 !important;
      font-size: clamp(1.15rem, 1.8vw, 1.38rem) !important;
      line-height: 1.2 !important;
      letter-spacing: 0.05em !important;
      background-image: linear-gradient(100deg, #facc15 0%, #fef08a 26%, #fbbf24 52%, #fef9c3 74%, #eab308 100%) !important;
      background-size: 240% auto !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      -webkit-text-fill-color: transparent !important;
      color: transparent !important;
      filter: drop-shadow(0 0 10px rgba(250, 204, 21, 0.36)) drop-shadow(0 4px 16px rgba(2, 6, 23, 0.92)) !important;
      text-shadow: none !important;
      cursor: pointer !important;
      transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), filter 0.28s ease !important;
      animation: webnovaShimmer 6.5s linear infinite !important;
    }
    .admin-modal-brand {
      font-size: 1.55rem !important;
      cursor: default !important;
    }
    .dev-group::after {
      content: '' !important;
      position: absolute !important;
      left: 50% !important;
      bottom: 0 !important;
      width: 44% !important;
      height: 1.5px !important;
      border-radius: 999px !important;
      transform: translateX(-50%) !important;
      background: linear-gradient(90deg, rgba(250, 204, 21, 0), #fde047, #fef9c3, #facc15, rgba(250, 204, 21, 0)) !important;
      opacity: 0.8 !important;
      transition: width 0.3s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease !important;
    }
    .dev-group:hover,
    .dev-group:focus-visible {
      transform: translateY(-2px) scale(1.05) !important;
      filter: drop-shadow(0 0 16px rgba(254, 240, 138, 0.65)) drop-shadow(0 0 28px rgba(250, 204, 21, 0.44)) !important;
      outline: none !important;
    }
    .dev-group:hover::after,
    .dev-group:focus-visible::after {
      width: 92% !important;
      opacity: 1 !important;
    }
    @keyframes webnovaShimmer {
      0% { background-position: 0% center; }
      100% { background-position: 240% center; }
    }
    @media (prefers-reduced-motion: reduce) {
      .dev-group, .admin-modal-brand { animation: none !important; }
    }
  `;
  document.head.appendChild(style);

  const canvas = document.createElement('canvas');
  canvas.id = 'itmecSkyCanvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);

  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1;
  let stars = [], dust = [], shooters = [];

  const STAR_COLORS = [
    [255, 255, 255],
    [224, 242, 254],
    [125, 211, 252],
    [56, 189, 248],
    [186, 230, 253]
  ];

  function rand(min, max) { return Math.random() * (max - min) + min; }

  function initSky() {
    const area = w * h;
    const starCount = Math.min(280, Math.max(100, Math.round(area / 5600)));
    stars = [];
    for (let i = 0; i < starCount; i++) {
      const sparkle = Math.random() < 0.22;
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: sparkle ? rand(1.5, 2.8) : rand(0.55, 1.5),
        baseAlpha: rand(0.3, 0.92),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.015, 0.05),
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
        sparkle
      });
    }

    const dustCount = Math.min(180, Math.max(70, Math.round(area / 10000)));
    dust = [];
    for (let i = 0; i < dustCount; i++) {
      const u = Math.random();
      const spread = (Math.random() + Math.random() + Math.random() - 1.5) * 0.24;
      dust.push({
        x: u * w,
        y: (0.85 - u * 0.65 + spread) * h,
        r: rand(0.5, 1.25),
        alpha: rand(0.12, 0.36),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.008, 0.025)
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initSky();
  }

  function spawnShooter() {
    const angle = rand(0.28, 0.55);
    const speed = rand(7.5, 13);
    shooters.push({
      x: rand(w * 0.05, w * 0.85),
      y: rand(0, h * 0.38),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      len: rand(90, 175),
      life: 0,
      maxLife: rand(34, 58)
    });
  }

  function drawMoonHalo() {
    const mx = w * 0.84;
    const my = h * 0.15;
    const halo = ctx.createRadialGradient(mx, my, 8, mx, my, Math.min(w, h) * 0.34);
    halo.addColorStop(0, 'rgba(224, 242, 254, 0.22)');
    halo.addColorStop(0.18, 'rgba(125, 211, 252, 0.14)');
    halo.addColorStop(0.45, 'rgba(14, 165, 233, 0.06)');
    halo.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, Math.min(w, h) * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCrossStar(x, y, size, alpha, rgb) {
    ctx.save();
    ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(x - size * 2.8, y);
    ctx.lineTo(x + size * 2.8, y);
    ctx.moveTo(x, y - size * 2.8);
    ctx.lineTo(x, y + size * 2.8);
    ctx.stroke();
    ctx.restore();
  }

  function renderFrame() {
    ctx.clearRect(0, 0, w, h);

    // Still deep midnight-to-horizon sky gradient (no waves or floating orbs)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, 'rgba(2, 6, 23, 0.96)');
    skyGrad.addColorStop(0.38, 'rgba(7, 22, 54, 0.64)');
    skyGrad.addColorStop(0.75, 'rgba(12, 42, 92, 0.36)');
    skyGrad.addColorStop(1, 'rgba(14, 116, 194, 0.2)');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    drawMoonHalo();

    // Diagonal Milky Way stardust band
    for (let i = 0; i < dust.length; i++) {
      const d = dust[i];
      if (!reducedMotion) d.phase += d.speed;
      const a = d.alpha * (reducedMotion ? 1 : 0.6 + 0.4 * Math.sin(d.phase));
      ctx.fillStyle = `rgba(186, 230, 253, ${a})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fixed glittering stars + 4-point cross sparkles
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (!reducedMotion) s.phase += s.speed;
      const twinkle = reducedMotion ? 1 : (0.28 + 0.72 * Math.pow((Math.sin(s.phase) + 1) * 0.5, 2));
      const alpha = Math.min(1, s.baseAlpha * twinkle);

      ctx.fillStyle = `rgba(${s.color[0]},${s.color[1]},${s.color[2]},${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();

      if (s.sparkle && alpha > 0.45) {
        const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 4.4);
        glow.addColorStop(0, `rgba(${s.color[0]},${s.color[1]},${s.color[2]},${alpha * 0.6})`);
        glow.addColorStop(1, `rgba(${s.color[0]},${s.color[1]},${s.color[2]},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 4.4, 0, Math.PI * 2);
        ctx.fill();
        if (alpha > 0.64) drawCrossStar(s.x, s.y, s.r * 1.15, alpha * 0.78, s.color);
      }
    }

    // Occasional shooting stars
    if (!reducedMotion) {
      if (shooters.length < 3 && Math.random() < 0.011) spawnShooter();
      for (let i = shooters.length - 1; i >= 0; i--) {
        const st = shooters[i];
        st.x += st.vx;
        st.y += st.vy;
        st.life++;
        const progress = st.life / st.maxLife;
        const a = Math.sin(progress * Math.PI) * 0.88;
        const mag = Math.hypot(st.vx, st.vy) || 1;
        const tx = st.x - (st.vx / mag) * st.len;
        const ty = st.y - (st.vy / mag) * st.len;

        const grad = ctx.createLinearGradient(st.x, st.y, tx, ty);
        grad.addColorStop(0, `rgba(240, 249, 255, ${a})`);
        grad.addColorStop(0.3, `rgba(125, 211, 252, ${a * 0.72})`);
        grad.addColorStop(0.7, `rgba(56, 189, 248, ${a * 0.25})`);
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        const head = ctx.createRadialGradient(st.x, st.y, 0, st.x, st.y, 8);
        head.addColorStop(0, `rgba(255, 255, 255, ${a})`);
        head.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = head;
        ctx.beginPath();
        ctx.arc(st.x, st.y, 8, 0, Math.PI * 2);
        ctx.fill();

        if (st.life >= st.maxLife) shooters.splice(i, 1);
      }

      requestAnimationFrame(renderFrame);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  renderFrame();
})();
