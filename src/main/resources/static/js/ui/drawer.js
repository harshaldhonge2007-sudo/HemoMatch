/**
 * Slide-Over Drawer Component
 * Provides forms for Add/Edit Donor and Add/Edit Patient with big tappable
 * 8-chip blood group selector, inline validation, and dark minimal controls.
 */

window.Drawer = {
  backdrop: null,
  drawerEl: null,
  activeMode: null, // 'add-donor' | 'edit-donor' | 'add-patient' | 'edit-patient'
  BLOOD_GROUPS: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],

  init() {
    this.backdrop = document.getElementById('drawerBackdrop');
    this.drawerEl = document.getElementById('slideDrawer');

    if (this.backdrop) {
      this.backdrop.addEventListener('click', () => this.close());
    }

    const closeBtn = document.getElementById('btnCloseDrawer');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.close());
    }

    const cancelBtn = document.getElementById('btnDrawerCancel');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.close());
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }
    });

    const form = document.getElementById('drawerForm');
    if (form) {
      form.setAttribute('novalidate', 'true');
      form.addEventListener('submit', (e) => this.handleSubmit(e));
    }
  },

  isOpen() {
    return this.drawerEl && this.drawerEl.classList.contains('active');
  },

  open(mode, data = null) {
    this.activeMode = mode;
    const titleEl = document.getElementById('drawerTitle');
    const bodyEl = document.getElementById('drawerFormFields');
    const submitBtn = document.getElementById('btnDrawerSubmit');

    if (!titleEl || !bodyEl) return;

    if (mode === 'add-donor') {
      titleEl.textContent = 'Register as Donor';
      submitBtn.textContent = 'Save Donor';
      bodyEl.innerHTML = this.renderDonorFormFields(null);
    } else if (mode === 'edit-donor') {
      titleEl.textContent = `Edit Donor (${data.donorId})`;
      submitBtn.textContent = 'Update Donor';
      bodyEl.innerHTML = this.renderDonorFormFields(data);
    } else if (mode === 'add-patient') {
      titleEl.textContent = 'Request Blood (Patient)';
      submitBtn.textContent = 'Save Patient';
      bodyEl.innerHTML = this.renderPatientFormFields(null);
    } else if (mode === 'edit-patient') {
      titleEl.textContent = `Edit Patient (${data.recipientId})`;
      submitBtn.textContent = 'Update Patient';
      bodyEl.innerHTML = this.renderPatientFormFields(data);
    }

    this.bindBloodChips(bodyEl);
    this.bindInlineValidation(bodyEl);

    if (window.MotionRuntime) MotionRuntime.pauseScroll();
    document.body.classList.add('has-overlay-open');
    this.backdrop.classList.add('active');
    this.drawerEl.classList.add('active');

    setTimeout(() => {
      const firstInput = bodyEl.querySelector('input:not([type="hidden"]):not([readonly])');
      if (firstInput) firstInput.focus();
    }, 150);
  },

  close() {
    if (this.backdrop) this.backdrop.classList.remove('active');
    if (this.drawerEl) this.drawerEl.classList.remove('active');
    document.body.classList.remove('has-overlay-open');
    this.activeMode = null;
    if (window.MotionRuntime) MotionRuntime.resumeScroll();
  },

  renderBloodChipSelector(hiddenInputId, selectedValue) {
    const activeVal = selectedValue || 'O+';
    return `
      <input type="hidden" id="${hiddenInputId}" value="${escapeHtml(activeVal)}" required>
      <div class="blood-chip-grid" role="group" aria-label="Blood Group Selector" data-target-input="${hiddenInputId}">
        ${this.BLOOD_GROUPS.map(bg => {
          const selected = activeVal === bg;
          return `
            <button type="button"
                    class="blood-chip ${selected ? 'is-selected' : ''}"
                    data-blood-value="${bg}"
                    aria-pressed="${selected}">
              ${bg}
            </button>
          `;
        }).join('')}
      </div>
    `;
  },

  bindBloodChips(container) {
    container.querySelectorAll('.blood-chip-grid').forEach(grid => {
      const inputId = grid.getAttribute('data-target-input');
      const hiddenInput = document.getElementById(inputId);
      const chips = grid.querySelectorAll('.blood-chip');

      chips.forEach(chip => {
        chip.addEventListener('click', () => {
          const val = chip.getAttribute('data-blood-value');
          if (hiddenInput) hiddenInput.value = val;
          chips.forEach(c => {
            const isMatch = c === chip;
            c.classList.toggle('is-selected', isMatch);
            c.setAttribute('aria-pressed', String(isMatch));
          });
        });
      });
    });
  },

  bindInlineValidation(container) {
    container.querySelectorAll('.form-control').forEach(input => {
      input.addEventListener('input', () => {
        input.classList.remove('is-invalid');
        const errEl = input.parentElement.querySelector('.field-error');
        if (errEl) {
          errEl.textContent = '';
          errEl.classList.remove('is-visible');
        }
      });
    });
  },

  setFieldError(inputId, message) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.classList.add('is-invalid');
    const errEl = input.parentElement.querySelector('.field-error');
    if (errEl) {
      errEl.textContent = message;
      errEl.classList.add('is-visible');
    }
  },

  validateFields(rules) {
    let valid = true;
    let firstInvalid = null;
    rules.forEach(({ id, test, message }) => {
      const el = document.getElementById(id);
      const val = el ? el.value.trim() : '';
      if (!test(val)) {
        this.setFieldError(id, message);
        valid = false;
        if (!firstInvalid && el) firstInvalid = el;
      }
    });
    if (firstInvalid) firstInvalid.focus();
    return valid;
  },

  renderDonorFormFields(d) {
    const isEdit = !!d;
    return `
      <div class="form-group">
        <label for="drawerDonorId">Donor ID * (e.g. D115)</label>
        <input type="text" id="drawerDonorId" class="form-control" required placeholder="D115"
               value="${d ? escapeHtml(d.donorId) : ''}" ${isEdit ? 'readonly style="opacity:0.65;"' : ''}>
        <div class="field-error"></div>
      </div>
      <div class="form-group">
        <label for="drawerDonorName">Full Name *</label>
        <input type="text" id="drawerDonorName" class="form-control" required placeholder="e.g. Priya Sharma"
               value="${d ? escapeHtml(d.name) : ''}">
        <div class="field-error"></div>
      </div>
      <div class="form-group">
        <label>Blood Group *</label>
        ${this.renderBloodChipSelector('drawerDonorBlood', d ? d.bloodGroup : 'O+')}
      </div>
      <div class="form-group">
        <label for="drawerDonorCity">City *</label>
        <input type="text" id="drawerDonorCity" class="form-control" required placeholder="e.g. Pune, Mumbai, Nashik"
               value="${d ? escapeHtml(d.city) : 'Pune'}">
        <div class="field-error"></div>
      </div>
      <div class="form-group">
        <label for="drawerDonorContact">Contact Number *</label>
        <input type="text" id="drawerDonorContact" class="form-control" required placeholder="+91-98000-00000"
               value="${d ? escapeHtml(d.contactNumber) : ''}">
        <div class="field-error"></div>
      </div>
      <div class="form-group">
        <label for="drawerDonorDate">Last Donation Date</label>
        <input type="date" id="drawerDonorDate" class="form-control" value="${d && d.lastDonationDate ? d.lastDonationDate : ''}">
      </div>
      <div class="form-group" style="margin-top: 12px;">
        <label class="switch-toggle" style="gap: 12px; text-transform: none; letter-spacing: 0;">
          <input type="checkbox" id="drawerDonorAvail" ${!d || d.available ? 'checked' : ''}>
          <span class="switch-slider"></span>
          <span style="font-size: 0.92rem; font-weight: 500; color: var(--text-primary);">Currently Ready to Donate</span>
        </label>
      </div>
    `;
  },

  renderPatientFormFields(p) {
    const isEdit = !!p;
    return `
      <div class="form-group">
        <label for="drawerPatientId">Patient ID * (e.g. R115)</label>
        <input type="text" id="drawerPatientId" class="form-control" required placeholder="R115"
               value="${p ? escapeHtml(p.recipientId) : ''}" ${isEdit ? 'readonly style="opacity:0.65;"' : ''}>
        <div class="field-error"></div>
      </div>
      <div class="form-group">
        <label for="drawerPatientName">Patient / Case Name *</label>
        <input type="text" id="drawerPatientName" class="form-control" required placeholder="e.g. Sanjay Rao"
               value="${p ? escapeHtml(p.name) : ''}">
        <div class="field-error"></div>
      </div>
      <div class="form-group">
        <label>Required Blood Group *</label>
        ${this.renderBloodChipSelector('drawerPatientBlood', p ? p.requiredBloodGroup : 'O+')}
      </div>
      <div class="form-group">
        <label for="drawerPatientCity">Hospital City *</label>
        <input type="text" id="drawerPatientCity" class="form-control" required placeholder="e.g. Pune, Mumbai, Nashik"
               value="${p ? escapeHtml(p.city) : 'Pune'}">
        <div class="field-error"></div>
      </div>
      <div class="form-group">
        <label for="drawerPatientUrgency">Clinical Urgency Level *</label>
        <select id="drawerPatientUrgency" class="form-control" required>
          <option value="CRITICAL" ${p && p.urgency === 'CRITICAL' ? 'selected' : ''}>CRITICAL (Emergency)</option>
          <option value="HIGH" ${p && p.urgency === 'HIGH' ? 'selected' : ''}>HIGH (Urgent Surgery)</option>
          <option value="MEDIUM" ${!p || p.urgency === 'MEDIUM' ? 'selected' : ''}>MEDIUM (Standard Inpatient)</option>
          <option value="LOW" ${p && p.urgency === 'LOW' ? 'selected' : ''}>LOW (Elective)</option>
        </select>
      </div>
      <div class="form-group">
        <label for="drawerPatientContact">Hospital Contact / Reference</label>
        <input type="text" id="drawerPatientContact" class="form-control" placeholder="hospital_ward@example.com"
               value="${p && p.contact ? escapeHtml(p.contact) : ''}">
      </div>
    `;
  },

  async handleSubmit(e) {
    e.preventDefault();

    try {
      if (this.activeMode === 'add-donor' || this.activeMode === 'edit-donor') {
        const ok = this.validateFields([
          { id: 'drawerDonorId', test: v => /^[A-Za-z0-9_-]+$/.test(v), message: 'Enter an alphanumeric ID (e.g. D115).' },
          { id: 'drawerDonorName', test: v => v.length >= 2, message: 'Enter donor full name.' },
          { id: 'drawerDonorCity', test: v => v.length >= 2, message: 'Enter city name.' },
          { id: 'drawerDonorContact', test: v => v.length >= 5, message: 'Enter a valid contact number.' }
        ]);
        if (!ok) return;

        const id = document.getElementById('drawerDonorId').value.trim();
        const payload = {
          donorId: id,
          name: document.getElementById('drawerDonorName').value.trim(),
          bloodGroup: document.getElementById('drawerDonorBlood').value,
          city: document.getElementById('drawerDonorCity').value.trim(),
          contactNumber: document.getElementById('drawerDonorContact').value.trim(),
          lastDonationDate: document.getElementById('drawerDonorDate').value || null,
          available: document.getElementById('drawerDonorAvail').checked
        };

        if (this.activeMode === 'add-donor') {
          await API.createDonor(payload);
          Toast.success(`Donor ${payload.donorId} registered successfully!`);
        } else {
          await API.updateDonor(id, payload);
          Toast.success(`Donor ${id} updated.`);
        }
        this.close();
        if (window.DonorsPage) window.DonorsPage.load();
        if (window.DashboardPage) window.DashboardPage.load();
        if (window.LandingPage) window.LandingPage.loadLiveStats();

      } else if (this.activeMode === 'add-patient' || this.activeMode === 'edit-patient') {
        const ok = this.validateFields([
          { id: 'drawerPatientId', test: v => /^[A-Za-z0-9_-]+$/.test(v), message: 'Enter an alphanumeric ID (e.g. R115).' },
          { id: 'drawerPatientName', test: v => v.length >= 2, message: 'Enter patient or case name.' },
          { id: 'drawerPatientCity', test: v => v.length >= 2, message: 'Enter hospital city.' }
        ]);
        if (!ok) return;

        const id = document.getElementById('drawerPatientId').value.trim();
        const payload = {
          recipientId: id,
          name: document.getElementById('drawerPatientName').value.trim(),
          requiredBloodGroup: document.getElementById('drawerPatientBlood').value,
          city: document.getElementById('drawerPatientCity').value.trim(),
          urgency: document.getElementById('drawerPatientUrgency').value,
          contact: document.getElementById('drawerPatientContact').value.trim() || null
        };

        if (this.activeMode === 'add-patient') {
          await API.createRecipient(payload);
          Toast.success(`Patient ${payload.recipientId} registered successfully!`);
        } else {
          await API.updateRecipient(id, payload);
          Toast.success(`Patient ${id} updated.`);
        }
        this.close();
        if (window.PatientsPage) window.PatientsPage.load();
        if (window.DashboardPage) window.DashboardPage.load();
        if (window.LandingPage) window.LandingPage.loadLiveStats();
      }
    } catch (err) {
      Toast.error(err.message);
    }
  }
};
