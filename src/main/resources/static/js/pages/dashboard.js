/**
 * Layer A: Dashboard Page Controller ("The Blood Bank Ledger")
 * Displays ruled network numerals, 8-column ABO/Rh specimen rack, and sorted triage board.
 */

window.DashboardPage = {
  loaded: false,
  hasAnimatedStats: false,
  selectedRackGroup: null,

  BLOOD_GROUPS: ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'],

  // Biological Red Blood Cell (RBC) Donor -> Compatible Recipients map
  DONATES_TO: {
    'O-':  ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    'O+':  ['O+', 'A+', 'B+', 'AB+'],
    'A-':  ['A-', 'A+', 'AB-', 'AB+'],
    'A+':  ['A+', 'AB+'],
    'B-':  ['B-', 'B+', 'AB-', 'AB+'],
    'B+':  ['B+', 'AB+'],
    'AB-': ['AB-', 'AB+'],
    'AB+': ['AB+']
  },

  async load() {
    try {
      const [stats, donors, recipients] = await Promise.all([
        API.getStats(),
        API.getDonors(),
        API.getRecipients()
      ]);

      AppState.stats = stats;
      AppState.donors = donors;
      AppState.recipients = recipients;

      this.renderStats(stats);
      this.renderBloodDistribution(donors);
      this.renderCriticalPatients(recipients);
      if (window.HeroPhysics) {
        HeroPhysics.init(stats, donors, recipients);
      }
      this.loaded = true;
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      Toast.error('Could not load live dashboard data.');
    }
  },

  renderStats(stats) {
    const animateOnce = !this.hasAnimatedStats;
    this.setStatValue('dashStatTotalDonors', stats.totalDonors, animateOnce);
    this.setStatValue('dashStatAvailableDonors', stats.availableDonors, animateOnce);
    this.setStatValue('dashStatTotalPatients', stats.totalRecipients, animateOnce);
    this.setStatValue('dashStatEligibleMatches', stats.eligibleEdgesCount, animateOnce);
    this.hasAnimatedStats = true;
  },

  formatStatDisplay(num) {
    const n = Number(num) || 0;
    return n < 10 && n >= 0 ? `0${n}` : `${n}`;
  },

  setStatValue(elId, targetValue, shouldAnimate) {
    const el = document.getElementById(elId);
    if (!el) return;

    if (!shouldAnimate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = this.formatStatDisplay(targetValue);
      return;
    }

    const duration = 550;
    const startTime = performance.now();
    const self = this;

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(targetValue * ease);
      el.textContent = self.formatStatDisplay(current);

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        el.textContent = self.formatStatDisplay(targetValue);
      }
    }

    requestAnimationFrame(update);
  },

  renderBloodDistribution(donors) {
    const rackEl = document.getElementById('dashSpecimenRack');
    const readoutEl = document.getElementById('dashRackCompatibility');
    if (!rackEl || !readoutEl) return;

    const counts = {};
    this.BLOOD_GROUPS.forEach(g => { counts[g] = 0; });
    donors.forEach(d => {
      if (counts[d.bloodGroup] !== undefined) counts[d.bloodGroup]++;
    });

    const minCount = Math.min(...this.BLOOD_GROUPS.map(g => counts[g]));
    const rarestGroups = new Set(this.BLOOD_GROUPS.filter(g => counts[g] === minCount));

    // Preserve active selection or default to first rarest group for initial readout clarity
    if (!this.selectedRackGroup || !this.BLOOD_GROUPS.includes(this.selectedRackGroup)) {
      this.selectedRackGroup = this.BLOOD_GROUPS.find(g => rarestGroups.has(g)) || 'O-';
    }

    let rackHtml = '';
    let cellOrder = 0;

    this.BLOOD_GROUPS.forEach(group => {
      const count = counts[group];
      const isRarest = rarestGroups.has(group);
      const isActive = this.selectedRackGroup === group;

      let cellsHtml = '';
      if (count === 0) {
        cellsHtml = `<span class="rack-cell rack-cell--empty-slot" aria-hidden="true"></span>`;
      } else {
        for (let i = 0; i < count; i++) {
          const delayMs = Math.min(cellOrder * 25, 450);
          cellsHtml += `<span class="rack-cell filled" style="animation-delay: ${delayMs}ms" aria-hidden="true"></span>`;
          cellOrder++;
        }
      }

      rackHtml += `
        <button type="button"
                class="rack-column ${isRarest ? 'rack-column--rarest' : ''} ${isActive ? 'is-active' : ''}"
                data-blood-group="${group}"
                aria-label="${group}: ${count} registered donor${count === 1 ? '' : 's'}${isRarest ? ' (lowest stock)' : ''}. Hover or focus to inspect compatible recipient groups.">
          <div class="rack-vials">${cellsHtml}</div>
          <div class="rack-group-label">${group}</div>
          <div class="rack-group-count tabular-nums">${count}${isRarest ? '*' : ''}</div>
        </button>
      `;
    });

    rackEl.innerHTML = rackHtml;

    const bindColumn = (col) => {
      const group = col.getAttribute('data-blood-group');
      const activate = () => {
        this.selectedRackGroup = group;
        rackEl.querySelectorAll('.rack-column').forEach(c => {
          c.classList.toggle('is-active', c.getAttribute('data-blood-group') === group);
        });
        this.renderRackCompatibility(group, counts[group], rarestGroups.has(group));
      };
      col.addEventListener('mouseenter', activate);
      col.addEventListener('focus', activate);
      col.addEventListener('click', activate);
    };

    rackEl.querySelectorAll('.rack-column').forEach(bindColumn);

    const activeCount = counts[this.selectedRackGroup] || 0;
    this.renderRackCompatibility(this.selectedRackGroup, activeCount, rarestGroups.has(this.selectedRackGroup));
  },

  renderRackCompatibility(donorGroup, donorCount, isRarest) {
    const readoutEl = document.getElementById('dashRackCompatibility');
    if (!readoutEl) return;

    const targets = this.DONATES_TO[donorGroup] || [];
    const targetStamps = this.BLOOD_GROUPS.map(target => {
      const canDonate = targets.includes(target);
      const cls = canDonate ? (isRarest ? 'is-rarest-match' : 'is-match') : '';
      return `<span class="compat-target-stamp ${cls}">${target}</span>`;
    }).join('');

    readoutEl.innerHTML = `
      <div class="rack-compat-header">
        <span>DONOR <strong>${donorGroup}</strong> (${donorCount} UNIT${donorCount === 1 ? '' : 'S'}) &rarr; COMPATIBLE PATIENTS</span>
        <span>${targets.length}/8 GROUPS</span>
      </div>
      <div class="rack-compat-targets" aria-label="${donorGroup} compatible patient blood groups">
        ${targetStamps}
      </div>
    `;
  },

  renderCriticalPatients(recipients) {
    const listEl = document.getElementById('dashCriticalPatientsList');
    if (!listEl) return;

    const rankUrgency = (u) => (u === 'CRITICAL' ? 0 : u === 'HIGH' ? 1 : 2);
    const urgentPatients = recipients
      .filter(r => r.urgency === 'CRITICAL' || r.urgency === 'HIGH')
      .sort((a, b) => {
        const diff = rankUrgency(a.urgency) - rankUrgency(b.urgency);
        if (diff !== 0) return diff;
        return String(a.recipientId || '').localeCompare(String(b.recipientId || ''));
      });

    if (urgentPatients.length === 0) {
      listEl.innerHTML = `<div class="triage-empty">No patients currently flagged CRITICAL or HIGH priority.</div>`;
      return;
    }

    listEl.innerHTML = urgentPatients.map((r, index) => {
      const staggerClass = `stagger-in stagger-${Math.min(index + 1, 6)}`;
      const contactInfo = r.contact ? ` &middot; ${escapeHtml(r.contact)}` : '';
      return `
        <div class="triage-row ${staggerClass}">
          <span class="blood-badge blood-badge--lg" aria-label="Required blood group ${escapeHtml(r.requiredBloodGroup)}">${escapeHtml(r.requiredBloodGroup)}</span>
          <div class="triage-patient-meta">
            <div class="triage-patient-name">${escapeHtml(r.name)}</div>
            <div class="triage-patient-sub">${escapeHtml(r.recipientId)} &middot; ${escapeHtml(r.city).toUpperCase()}${contactInfo}</div>
          </div>
          <span class="urgency-badge ${r.urgency.toLowerCase()}">${escapeHtml(r.urgency)}</span>
          <button type="button" class="triage-action-btn" onclick="FindDonorsPage.selectAndSearch('${escapeHtml(r.recipientId)}')">
            Find Donors &rarr;
          </button>
        </div>
      `;
    }).join('');
  }
};
