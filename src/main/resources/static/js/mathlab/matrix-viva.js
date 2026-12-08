/**
 * Layer B: Compatibility Matrix Controller
 */

window.MatrixVivaPage = {
  loadMatrix() {
    this.renderMatrixTable();
  },

  renderMatrixTable() {
    const container = document.getElementById('mathMatrixContainer');
    if (!container) return;

    const groups = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

    const compMap = {
      'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
      'O+': ['O+', 'A+', 'B+', 'AB+'],
      'A-': ['A-', 'A+', 'AB-', 'AB+'],
      'A+': ['A+', 'AB+'],
      'B-': ['B-', 'B+', 'AB-', 'AB+'],
      'B+': ['B+', 'AB+'],
      'AB-': ['AB-', 'AB+'],
      'AB+': ['AB+']
    };

    const html = `
      <div class="table-container">
        <table class="matrix-table" style="font-size: 0.9rem;">
          <thead>
            <tr>
              <th style="background: var(--bg-subtle);">Donor \\ Recipient</th>
              ${groups.map(g => `<th style="background: var(--bg-subtle);">${g}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${groups.map(d => `
              <tr>
                <th style="background: var(--bg-subtle); text-align: left; padding-left: 12px;"><strong>${d}</strong></th>
                ${groups.map(r => {
                  const isComp = compMap[d] && compMap[d].includes(r);
                  return `<td class="${isComp ? 'compatible' : 'incompatible'}">${isComp ? '✓ Comp' : '—'}</td>`;
                }).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    container.innerHTML = html;
  }
};
