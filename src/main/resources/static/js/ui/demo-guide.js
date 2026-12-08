/**
 * Interactive Demo Guide Component
 * Walks examiners, mentors, and faculty step-by-step through Scenarios A through F.
 */

window.DemoGuide = {
  currentScenario: 0,
  modalEl: null,

  scenarios: [
    {
      id: 'A',
      title: 'Scenario 1: Universal Recipient (AB+)',
      description: 'Patient R101 (AB+ in Pune) can receive blood from any compatible group (O+, A+, B+, AB+). Shows multiple eligible donor options.',
      route: 'find-donors',
      run: () => {
        const select = document.getElementById('selectRecipientForMatch');
        if (select) {
          select.value = 'R101';
          if (window.FindDonorsPage) window.FindDonorsPage.evaluate();
        }
      }
    },
    {
      id: 'B',
      title: 'Scenario 2: Empty Local Pool & Edge Relaxation',
      description: 'Patient R102 (B- in Nashik) has 0 eligible donors in Nashik under Same-City mode. Demonstrates empty state and 1-click "Broaden search" to find nearby donors.',
      route: 'find-donors',
      run: () => {
        const select = document.getElementById('selectRecipientForMatch');
        const mode = document.getElementById('selectLocationMode');
        if (select && mode) {
          select.value = 'R102';
          mode.value = 'STRICT';
          if (window.FindDonorsPage) window.FindDonorsPage.evaluate();
        }
      }
    },
    {
      id: 'C',
      title: 'Scenario 3: Compatible but Unavailable Donor',
      description: 'Donor D107 is A- and in Pune (matches Patient R103), but is flagged UNAVAILABLE. Demonstrates independent availability filtering.',
      route: 'find-donors',
      run: () => {
        const select = document.getElementById('selectRecipientForMatch');
        if (select) {
          select.value = 'R103';
          if (window.FindDonorsPage) window.FindDonorsPage.evaluate();
        }
      }
    },
    {
      id: 'D',
      title: 'Scenario 4: Cross-Blood Group Compatibility',
      description: 'Patient R104 (A+ in Pune) is safely matched with O- or O+ donors, proving biological red blood cell compatibility rules.',
      route: 'find-donors',
      run: () => {
        const select = document.getElementById('selectRecipientForMatch');
        if (select) {
          select.value = 'R104';
          if (window.FindDonorsPage) window.FindDonorsPage.evaluate();
        }
      }
    },
    {
      id: 'E',
      title: 'Scenario 5: Competing Patients & Augmenting Paths',
      description: 'Two patients (R105 and R106) compete for B+ donors in Mumbai. Kuhn algorithm finds an augmenting path to reassign matches and maximize total patients helped.',
      route: 'smart-allocation',
      run: () => {
        if (window.SmartAllocationPage) window.SmartAllocationPage.runAllocation();
      }
    }
  ],

  init() {
    const fabBtn = document.getElementById('btnDemoGuideFab');
    if (fabBtn) {
      fabBtn.addEventListener('click', () => this.open(0));
    }

    this.modalEl = document.getElementById('modalDemoGuide');
    const closeBtn = document.getElementById('btnCloseDemoGuide');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.close());
    }
  },

  open(index = 0) {
    this.currentScenario = index;
    const s = this.scenarios[this.currentScenario];
    if (!s || !this.modalEl) return;

    document.getElementById('demoGuideTitle').textContent = s.title;
    document.getElementById('demoGuideDesc').textContent = s.description;
    document.getElementById('demoGuideStep').textContent = `Scenario ${this.currentScenario + 1} of ${this.scenarios.length}`;

    this.modalEl.style.display = 'flex';
    Router.navigate(s.route);

    setTimeout(() => {
      s.run();
    }, 200);
  },

  close() {
    if (this.modalEl) {
      this.modalEl.style.display = 'none';
    }
  },

  next() {
    const nextIdx = (this.currentScenario + 1) % this.scenarios.length;
    this.open(nextIdx);
  },

  prev() {
    const prevIdx = (this.currentScenario - 1 + this.scenarios.length) % this.scenarios.length;
    this.open(prevIdx);
  }
};
