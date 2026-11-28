/**
 * HemoMatch — Stage 1: Hero Physics Vial, Floating Specimen Parallax & Outlined Marquee
 * Matter.js drops 1 blood droplet per registered donor into the SVG glass vial;
 * liquid fill settles on the live donor count.
 */

window.HeroPhysics = {
  engine: null,
  runnerId: null,
  spawnTimers: [],
  marqueeTickerAdded: false,
  marqueeProgress: 0,
  marqueeSpeedScale: 1,
  parallaxBound: false,
  lastDonorCount: null,

  getToken(name, fallback) {
    const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return val || fallback;
  },

  init(stats, donors = [], recipients = []) {
    const heroEl = document.getElementById('ledgerHero');
    if (!heroEl) return;

    const totalDonors = Number(stats?.totalDonors ?? donors.length ?? 0);
    const availableDonors = Number(stats?.availableDonors ?? 0);
    const capacity = Math.max(20, Math.ceil((totalDonors + 4) / 5) * 5);

    this.renderMetaReadout(totalDonors, availableDonors, capacity);
    this.renderFloatingLabels(donors, recipients);
    this.renderMarquee(donors);
    this.bindParallax(heroEl);
    this.initMarqueeLoop();
    this.animateHeroEntrance(heroEl);

    // Run or update vial physics
    this.setupVial(totalDonors, capacity);
  },

  renderMetaReadout(totalDonors, availableDonors, capacity) {
    const countEl = document.getElementById('heroVialLiveCount');
    const capEl = document.getElementById('heroVialCapacity');
    const subEl = document.getElementById('heroVialSubLabel');
    if (capEl) capEl.textContent = `/ ${capacity} UNITS`;
    if (subEl) subEl.textContent = `${availableDonors} CLEARED FOR TRANSFUSION`;
    if (countEl && LedgerMotion.reducedMotion) {
      countEl.textContent = String(totalDonors).padStart(2, '0');
    }
  },

  animateHeroEntrance(heroEl) {
    if (LedgerMotion.reducedMotion || !window.gsap) return;
    if (heroEl.dataset.animated === 'true') return;
    heroEl.dataset.animated = 'true';

    const lines = heroEl.querySelectorAll('.hero-headline-line');
    const meta = heroEl.querySelector('.hero-subcopy');
    const stamps = heroEl.querySelectorAll('.hero-float-stamp');

    gsap.fromTo(lines,
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }
    );
    if (meta) {
      gsap.fromTo(meta,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, delay: 0.18, ease: 'power3.out', clearProps: 'transform' }
      );
    }
    if (stamps.length) {
      gsap.fromTo(stamps,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.55, stagger: 0.05, delay: 0.22, ease: 'power3.out' }
      );
    }
  },

  renderFloatingLabels(donors, recipients) {
    const layer = document.getElementById('heroFloatLayer');
    if (!layer) return;

    const slots = [
      { top: '12%', left: '53%', depth: 0.28 },
      { top: '28%', right: '3%', depth: 0.40 },
      { top: '62%', left: '49%', depth: 0.22 },
      { bottom: '12%', right: '4%', depth: 0.34 },
      { top: '8%', right: '6%', depth: 0.18 },
      { bottom: '18%', left: '52%', depth: 0.30 }
    ];

    const items = [];
    if (recipients.length) {
      const crit = recipients.filter(r => r.urgency === 'CRITICAL');
      crit.slice(0, 3).forEach(r => items.push({
        stamp: r.requiredBloodGroup,
        code: r.recipientId,
        city: r.city,
        urgent: true
      }));
    }
    if (donors.length) {
      donors.slice(0, 6 - items.length).forEach(d => items.push({
        stamp: d.bloodGroup,
        code: d.donorId,
        city: d.city,
        urgent: false
      }));
    }

    // Deterministic fallback specimen stamps if empty
    const defaults = [
      { stamp: 'O-', code: 'D103', city: 'Pune', urgent: false },
      { stamp: 'AB-', code: 'D110', city: 'Nashik', urgent: false },
      { stamp: 'B-', code: 'R102', city: 'Nashik', urgent: true },
      { stamp: 'O+', code: 'D1', city: 'Pune', urgent: false },
      { stamp: 'B+', code: 'R106', city: 'Mumbai', urgent: true },
      { stamp: 'A-', code: 'D108', city: 'Mumbai', urgent: false }
    ];
    while (items.length < 6) {
      items.push(defaults[items.length]);
    }

    layer.innerHTML = items.slice(0, 6).map((item, i) => {
      const pos = slots[i];
      const posStyle = Object.entries(pos)
        .filter(([k]) => k !== 'depth')
        .map(([k, v]) => `${k}:${v}`)
        .join(';');
      return `
        <div class="hero-float-stamp ${item.urgent ? 'is-urgent' : ''}"
             data-depth="${pos.depth}"
             style="${posStyle}">
          <span class="hero-float-group">${escapeHtml(item.stamp)}</span>
          <span class="hero-float-meta">${escapeHtml(item.code)} &middot; ${escapeHtml(item.city).toUpperCase()}</span>
        </div>
      `;
    }).join('');
  },

  bindParallax(heroEl) {
    if (this.parallaxBound || LedgerMotion.reducedMotion || !window.gsap) return;
    this.parallaxBound = true;

    const getQuickSetters = () => {
      return Array.from(heroEl.querySelectorAll('.hero-float-stamp')).map(el => ({
        depth: parseFloat(el.dataset.depth || '0.25'),
        xTo: gsap.quickTo(el, 'x', { duration: 0.65, ease: 'power3.out' }),
        yTo: gsap.quickTo(el, 'y', { duration: 0.65, ease: 'power3.out' })
      }));
    };

    let setters = getQuickSetters();

    heroEl.addEventListener('pointermove', (e) => {
      if (LedgerMotion.reducedMotion) return;
      if (!setters.length || !document.body.contains(heroEl.querySelector('.hero-float-stamp'))) {
        setters = getQuickSetters();
      }
      const rect = heroEl.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;

      setters.forEach(({ depth, xTo, yTo }) => {
        xTo(nx * 46 * depth);
        yTo(ny * 34 * depth);
      });
    }, { passive: true });

    heroEl.addEventListener('pointerleave', () => {
      setters.forEach(({ xTo, yTo }) => {
        xTo(0);
        yTo(0);
      });
    });
  },

  renderMarquee(donors) {
    const trackWrap = document.getElementById('heroMarqueeTracks');
    if (!trackWrap) return;

    const groups = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
    const counts = {};
    groups.forEach(g => { counts[g] = 0; });
    donors.forEach(d => {
      if (counts[d.bloodGroup] !== undefined) counts[d.bloodGroup]++;
    });

    const buildChunk = () => groups.map(g => `
      <span class="marquee-group-item" data-group="${g}" title="${g}: ${counts[g]} registered">
        <span class="marquee-group-glyph">${g}</span>
        <span class="marquee-group-count">${String(counts[g]).padStart(2, '0')}</span>
      </span>
    `).join('<span class="marquee-sep" aria-hidden="true">/</span>');

    const chunk = buildChunk();
    trackWrap.innerHTML = `
      <div class="hero-marquee-track">${chunk}<span class="marquee-sep" aria-hidden="true">/</span></div>
      <div class="hero-marquee-track" aria-hidden="true">${chunk}<span class="marquee-sep" aria-hidden="true">/</span></div>
    `;
  },

  initMarqueeLoop() {
    if (this.marqueeTickerAdded || LedgerMotion.reducedMotion || !window.gsap) return;
    this.marqueeTickerAdded = true;

    const marqueeEl = document.getElementById('heroMarqueeBand');
    if (marqueeEl) {
      marqueeEl.addEventListener('mouseenter', () => {
        gsap.to(this, { marqueeSpeedScale: 0.35, duration: 0.35, ease: 'power3.out' });
      });
      marqueeEl.addEventListener('mouseleave', () => {
        gsap.to(this, { marqueeSpeedScale: 1, duration: 0.45, ease: 'power3.out' });
      });
    }

    gsap.ticker.add((_, deltaMs) => {
      const tracks = document.querySelectorAll('#heroMarqueeTracks .hero-marquee-track');
      if (!tracks.length) return;
      const viewDash = document.getElementById('viewDashboard');
      if (viewDash && !viewDash.classList.contains('active')) return;

      const dt = Math.min(deltaMs, 50) / 1000;
      const dir = LedgerMotion.scrollDirection || 1;
      const speedPctPerSec = 4.2 * this.marqueeSpeedScale;
      this.marqueeProgress = (this.marqueeProgress + dir * speedPctPerSec * dt) % 100;
      if (this.marqueeProgress < 0) this.marqueeProgress += 100;

      const offset = -this.marqueeProgress;
      tracks.forEach(t => {
        t.style.transform = `translate3d(${offset}%, 0, 0)`;
      });
    });
  },

  cleanupVial() {
    this.spawnTimers.forEach(t => clearTimeout(t));
    this.spawnTimers = [];
    if (this.runnerId) {
      cancelAnimationFrame(this.runnerId);
      this.runnerId = null;
    }
    if (this.engine && window.Matter) {
      Matter.World.clear(this.engine.world, false);
      Matter.Engine.clear(this.engine);
      this.engine = null;
    }
  },

  setLiquidFill(droppedCount, capacity, immediate = false) {
    const liquidRect = document.getElementById('vialLiquidRect');
    const meniscusLine = document.getElementById('vialMeniscusLine');
    const countEl = document.getElementById('heroVialLiveCount');
    if (countEl) countEl.textContent = String(droppedCount).padStart(2, '0');
    if (!liquidRect) return;

    // Vial interior vertical range inside SVG viewBox 0..380: y=96 (top of fill) to y=336 (bottom) => height=240
    const maxHeight = 236;
    const ratio = Math.min(1, Math.max(0, droppedCount / capacity));
    const fillPx = ratio * maxHeight;
    const translateY = maxHeight - fillPx;

    if (immediate || LedgerMotion.reducedMotion || !window.gsap) {
      liquidRect.style.transform = `translateY(${translateY}px)`;
      if (meniscusLine) meniscusLine.style.transform = `translateY(${translateY}px)`;
    } else {
      gsap.to(liquidRect, { y: translateY, duration: 0.45, ease: 'power3.out' });
      if (meniscusLine) {
        gsap.to(meniscusLine, { y: translateY, duration: 0.45, ease: 'power3.out' });
      }
    }
  },

  setupVial(totalDonors, capacity) {
    this.cleanupVial();

    const canvas = document.getElementById('heroVialCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = 280;
    const H = 380;

    // Handle high-DPI cleanly
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (LedgerMotion.reducedMotion || !window.Matter) {
      this.setLiquidFill(totalDonors, capacity, true);
      this.drawStaticDrops(ctx, totalDonors);
      return;
    }

    // Reset liquid to 0 before physics drops enter
    this.setLiquidFill(0, capacity, true);

    const { Engine, World, Bodies } = Matter;
    const engine = Engine.create({
      gravity: { x: 0, y: 1.35 }
    });
    this.engine = engine;

    // Inner glass vial walls (matches SVG path x: 76..204, y: 96..336)
    const wallOpts = { isStatic: true, friction: 0.25, restitution: 0.1 };
    const walls = [
      Bodies.rectangle(140, 344, 140, 16, wallOpts), // Bottom base
      Bodies.rectangle(68, 216, 16, 252, wallOpts),  // Left wall
      Bodies.rectangle(212, 216, 16, 252, wallOpts), // Right wall
      Bodies.rectangle(94, 78, 12, 54, { ...wallOpts, angle: -0.45 }), // Left shoulder
      Bodies.rectangle(186, 78, 12, 54, { ...wallOpts, angle: 0.45 })  // Right shoulder
    ];
    World.add(engine.world, walls);

    const droplets = [];
    let settledCount = 0;

    for (let i = 0; i < totalDonors; i++) {
      const timer = setTimeout(() => {
        if (!this.engine) return;
        const jitterX = ((i % 5) - 2) * 5.5 + (Math.random() - 0.5) * 4;
        const drop = Bodies.circle(140 + jitterX, 18, 7.5, {
          restitution: 0.12,
          friction: 0.2,
          frictionAir: 0.012,
          density: 0.0025,
          label: 'blood-drop'
        });
        droplets.push(drop);
        World.add(engine.world, drop);

        settledCount++;
        this.setLiquidFill(settledCount, capacity, false);
      }, 140 + i * 95);
      this.spawnTimers.push(timer);
    }

    const renderLoop = () => {
      if (!this.engine) return;
      Engine.update(engine, 1000 / 60);

      ctx.clearRect(0, 0, W, H);
      const crimson = this.getToken('--crimson', '#9E131B');
      const ink = this.getToken('--ink', '#161412');

      // Clip canvas to inner glass vial silhouette
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(116, 36);
      ctx.lineTo(164, 36);
      ctx.lineTo(164, 62);
      ctx.lineTo(202, 96);
      ctx.lineTo(202, 334);
      ctx.lineTo(78, 334);
      ctx.lineTo(78, 96);
      ctx.lineTo(116, 62);
      ctx.closePath();
      ctx.clip();

      for (let i = 0; i < droplets.length; i++) {
        const b = droplets[i];
        const { x, y } = b.position;
        const r = 7.2;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(b.angle * 0.25);

        // Sharp specimen droplet shape
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.25);
        ctx.bezierCurveTo(r * 0.9, -r * 0.2, r, r * 0.65, 0, r);
        ctx.bezierCurveTo(-r, r * 0.65, -r * 0.9, -r * 0.2, 0, -r * 1.25);
        ctx.closePath();
        ctx.fillStyle = crimson;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = ink;
        ctx.stroke();

        ctx.restore();
      }
      ctx.restore();

      this.runnerId = requestAnimationFrame(renderLoop);
    };

    this.runnerId = requestAnimationFrame(renderLoop);
  },

  drawStaticDrops(ctx, totalDonors) {
    ctx.clearRect(0, 0, 280, 380);
    const crimson = this.getToken('--crimson', '#9E131B');
    const ink = this.getToken('--ink', '#161412');
    const cols = 6;
    for (let i = 0; i < Math.min(totalDonors, 30); i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = 94 + col * 18;
      const y = 324 - row * 16;
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = crimson;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = ink;
      ctx.stroke();
    }
  }
};
