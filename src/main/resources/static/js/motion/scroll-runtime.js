/**
 * HemoMatch — Unified Smooth Scroll & Motion Runtime
 * Integrates Lenis inertial scrolling with GSAP + ScrollTrigger on a single RAF loop.
 * Respects prefers-reduced-motion and pauses when tab is hidden or overlays are open.
 */

window.MotionRuntime = {
  lenis: null,
  reducedMotion: false,
  scrollDirection: 1,
  scrollProgress: 0,
  scrollListeners: [],
  motionListeners: [],
  pointer: { x: 0, y: 0, active: false },
  initialized: false,

  init() {
    if (this.initialized) return;
    this.initialized = true;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = mq.matches;
    document.documentElement.classList.toggle('reduced-motion', this.reducedMotion);

    mq.addEventListener('change', (e) => {
      this.reducedMotion = e.matches;
      document.documentElement.classList.toggle('reduced-motion', this.reducedMotion);
      if (this.reducedMotion) {
        this.destroyLenis();
      } else {
        this.initLenis();
      }
      this.motionListeners.forEach(fn => {
        try { fn(this.reducedMotion); } catch (_) {}
      });
    });

    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      gsap.defaults({ ease: 'power3.out' });
    }

    if (!this.reducedMotion) {
      this.initLenis();
    } else {
      this.bindFallbackScroll();
    }

    this.bindPointerTracking();
  },

  initLenis() {
    if (this.lenis || !window.Lenis || this.reducedMotion) return;

    this.lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.25
    });

    this.lenis.on('scroll', (e) => {
      if (window.ScrollTrigger) ScrollTrigger.update();
      if (e && typeof e.direction === 'number' && e.direction !== 0) {
        this.scrollDirection = e.direction;
      }
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      this.scrollProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      this.scrollListeners.forEach(fn => {
        try { fn(e, this.scrollProgress); } catch (_) {}
      });
    });

    if (window.gsap) {
      this._tickerFn = (time) => {
        if (this.lenis) this.lenis.raf(time * 1000);
      };
      gsap.ticker.add(this._tickerFn);
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        if (!this.lenis) return;
        this.lenis.raf(time);
        this._rafId = requestAnimationFrame(raf);
      };
      this._rafId = requestAnimationFrame(raf);
    }
  },

  destroyLenis() {
    if (this._tickerFn && window.gsap) {
      gsap.ticker.remove(this._tickerFn);
      this._tickerFn = null;
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this.lenis) {
      this.lenis.destroy();
      this.lenis = null;
    }
  },

  bindFallbackScroll() {
    let lastY = window.scrollY;
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      if (y !== lastY) {
        this.scrollDirection = y > lastY ? 1 : -1;
        lastY = y;
      }
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      this.scrollProgress = Math.max(0, Math.min(1, y / maxScroll));
      this.scrollListeners.forEach(fn => {
        try { fn({ scroll: y }, this.scrollProgress); } catch (_) {}
      });
    }, { passive: true });
  },

  bindPointerTracking() {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    window.addEventListener('pointermove', (e) => {
      this.pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      this.pointer.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.pointer.active = true;
    }, { passive: true });
  },

  pauseScroll() {
    if (this.lenis) this.lenis.stop();
  },

  resumeScroll() {
    if (this.lenis && !this.reducedMotion) this.lenis.start();
  },

  onScroll(fn) {
    this.scrollListeners.push(fn);
  },

  onReducedMotionChange(fn) {
    this.motionListeners.push(fn);
  },

  scrollTo(target, options = {}) {
    if (this.lenis && !this.reducedMotion) {
      this.lenis.scrollTo(target, options);
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: 'auto' });
    } else if (target instanceof Element) {
      target.scrollIntoView({ behavior: 'auto' });
    }
  },

  scrollToTop(immediate = true) {
    if (this.lenis && !this.reducedMotion) {
      this.lenis.scrollTo(0, { immediate });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  },

  refreshScrollTrigger() {
    if (window.ScrollTrigger) {
      ScrollTrigger.refresh();
    }
  }
};

// Backwards-compatible alias
window.LedgerMotion = window.MotionRuntime;
