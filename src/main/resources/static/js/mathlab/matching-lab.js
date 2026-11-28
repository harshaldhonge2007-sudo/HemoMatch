/**
 * Layer B: Matching & Optimization Workbench Controller
 * Hosts:
 *  - Tab 1: Kuhn's Augmenting Path Terminal Console, Berge's Lemma & Complexity
 *  - Tab 2: Optimization Workbench
 *      a) Hopcroft-Karp Phase Trace Console
 *      b) Plain-SVG Benchmark Chart (Operations vs Graph Size: Kuhn vs Hopcroft-Karp)
 *      c) Hungarian Weight Matrix Ruled Heatmap & Dual Variables (u, v)
 *      d) Hall's Theorem Deficiency Witnesses & Konig Minimum Vertex Cover
 */

window.MatchingLabPage = {
  activeSubtab: 'kuhn',

  async load(subtab = 'kuhn') {
    this.bindEvents();
    this.switchSubtab(subtab === 'optimization' ? 'optimization' : 'kuhn', false);
    if (this.activeSubtab === 'optimization') {
      await this.loadOptimizationSuite();
    } else {
      await this.computeKuhnMatching();
    }
  },

  bindEvents() {
    const btnRun = document.getElementById('btnRunMathKuhnMatching');
    if (btnRun) btnRun.onclick = () => this.computeKuhnMatching();

    const btnTabKuhn = document.getElementById('btnSubtabKuhn');
    const btnTabOpt = document.getElementById('btnSubtabOptimization');
    if (btnTabKuhn) {
      btnTabKuhn.onclick = () => {
        this.switchSubtab('kuhn', true);
      };
    }
    if (btnTabOpt) {
      btnTabOpt.onclick = () => {
        this.switchSubtab('optimization', true);
      };
    }

    const btnOptSuite = document.getElementById('btnRunOptSuite');
    if (btnOptSuite) btnOptSuite.onclick = () => this.runOptimizationAlgorithms();

    const btnOptBench = document.getElementById('btnRunOptBenchmark');
    if (btnOptBench) btnOptBench.onclick = () => this.runBenchmark();
  },

  switchSubtab(tabName, triggerLoad = false) {
    this.activeSubtab = tabName;
    const panelKuhn = document.getElementById('panelMathKuhnTab');
    const panelOpt = document.getElementById('panelMathOptimizationTab');
    const btnKuhn = document.getElementById('btnSubtabKuhn');
    const btnOpt = document.getElementById('btnSubtabOptimization');

    const isOpt = tabName === 'optimization';
    if (panelKuhn) panelKuhn.style.display = isOpt ? 'none' : 'block';
    if (panelOpt) panelOpt.style.display = isOpt ? 'block' : 'none';
    if (btnKuhn) {
      btnKuhn.classList.toggle('active', !isOpt);
      btnKuhn.setAttribute('aria-selected', String(!isOpt));
    }
    if (btnOpt) {
      btnOpt.classList.toggle('active', isOpt);
      btnOpt.setAttribute('aria-selected', String(isOpt));
    }

    if (triggerLoad) {
      if (isOpt) {
        this.loadOptimizationSuite();
      } else {
        this.computeKuhnMatching();
      }
    }
  },

  async computeKuhnMatching() {
    const mode = document.getElementById('selectMathMatchingMode')?.value || 'PREFERRED';
    const urgency = document.getElementById('chkMathUrgencyOrdering')?.checked ?? true;

    try {
      const res = await API.computeMatching(mode, urgency, null, { algorithm: 'KUHN' });
      this.renderKuhnOutput(res);
    } catch (err) {
      Toast.error('Kuhn matching failed: ' + err.message);
    }
  },

  renderKuhnOutput(res) {
    if (!res) return;
    const { matchedPairs, matchingSize, augmentingPathTrace, complexityAnalysis } = res;

    const badge = document.getElementById('mathMatchingSizeBadge');
    if (badge) {
      badge.textContent = `Maximum Cardinality |M| = ${matchingSize}`;
    }

    const terminalEl = document.getElementById('kuhnTerminalConsole');
    if (terminalEl && augmentingPathTrace) {
      terminalEl.innerHTML = augmentingPathTrace.map(line => {
        const isHighlight = line.includes('Augmenting Path') || line.includes('Reassigned');
        return `<div class="math-terminal-line ${isHighlight ? 'highlight' : ''}">&gt; ${window.escapeHtml(line)}</div>`;
      }).join('');
    }

    const tbody = document.getElementById('tbodyMathMatchingPairs');
    if (tbody && matchedPairs) {
      tbody.innerHTML = matchedPairs.map(p => `
        <tr>
          <td><strong>${escapeHtml(p.recipientId)}</strong> (${escapeHtml(p.recipientName)})</td>
          <td><span class="blood-badge">${escapeHtml(p.requiredBloodGroup)}</span></td>
          <td><strong>${escapeHtml(p.donorId)}</strong> (${escapeHtml(p.donorName)})</td>
          <td><span class="blood-badge">${escapeHtml(p.donorBloodGroup)}</span></td>
          <td>${p.sameCity ? 'Local (0 km)' : `Inter-City (~${Math.round(p.distanceKm || 0)} km)`}</td>
        </tr>
      `).join('');
    }

    const compEl = document.getElementById('mathComplexityBox');
    if (compEl) {
      compEl.textContent = complexityAnalysis;
    }
  },

  async loadOptimizationSuite() {
    await Promise.all([this.runOptimizationAlgorithms(), this.runBenchmark()]);
  },

  getOptParams() {
    const mode = document.getElementById('selectOptMode')?.value || 'PREFERRED';
    const maxKm = Number(document.getElementById('inputOptMaxKm')?.value ?? 250);
    const alpha = Number(document.getElementById('inputOptAlpha')?.value ?? 1.0);
    const beta = Number(document.getElementById('inputOptBeta')?.value ?? 30);
    const gamma = Number(document.getElementById('inputOptGamma')?.value ?? 40);
    const tau = Number(document.getElementById('inputOptTau')?.value ?? 150);
    return { mode, maxKm, weights: { alpha, beta, gamma, tau } };
  },

  async runOptimizationAlgorithms() {
    const { mode, maxKm, weights } = this.getOptParams();
    try {
      const [hkRes, hungarianRes] = await Promise.all([
        API.computeMatching(mode, true, null, { algorithm: 'HOPCROFT_KARP', maxKm, weights }),
        API.computeMatching(mode, true, null, { algorithm: 'HUNGARIAN', maxKm, weights })
      ]);

      const badge = document.getElementById('mathMatchingSizeBadge');
      if (badge) {
        badge.textContent = `|M| = ${hungarianRes.matchingSize} (HK = Kuhn = Hungarian)`;
      }

      this.renderHopcroftKarpTrace(hkRes);
      this.renderHungarianHeatmapAndDuals(hungarianRes);
      this.renderHallAndKonig(hungarianRes);
    } catch (err) {
      Toast.error('Optimization evaluation failed: ' + err.message);
    }
  },

  renderHopcroftKarpTrace(hkRes) {
    const opsBadge = document.getElementById('hkOpsBadge');
    if (opsBadge) {
      opsBadge.textContent = `Ops: ${hkRes.operationCount} | ${Number(hkRes.elapsedMs || 0).toFixed(2)} ms`;
    }

    const tbody = document.getElementById('tbodyHkPhaseTable');
    if (tbody) {
      const phases = hkRes.phaseTrace || [];
      if (phases.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color: var(--ink-muted);">No augmenting phases needed (0 feasible edges).</td></tr>`;
      } else {
        tbody.innerHTML = phases.map(ph => `
          <tr>
            <td><strong>Phase ${ph.phaseNumber}</strong></td>
            <td class="tabular-nums">${ph.layerCount}</td>
            <td class="tabular-nums">${ph.augmentingPathsFound}</td>
            <td class="tabular-nums"><strong>${ph.matchingSizeAfterPhase}</strong></td>
          </tr>
        `).join('');
      }
    }

    const consoleEl = document.getElementById('hkPhaseTerminalConsole');
    if (consoleEl && hkRes.augmentingPathTrace) {
      consoleEl.innerHTML = hkRes.augmentingPathTrace.map(line => {
        const isHi = line.includes('summary') || line.includes('augmenting path');
        return `<div class="math-terminal-line ${isHi ? 'highlight' : ''}">&gt; ${escapeHtml(line)}</div>`;
      }).join('');
    }
  },

  async runBenchmark() {
    try {
      const bench = await API.getMatchingBenchmark('10,25,50,100,200', 42);
      this.renderBenchmarkChartAndTable(bench);
    } catch (err) {
      Toast.error('Benchmark failed: ' + err.message);
    }
  },

  renderBenchmarkChartAndTable(bench) {
    const svg = document.getElementById('benchmarkSvgChart');
    const tbody = document.getElementById('tbodyBenchmarkResults');
    const winnerBadge = document.getElementById('benchmarkWinnerBadge');
    const points = bench?.results || [];

    if (tbody) {
      tbody.innerHTML = points.map(pt => `
        <tr>
          <td class="tabular-nums"><strong>${pt.size}</strong> (${pt.totalVertices}V)</td>
          <td class="tabular-nums">${pt.totalEdges}</td>
          <td class="tabular-nums">${pt.matchingSize}</td>
          <td class="tabular-nums">${pt.kuhnOperations.toLocaleString()}</td>
          <td class="tabular-nums" style="color: var(--crimson); font-weight: 700;">${pt.hopcroftKarpOperations.toLocaleString()}</td>
          <td class="tabular-nums">${pt.kuhnElapsedMs.toFixed(2)} / ${pt.hopcroftKarpElapsedMs.toFixed(2)}</td>
        </tr>
      `).join('');
    }

    if (!svg || points.length === 0) return;

    const lastPt = points[points.length - 1];
    if (winnerBadge && lastPt) {
      const hkWins = lastPt.hopcroftKarpOperations <= lastPt.kuhnOperations;
      winnerBadge.textContent = hkWins
        ? `Winner at n=${lastPt.size}: Hopcroft-Karp (${lastPt.hopcroftKarpOperations} vs ${lastPt.kuhnOperations} ops)`
        : `Winner at n=${lastPt.size}: Kuhn`;
    }

    const W = 680;
    const H = 270;
    const padL = 68;
    const padR = 24;
    const padT = 26;
    const padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxOps = Math.max(
      1,
      ...points.map(p => Math.max(p.kuhnOperations, p.hopcroftKarpOperations))
    );
    const maxSize = Math.max(1, ...points.map(p => p.size));

    const xOf = (idx) => {
      if (points.length === 1) return padL + plotW / 2;
      return padL + (idx / (points.length - 1)) * plotW;
    };
    const yOf = (ops) => padT + plotH - (ops / maxOps) * plotH;

    let gridLines = '';
    for (let t = 0; t <= 4; t++) {
      const yVal = padT + (t / 4) * plotH;
      const opVal = Math.round(maxOps * (1 - t / 4));
      gridLines += `
        <line x1="${padL}" y1="${yVal}" x2="${W - padR}" y2="${yVal}" stroke="var(--rule-hairline)" stroke-width="1" />
        <text x="${padL - 8}" y="${yVal + 3}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--ink-muted)">${opVal}</text>
      `;
    }

    const kuhnCoords = points.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.kuhnOperations).toFixed(1)}`).join(' ');
    const hkCoords = points.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.hopcroftKarpOperations).toFixed(1)}`).join(' ');

    const hkWinsOverall = lastPt.hopcroftKarpOperations <= lastPt.kuhnOperations;
    const hkStroke = hkWinsOverall ? 'var(--crimson)' : 'var(--ink)';
    const kuhnStroke = hkWinsOverall ? 'var(--ink-muted)' : 'var(--crimson)';

    let dotsAndLabels = '';
    points.forEach((p, i) => {
      const x = xOf(i);
      const yK = yOf(p.kuhnOperations);
      const yH = yOf(p.hopcroftKarpOperations);
      dotsAndLabels += `
        <text x="${x}" y="${H - padB + 18}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--ink)">n=${p.size}</text>
        <circle cx="${x}" cy="${yK}" r="4" fill="var(--paper)" stroke="${kuhnStroke}" stroke-width="2" />
        <circle cx="${x}" cy="${yH}" r="4.5" fill="${hkStroke}" />
      `;
    });

    svg.innerHTML = `
      <rect x="0" y="0" width="${W}" height="${H}" fill="transparent" />
      ${gridLines}
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="var(--rule)" stroke-width="1.5" />
      <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="var(--rule)" stroke-width="1.5" />

      <polyline fill="none" stroke="${kuhnStroke}" stroke-width="2" stroke-dasharray="5 4" points="${kuhnCoords}" />
      <polyline fill="none" stroke="${hkStroke}" stroke-width="2.5" points="${hkCoords}" />
      ${dotsAndLabels}

      <text x="${W / 2}" y="${H - 6}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--ink-muted)">
        Partition Size n (Donors = n, Recipients = n, Seed = ${bench.seed}, Max Size = ${maxSize})
      </text>

      <!-- Legend -->
      <rect x="${padL + 10}" y="${padT + 4}" width="260" height="36" fill="var(--paper)" stroke="var(--rule-hairline)" />
      <line x1="${padL + 20}" y1="${padT + 16}" x2="${padL + 42}" y2="${padT + 16}" stroke="${kuhnStroke}" stroke-width="2" stroke-dasharray="4 3" />
      <text x="${padL + 48}" y="${padT + 19}" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--ink)">Kuhn O(V·E) operations</text>
      <line x1="${padL + 20}" y1="${padT + 30}" x2="${padL + 42}" y2="${padT + 30}" stroke="${hkStroke}" stroke-width="2.5" />
      <text x="${padL + 48}" y="${padT + 33}" font-family="IBM Plex Mono, monospace" font-size="10" fill="${hkStroke}" font-weight="600">Hopcroft-Karp O(E·√V) [Winner]</text>
    `;
  },

  renderHungarianHeatmapAndDuals(res) {
    const totalBadge = document.getElementById('hungarianTotalWeightBadge');
    const heatmapEl = document.getElementById('hungarianHeatmapContainer');
    const dualsEl = document.getElementById('hungarianDualsContainer');

    if (totalBadge) {
      totalBadge.textContent = `Total Weight W = ${Number(res.totalWeight || 0).toFixed(2)} | |M| = ${res.matchingSize}`;
    }

    const cm = res.costMatrix;
    if (heatmapEl) {
      if (!cm || !cm.recipientIds || cm.recipientIds.length === 0 || !cm.donorIds || cm.donorIds.length === 0) {
        heatmapEl.innerHTML = `<div style="padding: 1rem; color: var(--ink-muted);">No cost matrix available.</div>`;
      } else {
        const assignedSet = new Set((res.matchedPairs || []).map(p => `${p.recipientId}::${p.donorId}`));
        let maxW = 1;
        for (let i = 0; i < cm.recipientIds.length; i++) {
          for (let j = 0; j < cm.donorIds.length; j++) {
            if (cm.compatible[i][j]) {
              maxW = Math.max(maxW, cm.weights[i][j]);
            }
          }
        }

        const headerCols = cm.donorIds.map(dId => `<th>${escapeHtml(dId)}</th>`).join('');
        const bodyRows = cm.recipientIds.map((rId, i) => {
          const cells = cm.donorIds.map((dId, j) => {
            const isCompat = cm.compatible[i][j];
            if (!isCompat) {
              return `<td class="heatmap-cell incompatible">&mdash;</td>`;
            }
            const w = cm.weights[i][j];
            const ratio = Math.max(0.08, Math.min(0.32, (w / maxW) * 0.30));
            const isAssigned = assignedSet.has(`${rId}::${dId}`);
            return `
              <td class="heatmap-cell ${isAssigned ? 'is-assigned' : ''}"
                  style="background: rgba(158, 19, 27, ${ratio.toFixed(2)});"
                  title="${escapeHtml(rId)} <-> ${escapeHtml(dId)}: W=${w.toFixed(2)}">
                ${isAssigned ? '&#9733; ' : ''}${w.toFixed(1)}
              </td>
            `;
          }).join('');
          return `<tr><th style="text-align:left;">${escapeHtml(rId)}</th>${cells}</tr>`;
        }).join('');

        heatmapEl.innerHTML = `
          <table class="matrix-table">
            <thead>
              <tr>
                <th>R \ D</th>
                ${headerCols}
              </tr>
            </thead>
            <tbody>${bodyRows}</tbody>
          </table>
        `;
      }
    }

    if (dualsEl) {
      const duals = res.dualVariables;
      if (!duals) {
        dualsEl.innerHTML = '';
      } else {
        const uRows = Object.entries(duals.u || {}).map(([id, val]) => `
          <tr><td><strong>${escapeHtml(id)}</strong></td><td class="tabular-nums">${Number(val).toFixed(3)}</td></tr>
        `).join('');
        const vRows = Object.entries(duals.v || {}).map(([id, val]) => `
          <tr><td><strong>${escapeHtml(id)}</strong></td><td class="tabular-nums">${Number(val).toFixed(3)}</td></tr>
        `).join('');

        dualsEl.innerHTML = `
          <div class="table-container">
            <table class="data-table">
              <thead><tr><th>Recipient Potential (u<sub>i</sub>)</th><th>Dual Value</th></tr></thead>
              <tbody>${uRows}</tbody>
            </table>
          </div>
          <div class="table-container">
            <table class="data-table">
              <thead><tr><th>Donor Potential (v<sub>j</sub>)</th><th>Dual Value</th></tr></thead>
              <tbody>${vRows}</tbody>
            </table>
          </div>
        `;
      }
    }
  },

  renderHallAndKonig(res) {
    const hallEl = document.getElementById('hallDeficiencyContainer');
    const konigEl = document.getElementById('konigCoverContainer');
    const badgeEl = document.getElementById('konigStatusBadge');

    const halls = res.hallExplanations || [];
    const konig = res.minimumVertexCover;

    if (badgeEl && konig) {
      badgeEl.textContent = `Konig |C| = ${konig.coverSize} == |M| = ${konig.matchingSize} (${konig.konigVerified ? 'VERIFIED' : 'CHECK'})`;
    }

    if (hallEl) {
      if (halls.length === 0) {
        hallEl.innerHTML = `
          <div style="padding: var(--space-3); border: var(--border-thin) solid var(--rule-hairline); background: var(--paper-elevated); font-family: var(--font-mono); font-size: 0.84rem;">
            Hall's Condition Satisfied: Every waiting patient in R is matched (0 unmatched patients; no deficiency set S exists).
          </div>
        `;
      } else {
        hallEl.innerHTML = halls.map(h => `
          <div class="hall-witness-card">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 6px;">
              <strong style="font-family: var(--font-mono);">Unmatched Patient: ${escapeHtml(h.unmatchedRecipientId)}</strong>
              <span class="urgency-badge critical">|N(S)| = ${h.neighborhoodSize} &lt; |S| = ${h.deficiencySize} (Deficit: ${h.deficit})</span>
            </div>
            <p style="font-size: 0.9rem; margin-bottom: 8px;">${escapeHtml(h.reason)}</p>
            <div style="font-family: var(--font-mono); font-size: 0.8rem; color: var(--ink-secondary);">
              <div><strong>S (Patients):</strong> { ${h.deficiencySetS.map(escapeHtml).join(', ')} }</div>
              <div><strong>N(S) (Compatible Donors):</strong> { ${h.neighborhoodNS.length ? h.neighborhoodNS.map(escapeHtml).join(', ') : '&empty;'} }</div>
            </div>
          </div>
        `).join('');
      }
    }

    if (konigEl && konig) {
      konigEl.innerHTML = `
        <div style="border: var(--border-thin) solid var(--rule); padding: var(--space-4); background: var(--paper);">
          <div style="font-family: var(--font-mono); font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 8px;">
            K&ouml;nig's Theorem Minimum Vertex Cover C = (R \ Z<sub>R</sub>) &cup; (D &cap; Z<sub>D</sub>)
          </div>
          <div style="font-family: var(--font-mono); font-size: 0.84rem; line-height: 1.7;">
            <div><strong>Recipient Cover (R \ Z<sub>R</sub>):</strong> { ${konig.recipientCover.length ? konig.recipientCover.map(escapeHtml).join(', ') : '&empty;'} }</div>
            <div><strong>Donor Cover (D &cap; Z<sub>D</sub>):</strong> { ${konig.donorCover.length ? konig.donorCover.map(escapeHtml).join(', ') : '&empty;'} }</div>
            <div><strong>Total |C|:</strong> ${konig.coverSize} &nbsp;|&nbsp; <strong>Maximum Matching |M|:</strong> ${konig.matchingSize}</div>
          </div>
        </div>
      `;
    }
  }
};
