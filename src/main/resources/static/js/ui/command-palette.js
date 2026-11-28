/**
 * Command Palette (Cmd+K / Ctrl+K) Component
 * Provides rapid keyboard-driven navigation, entity search, and quick actions.
 */

window.CommandPalette = {
  backdrop: null,
  paletteEl: null,
  inputEl: null,
  resultsEl: null,
  selectedIndex: 0,
  currentItems: [],

  init() {
    this.backdrop = document.getElementById('cmdBackdrop');
    this.paletteEl = document.getElementById('commandPalette');
    this.inputEl = document.getElementById('cmdInput');
    this.resultsEl = document.getElementById('cmdResults');

    // Trigger button in header
    const triggerBtn = document.getElementById('btnCmdTrigger');
    if (triggerBtn) {
      triggerBtn.addEventListener('click', () => this.open());
    }

    if (this.backdrop) {
      this.backdrop.addEventListener('click', () => this.close());
    }

    // Global keyboard listener
    window.addEventListener('keydown', (e) => {
      // Cmd/Ctrl + K opens command palette
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (this.isOpen()) {
          this.close();
        } else {
          this.open();
        }
      }

      // 'M' shortcut toggles Math Lab when not typing in an input
      if (e.key.toLowerCase() === 'm' && !this.isOpen() && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        AppState.toggleLayer();
        Toast.info(`Switched to ${AppState.layer === 'math' ? 'Math Lab (Academic Mode)' : 'HemoMatch (Healthcare Platform)'}`);
      }

      // Escape closes palette
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }

      // Arrow navigation
      if (this.isOpen()) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.navigate(1);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.navigate(-1);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          this.executeSelected();
        }
      }
    });

    if (this.inputEl) {
      this.inputEl.addEventListener('input', () => this.search(this.inputEl.value));
    }
  },

  isOpen() {
    return this.paletteEl && this.paletteEl.classList.contains('active');
  },

  open() {
    this.backdrop.classList.add('active');
    this.paletteEl.classList.add('active');
    this.inputEl.value = '';
    this.selectedIndex = 0;
    this.search('');
    setTimeout(() => this.inputEl.focus(), 50);
  },

  close() {
    if (this.backdrop) this.backdrop.classList.remove('active');
    if (this.paletteEl) this.paletteEl.classList.remove('active');
  },

  navigate(dir) {
    if (this.currentItems.length === 0) return;
    this.selectedIndex = (this.selectedIndex + dir + this.currentItems.length) % this.currentItems.length;
    this.renderItems();
  },

  executeSelected() {
    if (this.currentItems[this.selectedIndex]) {
      const item = this.currentItems[this.selectedIndex];
      this.close();
      item.action();
    }
  },

  search(query) {
    const q = query.trim().toLowerCase();
    const isMath = AppState.layer === 'math';

    const defaultCommands = [
      // Navigation Layer A
      { label: 'Go to Dashboard', category: 'Navigation', icon: Icons.heartPulse(), action: () => Router.navigate('dashboard') },
      { label: 'Find Donors for Patient', category: 'Navigation', icon: Icons.search(), action: () => Router.navigate('find-donors') },
      { label: 'Smart Allocation (Matching)', category: 'Navigation', icon: Icons.sparkles(), action: () => Router.navigate('smart-allocation') },
      { label: 'Network Map', category: 'Navigation', icon: Icons.network(), action: () => Router.navigate('network-map') },
      { label: 'Manage Donors', category: 'Navigation', icon: Icons.users(), action: () => Router.navigate('donors') },
      { label: 'Manage Patients', category: 'Navigation', icon: Icons.heartPulse(), action: () => Router.navigate('patients') },

      // Math Lab Routes
      { label: 'Math Lab: Set Theory Lab', category: 'Academic', icon: Icons.flask(), action: () => { AppState.setLayer('math'); Router.navigate('math-set-lab'); } },
      { label: 'Math Lab: Graph Theory Lab (BFS/DFS)', category: 'Academic', icon: Icons.network(), action: () => { AppState.setLayer('math'); Router.navigate('math-graph-lab'); } },
      { label: 'Math Lab: Kuhn Matching Lab (Augmenting Paths)', category: 'Academic', icon: Icons.sparkles(), action: () => { AppState.setLayer('math'); Router.navigate('math-matching-lab'); } },
      { label: 'Math Lab: Optimization (Hopcroft-Karp, Hungarian, Hall)', category: 'Academic', icon: Icons.sparkles(), action: () => { AppState.setLayer('math'); Router.navigate('math-optimization'); } },
      { label: 'Math Lab: 8x8 Compatibility Matrix', category: 'Academic', icon: Icons.drop(), action: () => { AppState.setLayer('math'); Router.navigate('math-matrix'); } },
      { label: 'Math Lab: 30 Viva Questions & Guide', category: 'Academic', icon: Icons.info(), action: () => { AppState.setLayer('math'); Router.navigate('math-viva'); } },

      // Quick Actions
      { label: '+ Register New Donor', category: 'Action', icon: Icons.userPlus(), action: () => Drawer.open('add-donor') },
      { label: '+ Register New Patient', category: 'Action', icon: Icons.heartPulse(), action: () => Drawer.open('add-patient') },
      { label: 'Toggle Light / Dark Theme', category: 'Settings', icon: Icons.sun(), action: () => AppState.toggleTheme() },
      { label: isMath ? 'Switch to User App (HemoMatch)' : 'Switch to Math Lab (Academic Mode) [M]', category: 'Settings', icon: Icons.flask(), action: () => AppState.toggleLayer() }
    ];

    let items = defaultCommands.filter(c => c.label.toLowerCase().includes(q) || c.category.toLowerCase().includes(q));

    // Also match donors and recipients from cache if query provided
    if (q.length >= 2 && AppState.recipients) {
      AppState.recipients.forEach(r => {
        if (r.recipientId.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)) {
          items.unshift({
            label: `Find donors for ${r.recipientId}: ${r.name} (${r.requiredBloodGroup})`,
            category: 'Patients',
            icon: Icons.search(),
            action: () => {
              Router.navigate('find-donors');
              setTimeout(() => {
                const select = document.getElementById('selectRecipientForMatch');
                if (select) {
                  select.value = r.recipientId;
                  if (window.FindDonorsPage) window.FindDonorsPage.evaluate();
                }
              }, 150);
            }
          });
        }
      });
    }

    this.currentItems = items;
    this.selectedIndex = 0;
    this.renderItems();
  },

  renderItems() {
    if (this.currentItems.length === 0) {
      this.resultsEl.innerHTML = `<div style="padding: var(--space-4); text-align: center; color: var(--text-muted); font-size: 0.9rem;">No matching commands or records found.</div>`;
      return;
    }

    this.resultsEl.innerHTML = this.currentItems.map((item, idx) => `
      <div class="cmd-item ${idx === this.selectedIndex ? 'selected' : ''}" onclick="CommandPalette.selectIndex(${idx})">
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="color: var(--color-primary-600); display: flex;">${item.icon}</span>
          <span>${escapeHtml(item.label)}</span>
        </div>
        <span class="kbd-shortcut">${escapeHtml(item.category)}</span>
      </div>
    `).join('');

    // Ensure selected item is scrolled into view
    const selectedEl = this.resultsEl.querySelector('.cmd-item.selected');
    if (selectedEl) {
      selectedEl.scrollIntoView({ block: 'nearest' });
    }
  },

  selectIndex(idx) {
    this.selectedIndex = idx;
    this.executeSelected();
  }
};
