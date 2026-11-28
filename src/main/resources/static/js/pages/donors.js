/**
 * Layer A: Donors Directory Page Controller
 */

window.DonorsPage = {
  async load() {
    this.bindEvents();
    await this.fetchAndRender();
  },

  bindEvents() {
    const searchInput = document.getElementById('filterDonorSearch');
    const bloodSelect = document.getElementById('filterDonorBlood');
    const citySelect = document.getElementById('filterDonorCity');
    const availSelect = document.getElementById('filterDonorStatus');

    if (searchInput) searchInput.oninput = debounce(() => this.fetchAndRender(), 250);
    if (bloodSelect) bloodSelect.onchange = () => this.fetchAndRender();
    if (citySelect) citySelect.onchange = () => this.fetchAndRender();
    if (availSelect) availSelect.onchange = () => this.fetchAndRender();

    const addBtn = document.getElementById('btnAddNewDonor');
    if (addBtn) {
      addBtn.onclick = () => Drawer.open('add-donor');
    }
  },

  async fetchAndRender() {
    const tbody = document.getElementById('tbodyDonorsList');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 2rem;"><div class="skeleton" style="height: 30px; width: 60%; margin: 0 auto;"></div></td></tr>`;

    try {
      const params = {
        query: document.getElementById('filterDonorSearch') ? document.getElementById('filterDonorSearch').value.trim() : '',
        bloodGroup: document.getElementById('filterDonorBlood') ? document.getElementById('filterDonorBlood').value : '',
        city: document.getElementById('filterDonorCity') ? document.getElementById('filterDonorCity').value : '',
        available: document.getElementById('filterDonorStatus') ? document.getElementById('filterDonorStatus').value : ''
      };

      const donors = await API.getDonors(params);
      AppState.donors = donors;

      if (!donors || donors.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 3rem; color: var(--text-muted);">No donors found matching criteria.</td></tr>`;
        return;
      }

      tbody.innerHTML = donors.map(d => `
        <tr>
          <td>
            <div style="display: flex; align-items: center; gap: 10px;">
              <div class="avatar-badge">${d.name.charAt(0)}</div>
              <div>
                <strong>${escapeHtml(d.name)}</strong>
                <div style="font-size: 0.78rem; color: var(--text-muted);">${d.donorId}</div>
              </div>
            </div>
          </td>
          <td><span class="blood-badge">${d.bloodGroup}</span></td>
          <td>${escapeHtml(d.city)}</td>
          <td>
            <label class="switch-toggle" title="Click to toggle availability">
              <input type="checkbox" ${d.available ? 'checked' : ''} onchange="DonorsPage.toggleStatus('${d.donorId}', this.checked)">
              <span class="switch-slider"></span>
            </label>
            <span style="font-size: 0.8rem; margin-left: 8px; color: ${d.available ? 'var(--color-success-600)' : 'var(--text-muted)'}; font-weight:600;">
              ${d.available ? 'Ready' : 'Unavailable'}
            </span>
          </td>
          <td>${escapeHtml(d.contactNumber)}</td>
          <td>${d.lastDonationDate || '<em style="color:var(--text-muted);">None</em>'}</td>
          <td>
            <button class="btn btn-outline btn-sm" onclick="DonorsPage.edit('${d.donorId}')">Edit</button>
            <button class="btn btn-outline btn-sm" style="color: var(--color-danger-600);" onclick="DonorsPage.remove('${d.donorId}')">Delete</button>
          </td>
        </tr>
      `).join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color: var(--color-danger-600);">Failed to load donors: ${err.message}</td></tr>`;
    }
  },

  async toggleStatus(id, newStatus) {
    try {
      await API.updateDonorAvailability(id, newStatus);
      Toast.success(`Donor ${id} status set to ${newStatus ? 'Ready' : 'Unavailable'}.`);
      this.fetchAndRender();
      if (window.DashboardPage) window.DashboardPage.load();
    } catch (err) {
      Toast.error(err.message);
      this.fetchAndRender();
    }
  },

  async edit(id) {
    try {
      const donor = await API.getDonorById(id);
      Drawer.open('edit-donor', donor);
    } catch (err) {
      Toast.error('Could not fetch donor details: ' + err.message);
    }
  },

  async remove(id) {
    if (!confirm(`Are you sure you want to remove donor ${id}?`)) return;
    try {
      await API.deleteDonor(id);
      Toast.success(`Donor ${id} deleted.`);
      this.fetchAndRender();
      if (window.DashboardPage) window.DashboardPage.load();
    } catch (err) {
      Toast.error(err.message);
    }
  }
};

function debounce(fn, wait) {
  let timeout;
  return function(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn.apply(this, args), wait);
  };
}
