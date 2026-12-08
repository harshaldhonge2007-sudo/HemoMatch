/**
 * Central State Management for HemoMatch
 * Caches domain records and notifies subscribers.
 */

window.AppState = {
  theme: 'dark',
  activeRoute: 'home',

  donors: [],
  recipients: [],
  stats: null,

  listeners: [],

  init() {
    document.documentElement.setAttribute('data-theme', 'dark');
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
