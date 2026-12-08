/**
 * Router & View Transition Manager for HemoMatch
 * Supports #home landing showcase + functional operations & Math Lab routes,
 * switching the Three.js blood cell between scroll-storytelling mode and calm mode.
 */

window.Router = {
  routes: {
    // Showcase Landing Route
    'home': { viewId: 'viewLanding', layer: 'user', isLanding: true, init: () => window.LandingPage && window.LandingPage.init() },

    // Layer A (User-Facing Operations)
    'dashboard': { viewId: 'viewDashboard', layer: 'user', init: () => window.DashboardPage && window.DashboardPage.load() },
    'find-donors': { viewId: 'viewFindDonors', layer: 'user', init: () => window.FindDonorsPage && window.FindDonorsPage.load() },
    'donors': { viewId: 'viewDonors', layer: 'user', init: () => window.DonorsPage && window.DonorsPage.load() },
    'patients': { viewId: 'viewPatients', layer: 'user', init: () => window.PatientsPage && window.PatientsPage.load() },
    'smart-allocation': { viewId: 'viewSmartAllocation', layer: 'user', init: () => window.SmartAllocationPage && window.SmartAllocationPage.load() },
    'network-map': { viewId: 'viewNetworkMap', layer: 'user', init: () => window.NetworkMapPage && window.NetworkMapPage.load() },
    'about': { viewId: 'viewAbout', layer: 'user', init: () => {} },

    // Layer B (Math Lab)
    'math-set-lab': { viewId: 'viewMathSetLab', layer: 'math', init: () => window.SetLabPage && window.SetLabPage.load() },
    'math-graph-lab': { viewId: 'viewMathGraphLab', layer: 'math', init: () => window.GraphLabPage && window.GraphLabPage.load() },
    'math-matching-lab': { viewId: 'viewMathMatchingLab', layer: 'math', init: () => window.MatchingLabPage && window.MatchingLabPage.load('kuhn') },
    'math-optimization': { viewId: 'viewMathMatchingLab', layer: 'math', init: () => window.MatchingLabPage && window.MatchingLabPage.load('optimization') },
    'math-matrix': { viewId: 'viewMathMatrix', layer: 'math', init: () => window.MatrixVivaPage && window.MatrixVivaPage.loadMatrix() },
    'math-viva': { viewId: 'viewMathViva', layer: 'math', init: () => window.MatrixVivaPage && window.MatrixVivaPage.loadViva() }
  },

  init() {
    window.addEventListener('hashchange', () => this.handleHashChange());
    this.handleHashChange();

    AppState.subscribe((event, payload) => {
      if (event === 'layer') {
        const curRoute = this.getRouteFromHash();
        const routeObj = this.routes[curRoute];
        if (payload === 'math' && (!routeObj || routeObj.layer === 'user')) {
          this.navigate('math-set-lab');
        } else if (payload === 'user' && (!routeObj || routeObj.layer === 'math')) {
          this.navigate('dashboard');
        }
      }
    });
  },

  getRouteFromHash() {
    const raw = window.location.hash.replace('#', '').trim();
    return raw || 'home';
  },

  handleHashChange() {
    const routeName = this.getRouteFromHash();
    const route = this.routes[routeName] || this.routes['home'];
    const activeRouteKey = this.routes[routeName] ? routeName : 'home';

    AppState.activeRoute = activeRouteKey;

    if (route.layer !== AppState.layer) {
      AppState.setLayer(route.layer);
    }

    const isLanding = Boolean(route.isLanding);
    this.syncShellChrome(isLanding, activeRouteKey);
    this.switchView(route.viewId);

    if (window.BloodCellScene) {
      BloodCellScene.setLandingMode(isLanding);
    }

    if (typeof route.init === 'function') {
      route.init();
    }

    if (!isLanding && window.LandingPage) {
      LandingPage.setTaglineIndex(-1);
      LandingPage.clearScrollTriggers();
    }

    setTimeout(() => {
      if (window.MotionRuntime) MotionRuntime.refreshScrollTrigger();
    }, 60);
  },

  syncShellChrome(isLanding, activeRouteKey) {
    const navEl = document.getElementById('siteNav');
    const mainEl = document.getElementById('appMain');

    document.body.classList.toggle('is-functional-route', !isLanding);
    if (navEl) navEl.classList.toggle('is-functional', !isLanding);
    if (mainEl) mainEl.classList.toggle('is-functional-view', !isLanding);

    this.updateActiveNavLinks(activeRouteKey);
  },

  navigate(routeName) {
    if (window.location.hash === `#${routeName}`) {
      this.handleHashChange();
    } else {
      window.location.hash = `#${routeName}`;
    }
  },

  switchView(targetViewId) {
    document.querySelectorAll('.view-route').forEach(panel => {
      panel.classList.remove('active');
    });

    const targetEl = document.getElementById(targetViewId);
    if (targetEl) {
      targetEl.classList.add('active');
      if (window.MotionRuntime) {
        MotionRuntime.scrollToTop(true);
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  },

  updateActiveNavLinks(activeRouteKey) {
    document.querySelectorAll('[data-menu-route], .nav-pill-btn[data-route]').forEach(link => {
      const target = link.getAttribute('data-menu-route') || link.getAttribute('data-route') || '';
      link.classList.toggle('is-current', target === activeRouteKey);
      link.classList.toggle('active', target === activeRouteKey);
    });
  }
};
