/**
 * Router & View Transition Manager for HemoMatch
 * Supports deep-linking, animated crossfades, and automatic Layer A / Layer B switching.
 */

window.Router = {
  routes: {
    // Layer A (User-Facing)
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

    // Listen to layer toggle from state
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
    return raw || 'dashboard';
  },

  handleHashChange() {
    const routeName = this.getRouteFromHash();
    const route = this.routes[routeName] || this.routes['dashboard'];
    const activeRouteKey = this.routes[routeName] ? routeName : 'dashboard';

    AppState.activeRoute = activeRouteKey;

    // Automatically align layer state
    if (route.layer !== AppState.layer) {
      AppState.setLayer(route.layer);
    }

    // Update active nav links
    this.updateActiveNavLinks(activeRouteKey);

    // Switch panels with crossfade
    this.switchView(route.viewId);

    // Execute route lifecycle
    if (typeof route.init === 'function') {
      route.init();
    }
  },

  navigate(routeName) {
    window.location.hash = `#${routeName}`;
  },

  switchView(targetViewId) {
    document.querySelectorAll('.view-route').forEach(panel => {
      panel.classList.remove('active');
    });

    const targetEl = document.getElementById(targetViewId);
    if (targetEl) {
      targetEl.classList.add('active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  updateActiveNavLinks(activeRouteKey) {
    document.querySelectorAll('.nav-item a').forEach(link => {
      const href = link.getAttribute('href') || '';
      link.classList.toggle('active', href === `#${activeRouteKey}`);
    });
  }
};
