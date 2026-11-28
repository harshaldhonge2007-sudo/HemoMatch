/**
 * Layer A: Find Donors Page Controller
 * Patient-centric donor discovery, ranked cards, proximity badges,
 * broaden search empty states, and collapsible exclusion diagnostics.
 */

window.FindDonorsPage = {
  async load() {
    await this.populateRecipientDropdown();
    this.evaluate();
  },

  selectAndSearch(recipientId) {
    Router.navigate('find-donors');
    setTimeout(() => {
      const select = document.getElementById('selectRecipientForMatch');
      if (select) {
        select.value = recipientId;
        this.evaluate();
      }
    }, 100);
  },

  async populateRecipientDropdown() {
    const select = document.getElementById('selectRecipientForMatch');
    if (!select) return;

    try {
      const recipients = await API.getRecipients();
      AppState.recipients = recipients;

      if (!recipients || recipients.length === 0) {
        select.innerHTML = '<option value="">No patients registered</option>';
        return;
      }

      const curVal = select.value;
      select.innerHTML = recipients.map(r => `
        <option value="${r.recipientId}" ${curVal === r.recipientId ? 'selected' : ''}>
          ${r.recipientId}: ${escapeHtml(r.name)} (${r.requiredBloodGroup}, ${escapeHtml(r.city)} - ${r.urgency})
        </option>
      `).join('');
    } catch (err) {
      console.error(err);
      Toast.error('Could not load patient list.');
    }
  },

  async evaluate() {
    const select = document.getElementById('selectRecipientForMatch');
    const recipientId = select ? select.value : null;
    const mode = document.getElementById('selectLocationMode') ? document.getElementById('selectLocationMode').value : 'PREFERRED';
    const container = document.getElementById('findDonorsResultsContainer');

    if (!recipientId || !container) return;

    container.innerHTML = `
      <div style="display: flex; gap: var(--space-4); margin-top: var(--space-6);">
        <div class="skeleton" style="height: 180px; flex: 1;"></div>
        <div class="skeleton" style="height: 180px; flex: 1;"></div>
      </div>
    `;

    try {
      const result = await API.getCompatibleDonors(recipientId, mode);
      this.renderResults(result);
    } catch (err) {
      container.innerHTML = `<div class="card" style="color: var(--color-danger-600);">Error finding donors: ${err.message}</div>`;
    }
  },

  renderResults(result) {
    const container = document.getElementById('findDonorsResultsContainer');
    const { recipient, mode, matches, totalEligible } = result;

    const eligible = matches.filter(m => m.eligible);
    const excluded = matches.filter(m => !m.eligible);

    let html = `
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-3); margin-top: var(--space-6);">
        <div>
          <h2 style="font-size: 1.35rem;">
            Potential Donors for ${escapeHtml(recipient.name)}
            <span class="blood-badge" style="margin-left: 8px;">${recipient.requiredBloodGroup}</span>
          </h2>
          <p style="font-size: 0.9rem; margin-top: 2px;">
            ${escapeHtml(recipient.city)} Hospital &bull; Urgency: <span class="urgency-badge ${recipient.urgency.toLowerCase()}">${recipient.urgency}</span>
          </p>
        </div>
        <div style="display: flex; align-items: center; gap: 12px;">
          <a href="#math-set-lab" class="math-bridge-link" onclick="AppState.setLayer('math')">
            ${Icons.flask()} See the math behind this
          </a>
          <span class="badge" style="background: var(--bg-subtle); padding: 6px 12px; border-radius: var(--radius-full); font-weight: 600; font-size: 0.85rem;">
            ${totalEligible} potential donor${totalEligible !== 1 ? 's' : ''} available
          </span>
        </div>
      </div>
    `;

    // Empty state (Scenario C in STRICT mode)
    if (totalEligible === 0) {
      html += `
        <div class="card" style="margin-top: var(--space-5); text-align: center; padding: var(--space-10) var(--space-6); background: var(--bg-subtle);">
          <div style="display: inline-flex; width: 64px; height: 64px; border-radius: 50%; background: var(--color-warning-50); align-items: center; justify-content: center; color: var(--color-warning-600); margin-bottom: var(--space-4);">
            ${Icons.alertTriangle('style="width: 32px; height: 32px;"')}
          </div>
          <h3 style="font-size: 1.25rem; margin-bottom: var(--space-2);">No local donors currently ready in ${escapeHtml(recipient.city)}</h3>
          <p style="max-width: 520px; margin: 0 auto var(--space-5); color: var(--text-secondary); font-size: 0.92rem;">
            Under strict location matching, donors outside ${escapeHtml(recipient.city)} were filtered out.
            Compatible donors are available in nearby cities.
          </p>
          ${mode === 'STRICT' ? `
            <button class="btn btn-primary" onclick="FindDonorsPage.broadenSearch()">
              ${Icons.refreshCw()} Broaden Search to Nearby Cities
            </button>
          ` : ''}
        </div>
      `;
    } else {
      // Donor Cards Grid
      html += `
        <div class="donor-card-grid">
          ${eligible.map((m, idx) => `
            <div class="donor-card stagger-in stagger-${(idx % 5) + 1}">
              ${idx === 0 && m.sameCity ? `<span class="donor-rank-badge">Best Match &bull; Local</span>` : ''}
              <div>
                <div class="donor-card-header">
                  <div style="display: flex; align-items: center; gap: 10px;">
                    <div class="avatar-badge">${m.donor.name.charAt(0)}</div>
                    <div>
                      <h4 style="font-size: 1.05rem;">${escapeHtml(m.donor.name)}</h4>
                      <span style="font-size: 0.8rem; color: var(--text-muted);">ID: ${m.donor.donorId}</span>
                    </div>
                  </div>
                  <span class="blood-badge">${m.donor.bloodGroup}</span>
                </div>

                <div class="donor-card-body">
                  <div class="donor-info-row">
                    ${Icons.mapPin()}
                    <span>${escapeHtml(m.donor.city)} &bull; ${m.sameCity ? '<strong style="color:var(--color-success-600);">Same city</strong>' : '<span style="color:var(--color-warning-600);">Inter-city transit</span>'}</span>
                  </div>
                  <div class="donor-info-row">
                    ${Icons.phone()}
                    <span>${escapeHtml(m.donor.contactNumber)}</span>
                  </div>
                  <div style="margin-top: 8px; font-size: 0.84rem; color: var(--text-secondary);">
                    ${escapeHtml(m.reason)}
                  </div>
                </div>
              </div>

              <div style="display: flex; align-items: center; justify-content: space-between; padding-top: var(--space-3); border-top: 1px solid var(--border-color);">
                <span class="badge" style="background: var(--color-success-50); color: var(--color-success-600); font-size: 0.8rem; font-weight: 700; padding: 4px 8px; border-radius: 4px;">
                  Ready to Donate
                </span>
                <button class="btn btn-secondary btn-sm" onclick="Toast.info('Contact request simulated for donor ${m.donor.donorId}. (Educational model only)')">
                  Contact Donor
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    // Exclusion Diagnostics Accordion ("Why wasn't this donor shown?")
    html += `
      <div class="exclusion-accordion">
        <details>
          <summary class="exclusion-summary">
            <span>Why wasn't a particular donor shown? (${excluded.length} filtered out)</span>
            <span style="color: var(--text-muted); font-size: 0.85rem;">Click to expand</span>
          </summary>
          <div style="padding: var(--space-4);">
            <div class="table-container">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Donor</th>
                    <th>Blood Group</th>
                    <th>City</th>
                    <th>Status</th>
                    <th>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  ${excluded.map(ex => `
                    <tr>
                      <td><strong>${ex.donor.donorId}</strong> (${escapeHtml(ex.donor.name)})</td>
                      <td><span class="blood-badge" style="opacity: 0.7;">${ex.donor.bloodGroup}</span></td>
                      <td>${escapeHtml(ex.donor.city)}</td>
                      <td>${ex.donor.available ? 'Ready' : '<span style="color:var(--color-danger-500); font-weight:600;">Unavailable</span>'}</td>
                      <td style="font-size: 0.86rem; color: var(--text-muted);">${escapeHtml(ex.reason)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </details>
      </div>
    `;

    container.innerHTML = html;
  },

  broadenSearch() {
    const modeSelect = document.getElementById('selectLocationMode');
    if (modeSelect) {
      modeSelect.value = 'PREFERRED';
      this.evaluate();
      Toast.info('Location mode expanded to nearby cities.');
    }
  }
};
