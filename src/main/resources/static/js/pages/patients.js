/**
 * Layer A: Patients Directory Page Controller
 */

window.PatientsPage = {
  async load() {
    this.bindEvents();
    await this.fetchAndRender();
  },

  bindEvents() {
    const searchInput = document.getElementById('filterPatientSearch');
    const bloodSelect = document.getElementById('filterPatientBlood');
    const urgencySelect = document.getElementById('filterPatientUrgency');

    if (searchInput) searchInput.oninput = debounce(() => this.fetchAndRender(), 250);
    if (bloodSelect) bloodSelect.onchange = () => this.fetchAndRender();
    if (urgencySelect) urgencySelect.onchange = () => this.fetchAndRender();

    const addBtn = document.getElementById('btnAddNewPatient');
    if (addBtn) {
      addBtn.onclick = () => Drawer.open('add-patient');
    }
  },

  async fetchAndRender() {
    const tbody = document.getElementById('tbodyPatientsList');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 2rem;"><div class="skeleton" style="height: 30px; width: 60%; margin: 0 auto;"></div></td></tr>`;

    try {
      const params = {
        query: document.getElementById('filterPatientSearch') ? document.getElementById('filterPatientSearch').value.trim() : '',
        bloodGroup: document.getElementById('filterPatientBlood') ? document.getElementById('filterPatientBlood').value : '',
        urgency: document.getElementById('filterPatientUrgency') ? document.getElementById('filterPatientUrgency').value : ''
      };

      const patients = await API.getRecipients(params);
      AppState.recipients = patients;

      if (!patients || patients.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 3rem; color: var(--text-muted);">No patients found matching criteria.</td></tr>`;
        return;
      }

      tbody.innerHTML = patients.map(p => `
        <tr>
          <td>
            <div style="display: flex; align-items: center; gap: 10px;">
              <div class="avatar-badge" style="color: var(--color-info-600);">${p.name.charAt(0)}</div>
              <div>
                <strong>${escapeHtml(p.name)}</strong>
                <div style="font-size: 0.78rem; color: var(--text-muted);">${p.recipientId}</div>
              </div>
            </div>
          </td>
          <td><span class="blood-badge">${p.requiredBloodGroup}</span></td>
          <td>${escapeHtml(p.city)}</td>
          <td><span class="urgency-badge ${p.urgency.toLowerCase()}">${p.urgency}</span></td>
          <td>${escapeHtml(p.contact || 'None')}</td>
          <td>
            <button class="btn btn-primary btn-sm" onclick="FindDonorsPage.selectAndSearch('${p.recipientId}')">
              Find Donors
            </button>
            <button class="btn btn-outline btn-sm" onclick="PatientsPage.edit('${p.recipientId}')">Edit</button>
            <button class="btn btn-outline btn-sm" style="color: var(--color-danger-600);" onclick="PatientsPage.remove('${p.recipientId}')">Delete</button>
          </td>
        </tr>
      `).join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color: var(--color-danger-600);">Failed to load patients: ${err.message}</td></tr>`;
    }
  },

  async edit(id) {
    try {
      const patient = await API.getRecipientById(id);
      Drawer.open('edit-patient', patient);
    } catch (err) {
      Toast.error('Could not fetch patient details: ' + err.message);
    }
  },

  async remove(id) {
    if (!confirm(`Are you sure you want to remove patient ${id}?`)) return;
    try {
      await API.deleteRecipient(id);
      Toast.success(`Patient ${id} deleted.`);
      this.fetchAndRender();
      if (window.DashboardPage) window.DashboardPage.load();
    } catch (err) {
      Toast.error(err.message);
    }
  }
};
