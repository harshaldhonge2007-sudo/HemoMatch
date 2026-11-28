/**
 * Layer B: Set Theory Lab Controller
 * Features interactive Venn diagram SVG, defensive copy HashSet operations,
 * Academic Demo Scenario A (D1-D5), and per-donor predicate truth tables.
 */

window.SetLabPage = {
  scope: 'DEMO',

  async load() {
    this.bindEvents();
    this.evaluate();
  },

  bindEvents() {
    const btnDemo = document.getElementById('btnMathScopeDemo');
    const btnLive = document.getElementById('btnMathScopeLive');
    const opSelect = document.getElementById('mathSetOpSelect');
    const calcBtn = document.getElementById('btnRunMathSetOp');

    if (btnDemo) {
      btnDemo.onclick = () => {
        this.scope = 'DEMO';
        btnDemo.classList.add('btn-accent');
        btnDemo.classList.remove('btn-outline');
        if (btnLive) {
          btnLive.classList.add('btn-outline');
          btnLive.classList.remove('btn-accent');
        }
        this.setAcademicDemo();
      };
    }

    if (btnLive) {
      btnLive.onclick = () => {
        this.scope = 'LIVE';
        btnLive.classList.add('btn-accent');
        btnLive.classList.remove('btn-outline');
        if (btnDemo) {
          btnDemo.classList.add('btn-outline');
          btnDemo.classList.remove('btn-accent');
        }
        this.evaluate();
      };
    }

    if (opSelect) opSelect.onchange = () => this.evaluate();
    if (calcBtn) calcBtn.onclick = () => this.evaluate();
  },

  setAcademicDemo() {
    this.scope = 'DEMO';
    document.getElementById('mathSetBloodSelect').value = 'O+';
    document.getElementById('mathSetAvailSelect').value = 'true';
    document.getElementById('mathSetCityInput').value = 'Pune';
    document.getElementById('mathSetOpSelect').value = 'INTERSECTION';
    this.evaluate();
  },

  async evaluate() {
    const container = document.getElementById('mathSetResultsContainer');
    if (!container) return;

    container.innerHTML = `<div style="text-align:center; padding: 2rem;"><div class="skeleton" style="height: 120px;"></div></div>`;

    const opType = document.getElementById('mathSetOpSelect').value;
    const bloodVal = document.getElementById('mathSetBloodSelect').value;
    const availVal = document.getElementById('mathSetAvailSelect').value;
    const cityVal = document.getElementById('mathSetCityInput').value.trim();

    const req = {
      scope: this.scope,
      operation: opType,
      bloodGroups: bloodVal ? [bloodVal] : [],
      availableOnly: availVal === '' ? null : (availVal === 'true'),
      city: cityVal || null
    };

    try {
      const res = await API.executeSetOperation(req);
      this.renderResults(res);
    } catch (err) {
      container.innerHTML = `<div class="card" style="color: var(--color-danger-600);">Error evaluating sets: ${err.message}</div>`;
    }
  },

  renderResults(res) {
    const container = document.getElementById('mathSetResultsContainer');
    const { operation, scope, universeIds, inputSets, resultIds, filterPassFail, mathematicalFormula, mathematicalExplanation, vennData } = res;

    let inputSetsHtml = '';
    for (const [setName, ids] of Object.entries(inputSets)) {
      inputSetsHtml += `
        <div style="margin-bottom: 6px;">
          <strong>${escapeHtml(setName)}:</strong> (${ids.length} elements) &rarr;
          ${ids.map(id => `<span class="kbd-shortcut" style="margin: 2px;">${id}</span>`).join('')}
        </div>
      `;
    }

    let truthRows = '';
    const checkHeaders = filterPassFail && Object.keys(filterPassFail).length > 0
      ? Object.keys(Object.values(filterPassFail)[0]).filter(k => k !== 'In Final Result')
      : [];

    for (const [dId, checks] of Object.entries(filterPassFail)) {
      const inResult = checks['In Final Result'];
      truthRows += `
        <tr style="${inResult ? 'background: rgba(16, 185, 129, 0.08); font-weight:600;' : ''}">
          <td><strong>${dId}</strong></td>
          ${checkHeaders.map(h => `
            <td style="text-align: center;">${checks[h] ? '<span style="color:var(--color-success-600);">1 (T)</span>' : '<span style="color:var(--color-danger-600);">0 (F)</span>'}</td>
          `).join('')}
          <td style="text-align: center;">
            <span class="badge" style="background: ${inResult ? 'var(--color-success-50)' : 'var(--bg-subtle)'}; color: ${inResult ? 'var(--color-success-600)' : 'var(--text-muted)'}; padding: 3px 8px;">
              ${inResult ? '∈ RESULT' : '∉ RESULT'}
            </span>
          </td>
        </tr>
      `;
    }

    container.innerHTML = `
      <div class="card" style="margin-top: var(--space-5);">
        <div class="card-header">
          <div>
            <h2 style="font-family: var(--font-mono); font-size: 1.15rem; color: var(--color-math-600);">
              ${escapeHtml(mathematicalFormula)}
            </h2>
            <p style="font-size: 0.88rem; margin-top: 4px;">Scope: <strong>${scope}</strong> (|Universe| = ${universeIds.length})</p>
          </div>
          <span class="badge" style="background: var(--color-math-50); color: var(--color-math-600); font-family: var(--font-mono); font-size: 0.88rem; padding: 6px 12px;">
            |Result| = ${resultIds.length}
          </span>
        </div>

        <div style="background: var(--bg-subtle); border-left: 4px solid var(--color-math-600); padding: var(--space-4); border-radius: var(--radius-sm); margin-bottom: var(--space-5); font-size: 0.9rem;">
          <strong>Mathematical Axiom (${operation}):</strong> ${escapeHtml(mathematicalExplanation)}
        </div>

        <!-- Venn Diagram SVG Representation -->
        <div style="background: var(--bg-app); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: var(--space-4); text-align: center; margin-bottom: var(--space-5);">
          <svg viewBox="0 0 420 220" style="max-width: 420px; width: 100%; height: auto;">
            <!-- Circle A (Blood) -->
            <circle cx="170" cy="100" r="75" fill="rgba(239, 68, 68, 0.15)" stroke="#ef4444" stroke-width="2" />
            <text x="120" y="80" fill="#dc2626" font-size="12" font-weight="700">Set A (Blood)</text>

            <!-- Circle B (Available) -->
            <circle cx="250" cy="100" r="75" fill="rgba(99, 102, 241, 0.15)" stroke="#6366f1" stroke-width="2" />
            <text x="300" y="80" fill="#4f46e5" font-size="12" font-weight="700">Set B (Avail)</text>

            <!-- Circle C (City) -->
            <circle cx="210" cy="140" r="75" fill="rgba(16, 185, 129, 0.15)" stroke="#10b981" stroke-width="2" />
            <text x="210" y="200" fill="#059669" font-size="12" font-weight="700" text-anchor="middle">Set C (City)</text>

            <!-- Overlap Text -->
            <text x="210" y="115" fill="var(--text-main)" font-size="13" font-weight="800" text-anchor="middle">
              { ${Array.from(resultIds).join(', ')} }
            </text>
          </svg>
          <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 4px;">
            Venn overlap showing computed intersection region elements
          </div>
        </div>

        <!-- Computed Result Callout -->
        <div style="background: rgba(99, 102, 241, 0.08); border: 1px solid var(--color-math-500); padding: var(--space-4); border-radius: var(--radius-md); margin-bottom: var(--space-5);">
          <h3 style="color: var(--color-math-600); font-size: 1.1rem; margin-bottom: 4px;">
            Computed Set Result: { ${Array.from(resultIds).join(', ') || '∅'} }
          </h3>
          <p style="font-size: 0.88rem; color: var(--text-secondary);">
            ${scope === 'DEMO' && resultIds.length === 2 && resultIds.includes('D1') && resultIds.includes('D4')
              ? '✅ <strong>Textbook Scenario A Verified:</strong> O+ ∩ Available ∩ Pune strictly yields {D1, D4}.'
              : `Total elements satisfying predicate: ${resultIds.length}`}
          </p>
        </div>

        <!-- Input Subsets -->
        <div style="font-size: 0.88rem; margin-bottom: var(--space-5);">
          <h4 style="margin-bottom: 6px;">Input Subsets ($S \\subseteq D$):</h4>
          ${inputSetsHtml}
        </div>

        <!-- Truth Table -->
        <h4 style="margin-bottom: 8px;">Per-Donor Predicate Truth Table:</h4>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Donor Element</th>
                ${checkHeaders.map(h => `<th style="text-align: center;">${escapeHtml(h)}</th>`).join('')}
                <th style="text-align: center;">Evaluation Outcome</th>
              </tr>
            </thead>
            <tbody>
              ${truthRows}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
};
