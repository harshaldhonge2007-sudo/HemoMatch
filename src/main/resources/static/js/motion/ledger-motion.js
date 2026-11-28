/**
 * HemoMatch — Core Motion Runtime (GSAP + ScrollTrigger + Lenis)
 * Respects prefers-reduced-motion and ensures 60fps transform/opacity animations.
 */

window.LedgerMotion = {
  lenis: null,
  reducedMotion: false,
  scrollDirection: 1, // 1 = down, -1 = up
  scrollListeners: [],

  init() {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = mq.matches;

    mq.addEventListener('change', (e) => {
      this.reducedMotion = e.matches;
      document.documentElement.classList.toggle('reduced-motion', this.reducedMotion);
    });

    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      gsap.defaults({ ease: 'power3.out' });
    }

    if (!this.reducedMotion && window.Lenis) {
      this.lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 0.95
      });

      this.lenis.on('scroll', (e) => {
        if (window.ScrollTrigger) ScrollTrigger.update();
        if (e && typeof e.direction === 'number' && e.direction !== 0) {
          this.scrollDirection = e.direction;
        }
        this.scrollListeners.forEach(fn => {
          try { fn(e); } catch (_) {}
        });
      });

      if (window.gsap) {
        gsap.ticker.add((time) => {
          this.lenis.raf(time * 1000);
        });
        gsap.ticker.lagSmoothing(0);
      } else {
        const raf = (time) => {
          this.lenis.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }
    } else {
      let lastY = window.scrollY;
      window.addEventListener('scroll', () => {
        const y = window.scrollY;
        if (y !== lastY) {
          this.scrollDirection = y > lastY ? 1 : -1;
          lastY = y;
        }
      }, { passive: true });
    }
  },

  onScroll(fn) {
    this.scrollListeners.push(fn);
  },

  scrollToTop() {
    if (this.lenis && !this.reducedMotion) {
      this.lenis.scrollTo(0, { immediate: true });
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
