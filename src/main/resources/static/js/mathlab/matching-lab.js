/**
 * Layer B: Kuhn's Matching Lab Controller
 * Features the Kuhn Augmenting Path terminal console, Berge's Lemma axioms,
 * and complexity analysis.
 */

window.MatchingLabPage = {
  async load() {
    this.bindEvents();
    await this.computeKuhnMatching();
  },

  bindEvents() {
    const btnRun = document.getElementById('btnRunMathKuhnMatching');
    if (btnRun) btnRun.onclick = () => this.computeKuhnMatching();
  },

  async computeKuhnMatching() {
    const mode = document.getElementById('selectMathMatchingMode') ? document.getElementById('selectMathMatchingMode').value : 'PREFERRED';
    const urgency = document.getElementById('chkMathUrgencyOrdering') ? document.getElementById('chkMathUrgencyOrdering').checked : true;

    try {
      const res = await API.computeMatching(mode, urgency);
      this.renderOutput(res);
    } catch (err) {
      Toast.error('Kuhn matching failed: ' + err.message);
    }
  },

  renderOutput(res) {
    if (!res) return;
    const { matchedPairs, unmatchedRecipients, unmatchedDonors, matchingSize, totalRecipientsConsidered, totalDonorsAvailable, augmentingPathTrace, complexityAnalysis } = res;

    const badge = document.getElementById('mathMatchingSizeBadge');
    if (badge) {
      badge.textContent = `Maximum Cardinality |M| = ${matchingSize}`;
    }

    // Render Trace Terminal
    const terminalEl = document.getElementById('kuhnTerminalConsole');
    if (terminalEl && augmentingPathTrace) {
      terminalEl.innerHTML = augmentingPathTrace.map(line => {
        const isHighlight = line.includes('Augmenting Path') || line.includes('Reassigned');
        return `<div class="math-terminal-line ${isHighlight ? 'highlight' : ''}">&gt; ${window.escapeHtml(line)}</div>`;
      }).join('');
    }

    // Render Pairs Table
    const tbody = document.getElementById('tbodyMathMatchingPairs');
    if (tbody && matchedPairs) {
      tbody.innerHTML = matchedPairs.map(p => `
        <tr>
          <td><strong style="color:var(--color-math-600);">${p.recipientId}</strong> (${window.escapeHtml(p.recipientName)})</td>
          <td><span class="blood-badge">${p.requiredBloodGroup}</span></td>
          <td><strong style="color:var(--color-primary-600);">${p.donorId}</strong> (${window.escapeHtml(p.donorName)})</td>
          <td><span class="blood-badge">${p.donorBloodGroup}</span></td>
          <td>${p.sameCity ? 'Local (Same City)' : 'Inter-City Edge'}</td>
        </tr>
      `).join('');
    }

    // Complexity Analysis
    const compEl = document.getElementById('mathComplexityBox');
    if (compEl) {
      compEl.textContent = complexityAnalysis;
    }
  }
};
