/**
 * HemoMatch — Landing Page Controller & Scroll Choreography
 * Drives tagline cross-fades, GSAP ScrollTrigger reveals, FAQ horizontal parallax,
 * smooth accordion state, live stats hydration, and full-screen menu overlay.
 */

window.LandingPage = {
  triggers: [],
  faqBound: false,
  menuBound: false,
  loaded: false,

  TAGLINES: [
    ['Efficient blood delivery', 'when it matters most'],
    ['Making every donation count', 'toward a healthier future'],
    ['Provable matching', 'with zero double-booking']
  ],

  init() {
    this.bindMenuOverlay();
    this.bindFaqAccordion();
    this.loadLiveStats();
    this.initScrollChoreography();
  },

  async loadLiveStats() {
    try {
      const stats = await API.getStats();
      AppState.stats = stats;
      this.renderLiveStats(stats);
    } catch (err) {
      // Keep fallback placeholders silently on offline preview
    }
  },

  renderLiveStats(stats) {
    if (!stats) return;
    const setNum = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(Number(val) || 0).padStart(2, '0');
    };
    setNum('landingStatDonors', stats.totalDonors);
    setNum('landingStatAvailable', stats.availableDonors);
    setNum('landingStatPatients', stats.totalRecipients);
    setNum('landingStatEdges', stats.eligibleEdgesCount);
  },

  bindMenuOverlay() {
    if (this.menuBound) return;
    this.menuBound = true;

    const btn = document.getElementById('btnMenuToggle');
    const overlay = document.getElementById('menuOverlay');
    if (!btn || !overlay) return;

    const closeMenu = () => {
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
      btn.setAttribute('aria-expanded', 'false');
      if (window.MotionRuntime) MotionRuntime.resumeScroll();
    };

    const openMenu = () => {
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
      btn.setAttribute('aria-expanded', 'true');
      if (window.MotionRuntime) MotionRuntime.pauseScroll();

      if (window.gsap && !(window.MotionRuntime && MotionRuntime.reducedMotion)) {
        const items = overlay.querySelectorAll('.menu-primary-link, .menu-secondary-link');
        gsap.fromTo(items,
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.42, stagger: 0.03, ease: 'power3.out', clearProps: 'transform' }
        );
      }
    };

    btn.addEventListener('click', () => {
      const isOpen = overlay.classList.contains('active');
      if (isOpen) closeMenu();
      else openMenu();
    });

    overlay.querySelectorAll('[data-menu-route]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const route = link.getAttribute('data-menu-route');
        closeMenu();
        if (route) Router.navigate(route);
      });
    });

    overlay.querySelectorAll('[data-menu-action]').forEach(actionBtn => {
      actionBtn.addEventListener('click', () => {
        const act = actionBtn.getAttribute('data-menu-action');
        closeMenu();
        if (act === 'add-donor') Drawer.open('add-donor');
        else if (act === 'add-patient') Drawer.open('add-patient');
        else if (act === 'cmd') CommandPalette.open();
        else if (act === 'demo') DemoGuide.open();
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('active')) {
        closeMenu();
      }
    });

    this.closeMenu = closeMenu;
  },

  bindFaqAccordion() {
    if (this.faqBound) return;
    this.faqBound = true;

    const items = document.querySelectorAll('.faq-item');
    items.forEach(item => {
      const trigger = item.querySelector('.faq-trigger');
      if (!trigger) return;

      trigger.addEventListener('click', () => {
        const wasOpen = item.classList.contains('is-open');
        items.forEach(other => {
          other.classList.remove('is-open');
          const t = other.querySelector('.faq-trigger');
          if (t) t.setAttribute('aria-expanded', 'false');
        });

        if (!wasOpen) {
          item.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
        }

        setTimeout(() => {
          if (window.MotionRuntime) MotionRuntime.refreshScrollTrigger();
        }, 360);
      });
    });
  },

  setTaglineIndex(idx) {
    const box = document.getElementById('floatingTagline');
    const l1 = document.getElementById('floatingTaglineLine1');
    const l2 = document.getElementById('floatingTaglineLine2');
    if (!box || !l1 || !l2) return;

    if (idx === -1) {
      box.classList.add('is-hidden');
      return;
    }

    box.classList.remove('is-hidden');
    const pair = this.TAGLINES[idx] || this.TAGLINES[0];
    if (l1.textContent === pair[0] && l2.textContent === pair[1]) return;

    if (window.gsap && !(window.MotionRuntime && MotionRuntime.reducedMotion)) {
      gsap.to([l1, l2], {
        opacity: 0,
        y: -4,
        duration: 0.16,
        onComplete: () => {
          l1.textContent = pair[0];
          l2.textContent = pair[1];
          gsap.fromTo([l1, l2], { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.24 });
        }
      });
    } else {
      l1.textContent = pair[0];
      l2.textContent = pair[1];
    }
  },

  clearScrollTriggers() {
    this.triggers.forEach(st => {
      try { st.kill(); } catch (_) {}
    });
    this.triggers = [];
  },

  initScrollChoreography() {
    this.clearScrollTriggers();
    const landingEl = document.getElementById('viewLanding');
    if (!landingEl || !landingEl.classList.contains('active')) {
      this.setTaglineIndex(-1);
      return;
    }

    const reduced = window.MotionRuntime && MotionRuntime.reducedMotion;
    this.setTaglineIndex(0);

    if (reduced || !window.gsap || !window.ScrollTrigger) return;

    // 1. Hero entrance (subtle crisp rise)
    const heroWordmark = landingEl.querySelector('.hero-wordmark');
    const heroActions = landingEl.querySelector('.hero-above-fold-actions');
    if (heroWordmark && !this.loaded) {
      this.loaded = true;
      gsap.fromTo(heroWordmark,
        { y: 28, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.85, ease: 'power3.out', clearProps: 'transform' }
      );
      if (heroActions) {
        gsap.fromTo(heroActions,
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7, delay: 0.18, ease: 'power3.out', clearProps: 'transform' }
        );
      }
    }

    // Hero parallax drift on scroll
    if (heroWordmark) {
      const stHero = ScrollTrigger.create({
        trigger: '#landingHero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        animation: gsap.to(heroWordmark, { yPercent: -16, ease: 'none' }),
        onEnter: () => this.setTaglineIndex(0),
        onEnterBack: () => this.setTaglineIndex(0)
      });
      this.triggers.push(stHero);
    }

    // 2. Second Screen: BLOOD / DONATION mask + parallax + tagline swap
    const lightWord = landingEl.querySelector('.mission-word-light');
    const boldWord = landingEl.querySelector('.mission-word-bold');
    const missionBtn = landingEl.querySelector('.mission-bottom-row');

    if (lightWord && boldWord) {
      const tlMission = gsap.timeline({
        scrollTrigger: {
          trigger: '#landingMission',
          start: 'top 72%',
          end: 'center center',
          toggleActions: 'play none none reverse',
          onEnter: () => this.setTaglineIndex(1),
          onEnterBack: () => this.setTaglineIndex(1),
          onLeaveBack: () => this.setTaglineIndex(0)
        }
      });
      tlMission
        .fromTo(lightWord, { y: 46, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out' })
        .fromTo(boldWord, { y: 56, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75, ease: 'power3.out' }, '-=0.52');
      if (missionBtn) {
        tlMission.fromTo(missionBtn, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 }, '-=0.4');
      }
      this.triggers.push(tlMission.scrollTrigger);

      // Subtle differential parallax between light and bold words
      const stMissionParallax = ScrollTrigger.create({
        trigger: '#landingMission',
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        animation: gsap.timeline()
          .to(lightWord, { xPercent: -2.5, ease: 'none' }, 0)
          .to(boldWord, { xPercent: 2.5, ease: 'none' }, 0)
      });
      this.triggers.push(stMissionParallax);
    }

    // 3. Live Network Telemetry reveal + tagline swap
    const netCards = landingEl.querySelectorAll('.network-stat-card, .network-action-tile');
    if (netCards.length) {
      const stNet = ScrollTrigger.create({
        trigger: '#landingNetwork',
        start: 'top 70%',
        onEnter: () => {
          this.setTaglineIndex(2);
          gsap.fromTo(netCards,
            { y: 24, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.55, stagger: 0.06, ease: 'power3.out', clearProps: 'transform' }
          );
        },
        onEnterBack: () => this.setTaglineIndex(2),
        onLeaveBack: () => this.setTaglineIndex(1)
      });
      this.triggers.push(stNet);
    }

    // 4. FAQ Giant Cropped "FAQ" Horizontal Slide Against Scroll + Tagline Hide
    const faqBackdrop = landingEl.querySelector('.faq-backdrop-word');
    if (faqBackdrop) {
      const stFaqSlide = ScrollTrigger.create({
        trigger: '#landingFaq',
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        animation: gsap.fromTo(faqBackdrop,
          { xPercent: -44, yPercent: -50 },
          { xPercent: -56, yPercent: -50, ease: 'none' }
        ),
        onEnter: () => this.setTaglineIndex(-1),
        onEnterBack: () => this.setTaglineIndex(-1),
        onLeaveBack: () => this.setTaglineIndex(2)
      });
      this.triggers.push(stFaqSlide);
    }

    // 5. Closing CTA mask reveal
    const closingTitle = landingEl.querySelector('.closing-cta-heading');
    if (closingTitle) {
      const stClose = ScrollTrigger.create({
        trigger: '#landingClosingCta',
        start: 'top 80%',
        onEnter: () => {
          this.setTaglineIndex(-1);
          gsap.fromTo(closingTitle,
            { y: 32, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform' }
          );
        }
      });
      this.triggers.push(stClose);
    }

    MotionRuntime.refreshScrollTrigger();
  }
};
