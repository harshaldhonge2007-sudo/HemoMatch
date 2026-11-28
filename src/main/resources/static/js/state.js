/**
 * Central State Management for HemoMatch
 * Persists theme and layer settings, and caches domain records.
 */

window.AppState = {
  theme: localStorage.getItem('hemomatch_theme') || 'light',
  
  layer: localStorage.getItem('hemomatch_layer') || 'user', // 'user' (Layer A) or 'math' (Layer B)
  activeRoute: 'dashboard',
  
  donors: [],
  recipients: [],
  stats: null,

  listeners: [],

  init() {
    this.applyTheme(this.theme);
    this.applyLayer(this.layer);
  },

  setTheme(newTheme) {
    this.theme = newTheme;
    localStorage.setItem('hemomatch_theme', newTheme);
    this.applyTheme(newTheme);
    this.notify('theme', newTheme);
  },

  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  },

  toggleTheme() {
    this.setTheme(this.theme === 'dark' ? 'light' : 'dark');
  },

  setLayer(newLayer) {
    if (this.layer === newLayer) return;
    this.layer = newLayer;
    localStorage.setItem('hemomatch_layer', newLayer);
    this.applyLayer(newLayer);
    this.notify('layer', newLayer);
  },

  applyLayer(layer) {
    if (layer === 'math') {
      document.body.classList.add('math-lab-active');
    } else {
      document.body.classList.remove('math-lab-active');
    }
  },

  toggleLayer() {
    this.setLayer(this.layer === 'user' ? 'math' : 'user');
  },

  subscribe(callback) {
    this.listeners.push(callback);
  },

  notify(event, payload) {
    this.listeners.forEach(cb => {
      try {
        cb(event, payload);
      } catch (err) {
        console.error('State subscriber error:', err);
      }
    });
  }
};
