/**
 * Slide-Over Drawer Component
 * Provides forms for Add/Edit Donor and Add/Edit Patient without page navigation.
 */

window.Drawer = {
  backdrop: null,
  drawerEl: null,
  activeMode: null, // 'add-donor' | 'edit-donor' | 'add-patient' | 'edit-patient'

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

    // Escape key closes drawer
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }
    });

    const form = document.getElementById('drawerForm');
    if (form) {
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
      titleEl.textContent = 'Register New Donor';
      submitBtn.textContent = 'Save Donor';
      bodyEl.innerHTML = this.renderDonorFormFields(null);
    } else if (mode === 'edit-donor') {
      titleEl.textContent = `Edit Donor (${data.donorId})`;
      submitBtn.textContent = 'Update Donor';
      bodyEl.innerHTML = this.renderDonorFormFields(data);
    } else if (mode === 'add-patient') {
      titleEl.textContent = 'Register New Patient';
      submitBtn.textContent = 'Save Patient';
      bodyEl.innerHTML = this.renderPatientFormFields(null);
    } else if (mode === 'edit-patient') {
      titleEl.textContent = `Edit Patient (${data.recipientId})`;
      submitBtn.textContent = 'Update Patient';
      bodyEl.innerHTML = this.renderPatientFormFields(data);
    }

    this.backdrop.classList.add('active');
    this.drawerEl.classList.add('active');

    // Focus first input field
    setTimeout(() => {
      const firstInput = bodyEl.querySelector('input, select');
      if (firstInput) firstInput.focus();
    }, 150);
  },

  close() {
    if (this.backdrop) this.backdrop.classList.remove('active');
    if (this.drawerEl) this.drawerEl.classList.remove('active');
    this.activeMode = null;
  },

  renderDonorFormFields(d) {
    const isEdit = !!d;
    return `
      <div class="form-group">
        <label for="drawerDonorId">Donor ID * (e.g. D115)</label>
        <input type="text" id="drawerDonorId" class="form-control" required placeholder="D115"
               pattern="^[A-Za-z0-9_-]+$" value="${d ? d.donorId : ''}" ${isEdit ? 'readonly style="background:var(--bg-subtle);"' : ''}>
      </div>
      <div class="form-group">
        <label for="drawerDonorName">Full Name *</label>
        <input type="text" id="drawerDonorName" class="form-control" required placeholder="e.g. Priya Sharma"
               value="${d ? escapeHtml(d.name) : ''}">
      </div>
      <div class="form-group">
        <label for="drawerDonorBlood">Blood Group *</label>
        <select id="drawerDonorBlood" class="form-control" required>
          ${['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => `
            <option value="${bg}" ${d && d.bloodGroup === bg ? 'selected' : ''}>${bg}</option>
          `).join('')}
        </select>
      </div>
      <div class="form-group">
        <label for="drawerDonorCity">City *</label>
        <input type="text" id="drawerDonorCity" class="form-control" required placeholder="e.g. Pune, Mumbai, Nashik"
               value="${d ? escapeHtml(d.city) : 'Pune'}">
      </div>
      <div class="form-group">
        <label for="drawerDonorContact">Contact Number *</label>
        <input type="text" id="drawerDonorContact" class="form-control" required placeholder="+91-98000-00000"
               value="${d ? escapeHtml(d.contactNumber) : ''}">
      </div>
      <div class="form-group">
        <label for="drawerDonorDate">Last Donation Date</label>
        <input type="date" id="drawerDonorDate" class="form-control" value="${d && d.lastDonationDate ? d.lastDonationDate : ''}">
      </div>
      <div class="form-group" style="margin-top: 10px;">
        <label class="switch-toggle" style="gap: 10px;">
          <input type="checkbox" id="drawerDonorAvail" ${!d || d.available ? 'checked' : ''}>
          <span class="switch-slider"></span>
          <span style="font-size: 0.9rem; font-weight: 600;">Currently Ready to Donate</span>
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
               pattern="^[A-Za-z0-9_-]+$" value="${p ? p.recipientId : ''}" ${isEdit ? 'readonly style="background:var(--bg-subtle);"' : ''}>
      </div>
      <div class="form-group">
        <label for="drawerPatientName">Patient / Case Name *</label>
        <input type="text" id="drawerPatientName" class="form-control" required placeholder="e.g. Sanjay Rao"
               value="${p ? escapeHtml(p.name) : ''}">
      </div>
      <div class="form-group">
        <label for="drawerPatientBlood">Required Blood Group *</label>
        <select id="drawerPatientBlood" class="form-control" required>
          ${['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => `
            <option value="${bg}" ${p && p.requiredBloodGroup === bg ? 'selected' : ''}>${bg}</option>
          `).join('')}
        </select>
      </div>
      <div class="form-group">
        <label for="drawerPatientCity">Hospital City *</label>
        <input type="text" id="drawerPatientCity" class="form-control" required placeholder="e.g. Pune, Mumbai, Nashik"
               value="${p ? escapeHtml(p.city) : 'Pune'}">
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
      if (this.activeMode === 'add-donor') {
        const payload = {
          donorId: document.getElementById('drawerDonorId').value.trim(),
          name: document.getElementById('drawerDonorName').value.trim(),
          bloodGroup: document.getElementById('drawerDonorBlood').value,
          city: document.getElementById('drawerDonorCity').value.trim(),
          contactNumber: document.getElementById('drawerDonorContact').value.trim(),
          lastDonationDate: document.getElementById('drawerDonorDate').value || null,
          available: document.getElementById('drawerDonorAvail').checked
        };
        await API.createDonor(payload);
        Toast.success(`Donor ${payload.donorId} registered successfully!`);
        this.close();
        if (window.DonorsPage) window.DonorsPage.load();
        if (window.DashboardPage) window.DashboardPage.load();

      } else if (this.activeMode === 'edit-donor') {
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
        await API.updateDonor(id, payload);
        Toast.success(`Donor ${id} updated.`);
        this.close();
        if (window.DonorsPage) window.DonorsPage.load();

      } else if (this.activeMode === 'add-patient') {
        const payload = {
          recipientId: document.getElementById('drawerPatientId').value.trim(),
          name: document.getElementById('drawerPatientName').value.trim(),
          requiredBloodGroup: document.getElementById('drawerPatientBlood').value,
          city: document.getElementById('drawerPatientCity').value.trim(),
          urgency: document.getElementById('drawerPatientUrgency').value,
          contact: document.getElementById('drawerPatientContact').value.trim() || null
        };
        await API.createRecipient(payload);
        Toast.success(`Patient ${payload.recipientId} registered successfully!`);
        this.close();
        if (window.PatientsPage) window.PatientsPage.load();
        if (window.DashboardPage) window.DashboardPage.load();

      } else if (this.activeMode === 'edit-patient') {
        const id = document.getElementById('drawerPatientId').value.trim();
        const payload = {
          recipientId: id,
          name: document.getElementById('drawerPatientName').value.trim(),
          requiredBloodGroup: document.getElementById('drawerPatientBlood').value,
          city: document.getElementById('drawerPatientCity').value.trim(),
          urgency: document.getElementById('drawerPatientUrgency').value,
          contact: document.getElementById('drawerPatientContact').value.trim() || null
        };
        await API.updateRecipient(id, payload);
        Toast.success(`Patient ${id} updated.`);
        this.close();
        if (window.PatientsPage) window.PatientsPage.load();
      }
    } catch (err) {
      Toast.error(err.message);
    }
  }
};
