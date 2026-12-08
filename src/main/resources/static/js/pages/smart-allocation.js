/**
 * Layer A: Smart Allocation Page Controller (Motion-Graphics Centerpiece)
 * Supports Kuhn (default), Hopcroft-Karp, and Weighted Hungarian algorithms,
 * collapsible Priority sliders, and Unweighted vs. Weighted Compare view.
 * Preserves SVG droplet journey animation.
 */

window.SmartAllocationPage = {
  lastResult: null,
  animationInProgress: false,
  animationTimer: null,

  async load() {
    this.bindEvents();
    if (!this.lastResult) {
      await this.runAllocation(false);
    } else {
      this.renderAllocationUI(this.lastResult, false);
    }
  },

  getSelectedOptions() {
    const modeEl = document.getElementById('selectAllocLocationMode');
    const urgEl = document.getElementById('chkAllocPrioritizeUrgency');
    const algoEl = document.getElementById('selectAllocAlgorithm');
    const maxKmEl = document.getElementById('inputAllocMaxKm');

    const mode = modeEl ? modeEl.value : 'PREFERRED';
    const orderByUrgency = urgEl ? urgEl.checked : true;
    const algorithm = algoEl ? algoEl.value : 'KUHN';
    const maxKm = maxKmEl && maxKmEl.value !== '' ? Number(maxKmEl.value) : 250;

    const alpha = Number(document.getElementById('sliderAllocUrgency')?.value ?? 1.0);
    const beta = Number(document.getElementById('sliderAllocScarcity')?.value ?? 30);
    const gamma = Number(document.getElementById('sliderAllocProximity')?.value ?? 40);

    return {
      mode,
      orderByUrgency,
      algorithm,
      maxKm,
      weights: { alpha, beta, gamma, tau: 150 }
    };
  },

  bindEvents() {
    const runBtn = document.getElementById('btnRunSmartAllocation');
    if (runBtn) runBtn.onclick = () => this.runAllocation(true);

    const algoSelect = document.getElementById('selectAllocAlgorithm');
    if (algoSelect) {
      algoSelect.onchange = () => {
        this.syncMathBridgeLink();
        this.runAllocation(true);
      };
    }

    const modeSelect = document.getElementById('selectAllocLocationMode');
    if (modeSelect) modeSelect.onchange = () => this.runAllocation(true);

    const replayBtn = document.getElementById('btnReplayAllocation');
    if (replayBtn) {
      replayBtn.onclick = () => {
        if (this.lastResult) this.playCanvasAnimation(this.lastResult);
      };
    }

    const skipBtn = document.getElementById('btnSkipAllocation');
    if (skipBtn) skipBtn.onclick = () => this.skipAnimation();

    // Priority sliders
    const bindSlider = (sliderId, labelId) => {
      const s = document.getElementById(sliderId);
      const l = document.getElementById(labelId);
      if (s && l) {
        s.oninput = () => { l.textContent = s.value; };
      }
    };
    bindSlider('sliderAllocUrgency', 'valAllocUrgency');
    bindSlider('sliderAllocScarcity', 'valAllocScarcity');
    bindSlider('sliderAllocProximity', 'valAllocProximity');

    const applyWeightedBtn = document.getElementById('btnApplyWeightedPriorities');
    if (applyWeightedBtn) {
      applyWeightedBtn.onclick = () => {
        if (algoSelect) algoSelect.value = 'HUNGARIAN';
        this.syncMathBridgeLink();
        this.runAllocation(true);
      };
    }

    const compareBtn = document.getElementById('btnCompareAllocations');
    if (compareBtn) compareBtn.onclick = () => this.runCompareView();

    const closeCompareBtn = document.getElementById('btnCloseComparePanel');
    if (closeCompareBtn) {
      closeCompareBtn.onclick = () => {
        const panel = document.getElementById('allocComparePanel');
        if (panel) panel.style.display = 'none';
      };
    }

    this.syncMathBridgeLink();
  },

  syncMathBridgeLink() {
    const bridge = document.querySelector('#viewSmartAllocation .math-bridge-link');
    const algo = document.getElementById('selectAllocAlgorithm')?.value || 'KUHN';
    if (bridge) {
      bridge.setAttribute('href', algo === 'KUHN' ? '#math-matching-lab' : '#math-optimization');
    }
  },

  async runAllocation(animate = true) {
    const opts = this.getSelectedOptions();
    const stage = document.getElementById('smartAllocStage');
    if (stage) stage.style.opacity = '0.5';

    try {
      const result = await API.computeMatching(opts.mode, opts.orderByUrgency, null, {
        algorithm: opts.algorithm,
        maxKm: opts.maxKm,
        weights: opts.weights
      });
      this.lastResult = result;
      if (stage) stage.style.opacity = '1';
      this.renderAllocationUI(result, animate);
    } catch (err) {
      if (stage) stage.style.opacity = '1';
      console.error(err);
      Toast.error('Allocation engine encountered an error: ' + err.message);
    }
  },

  async runCompareView() {
    const opts = this.getSelectedOptions();
    const panel = document.getElementById('allocComparePanel');
    const content = document.getElementById('allocCompareContent');
    if (!panel || !content) return;

    panel.style.display = 'block';
    content.innerHTML = `<div class="skeleton" style="height: 120px;"></div>`;

    try {
      const [unweighted, weighted] = await Promise.all([
        API.computeMatching(opts.mode, opts.orderByUrgency, null, {
          algorithm: 'KUHN',
          maxKm: opts.maxKm,
          weights: opts.weights
        }),
        API.computeMatching(opts.mode, opts.orderByUrgency, null, {
          algorithm: 'HUNGARIAN',
          maxKm: opts.maxKm,
          weights: opts.weights
        })
      ]);

      this.renderCompareTable(unweighted, weighted);
    } catch (err) {
      content.innerHTML = `<div style="color: var(--crimson);">Compare failed: ${escapeHtml(err.message)}</div>`;
    }
  },

  renderCompareTable(unweighted, weighted) {
    const content = document.getElementById('allocCompareContent');
    if (!content) return;

    const uMap = new Map((unweighted.matchedPairs || []).map(p => [p.recipientId, p]));
    const wMap = new Map((weighted.matchedPairs || []).map(p => [p.recipientId, p]));
    const allRecipientIds = Array.from(new Set([...uMap.keys(), ...wMap.keys()])).sort();

    let changedCount = 0;
    const rowsHtml = allRecipientIds.map(rId => {
      const uPair = uMap.get(rId);
      const wPair = wMap.get(rId);
      const changed = (uPair?.donorId || null) !== (wPair?.donorId || null);
      if (changed) changedCount++;
      const ref = wPair || uPair;
      return `
        <tr class="${changed ? 'compare-row-changed' : ''}">
          <td>
            <strong>${escapeHtml(ref.recipientId)}</strong> (${escapeHtml(ref.recipientName)})
            <div style="font-size: 0.76rem; color: var(--ink-muted);">${escapeHtml(ref.requiredBloodGroup)} &middot; ${escapeHtml(ref.urgency)}</div>
          </td>
          <td>
            ${uPair ? `<strong>${escapeHtml(uPair.donorId)}</strong> (${escapeHtml(uPair.donorBloodGroup)}, ${Math.round(uPair.distanceKm)} km) &middot; W=${uPair.edgeWeight.toFixed(1)}` : '—'}
          </td>
          <td>
            ${wPair ? `<strong>${escapeHtml(wPair.donorId)}</strong> (${escapeHtml(wPair.donorBloodGroup)}, ${Math.round(wPair.distanceKm)} km) &middot; W=${wPair.edgeWeight.toFixed(1)}` : '—'}
          </td>
          <td style="font-family: var(--font-mono); font-size: 0.78rem;">
            ${changed ? `<span class="urgency-badge critical">CHANGED</span>` : `<span style="color: var(--ink-muted);">SAME</span>`}
          </td>
        </tr>
      `;
    }).join('');

    const uWeight = Number(unweighted.totalWeight || 0);
    const wWeight = Number(weighted.totalWeight || 0);
    const gain = wWeight - uWeight;
    const gainSign = gain >= 0 ? '+' : '';

    content.innerHTML = `
      <div class="compare-strip">
        <div class="compare-strip-cell">
          <div class="ledger-stat-code">01 / Patients Served</div>
          <div style="font-family: var(--font-serif); font-size: 1.5rem;">${unweighted.matchingSize} vs ${weighted.matchingSize}</div>
          <div style="font-family: var(--font-mono); font-size: 0.74rem; color: var(--ink-muted);">Cardinality invariant</div>
        </div>
        <div class="compare-strip-cell">
          <div class="ledger-stat-code">02 / Unweighted (Kuhn)</div>
          <div style="font-family: var(--font-serif); font-size: 1.5rem;">${uWeight.toFixed(2)}</div>
          <div style="font-family: var(--font-mono); font-size: 0.74rem; color: var(--ink-muted);">Total score under weights</div>
        </div>
        <div class="compare-strip-cell">
          <div class="ledger-stat-code">03 / Weighted (Hungarian)</div>
          <div style="font-family: var(--font-serif); font-size: 1.5rem; color: var(--crimson);">${wWeight.toFixed(2)}</div>
          <div style="font-family: var(--font-mono); font-size: 0.74rem; color: var(--ink-muted);">Optimal max-weight</div>
        </div>
        <div class="compare-strip-cell">
          <div class="ledger-stat-code">04 / Weight Gain &amp; Diff</div>
          <div style="font-family: var(--font-serif); font-size: 1.5rem; color: var(--crimson);">${gainSign}${gain.toFixed(2)}</div>
          <div style="font-family: var(--font-mono); font-size: 0.74rem; color: var(--ink-muted);">${changedCount} pair(s) re-assigned</div>
        </div>
      </div>

      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Kuhn (Unweighted)</th>
              <th>Hungarian (Weighted)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || `<tr><td colspan="4" style="text-align:center; padding: 1rem;">No matched patients to compare.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  },

  renderAllocationUI(result, animate) {
    const { matchedPairs, unmatchedRecipients, matchingSize, totalRecipientsConsidered, augmentingPathTrace } = result;

    const hasReassignment = augmentingPathTrace && augmentingPathTrace.some(t => t.includes('Augmenting Path') || t.includes('Reassigned'));

    document.getElementById('allocCountMatched').textContent = `${matchingSize} of ${totalRecipientsConsidered}`;
    document.getElementById('allocCountDonorsUsed').textContent = `${matchingSize} donors assigned`;
    document.getElementById('allocCountWaiting').textContent = `${unmatchedRecipients.length} patient${unmatchedRecipients.length !== 1 ? 's' : ''} waiting`;

    if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.playCanvasAnimation(result, hasReassignment);
    } else {
      this.renderCanvasStatic(result);
    }

    const tbody = document.getElementById('tbodyMatchedAllocations');
    if (tbody) {
      if (matchedPairs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 2rem; color: var(--text-muted);">No donors could be matched under current settings.</td></tr>`;
      } else {
        tbody.innerHTML = matchedPairs.map(p => `
          <tr>
            <td>
              <strong>${escapeHtml(p.recipientName)}</strong>
              <div style="font-size: 0.78rem; color: var(--text-muted);">ID: ${escapeHtml(p.recipientId)} &bull; ${escapeHtml(p.recipientCity)}</div>
            </td>
            <td><span class="blood-badge">${escapeHtml(p.requiredBloodGroup)}</span></td>
            <td><span class="urgency-badge ${p.urgency.toLowerCase()}">${escapeHtml(p.urgency)}</span></td>
            <td>
              <strong>${escapeHtml(p.donorName)}</strong>
              <div style="font-size: 0.78rem; color: var(--text-muted);">ID: ${escapeHtml(p.donorId)} &bull; ${escapeHtml(p.donorCity)}</div>
            </td>
            <td><span class="blood-badge">${escapeHtml(p.donorBloodGroup)}</span></td>
            <td>
              <span class="badge">
                ${p.sameCity ? 'Local (0 km)' : `Transit (~${Math.round(p.distanceKm || 0)} km)`}
              </span>
            </td>
            <td style="font-family: var(--font-mono); font-size: 0.82rem;">
              <strong>${Number(p.edgeWeight || 0).toFixed(1)}</strong>
              <div style="font-size: 0.72rem; color: var(--ink-muted);">U:${Number(p.urgencyComponent || 0).toFixed(0)} S:${Number(p.scarcityComponent || 0).toFixed(0)} P:${Number(p.proximityComponent || 0).toFixed(0)}</div>
            </td>
          </tr>
        `).join('');
      }
    }

    const unmatchedDiv = document.getElementById('allocUnmatchedPatientsList');
    if (unmatchedDiv) {
      if (unmatchedRecipients.length === 0) {
        unmatchedDiv.innerHTML = `<div style="font-weight:600; padding: var(--space-3) 0;">All waiting patients have been successfully assigned a compatible donor.</div>`;
      } else {
        const hallList = result.hallExplanations || [];
        const hallByRec = new Map(hallList.map(h => [h.unmatchedRecipientId, h]));
        unmatchedDiv.innerHTML = unmatchedRecipients.map(r => {
          const hall = hallByRec.get(r.recipientId);
          return `
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border-color); font-size: 0.88rem; flex-wrap: wrap;">
              <div>
                <strong>${escapeHtml(r.name)}</strong> (${escapeHtml(r.recipientId)}) &bull; Needs <span class="blood-badge" style="font-size:0.75rem; padding: 2px 6px;">${escapeHtml(r.requiredBloodGroup)}</span>
                ${hall ? `<div style="font-size: 0.78rem; color: var(--ink-muted); margin-top: 4px;">${escapeHtml(hall.reason)}</div>` : ''}
              </div>
              <span class="urgency-badge ${r.urgency.toLowerCase()}">${escapeHtml(r.urgency)}</span>
            </div>
          `;
        }).join('');
      }
    }
  },

  playCanvasAnimation(result, hasReassignment = false) {
    const canvas = document.getElementById('smartAllocSvgCanvas');
    const alertBox = document.getElementById('rerouteAlertBox');
    if (!canvas) return;

    this.animationInProgress = true;
    canvas.innerHTML = '';

    if (alertBox) {
      alertBox.classList.remove('active');
    }

    const { matchedPairs } = result;
    const width = canvas.clientWidth || 800;
    const height = 440;
    canvas.setAttribute('viewBox', `0 0 ${width} ${height}`);

    const leftX = 140;
    const rightX = width - 140;
    const total = matchedPairs.length;
    const spacing = total > 0 ? (height - 80) / Math.max(total, 1) : 40;

    let svgContent = '';

    matchedPairs.forEach((p, idx) => {
      const y = 50 + idx * spacing;
      svgContent += `
        <g class="alloc-node" transform="translate(${leftX}, ${y})">
          <rect x="-80" y="-18" width="100" height="36" rx="2" fill="var(--bg-surface)" stroke="var(--rule)" stroke-width="1.5" />
          <text x="-30" y="5" fill="var(--text-main)" font-size="12" font-weight="700" text-anchor="middle">${escapeHtml(p.donorId)} (${escapeHtml(p.donorBloodGroup)})</text>
        </g>
      `;

      svgContent += `
        <g class="alloc-node" transform="translate(${rightX}, ${y})">
          <rect x="-20" y="-18" width="100" height="36" rx="2" fill="var(--bg-surface)" stroke="var(--rule)" stroke-width="1.5" />
          <text x="30" y="5" fill="var(--text-main)" font-size="12" font-weight="700" text-anchor="middle">${escapeHtml(p.recipientId)} (${escapeHtml(p.requiredBloodGroup)})</text>
        </g>
      `;

      svgContent += `
        <path id="allocPath_${idx}" d="M ${leftX + 20} ${y} C ${leftX + 160} ${y}, ${rightX - 160} ${y}, ${rightX - 20} ${y}"
              fill="none" stroke="var(--rule-hairline)" stroke-width="2" stroke-dasharray="4 4" />
      `;
    });

    canvas.innerHTML = svgContent;

    let delay = 200;
    matchedPairs.forEach((p, idx) => {
      setTimeout(() => {
        if (!this.animationInProgress) return;
        const pathEl = document.getElementById(`allocPath_${idx}`);
        if (pathEl) {
          pathEl.setAttribute('stroke', '#FFFFFF');
          pathEl.setAttribute('stroke-width', '2.5');
          pathEl.removeAttribute('stroke-dasharray');

          const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          circle.setAttribute('r', '5');
          circle.setAttribute('fill', '#B3333F');

          const animMotion = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
          animMotion.setAttribute('dur', '0.8s');
          animMotion.setAttribute('repeatCount', '1');
          animMotion.setAttribute('fill', 'freeze');

          const mpath = document.createElementNS('http://www.w3.org/2000/svg', 'mpath');
          mpath.setAttributeNS('http://www.w3.org/1999/xlink', 'href', `#allocPath_${idx}`);

          animMotion.appendChild(mpath);
          circle.appendChild(animMotion);
          canvas.appendChild(circle);
        }
      }, delay);
      delay += 250;
    });

    if (hasReassignment) {
      setTimeout(() => {
        if (alertBox) alertBox.classList.add('active');
      }, delay - 100);
    }

    this.animationTimer = setTimeout(() => {
      this.animationInProgress = false;
    }, delay + 800);
  },

  renderCanvasStatic(result) {
    const canvas = document.getElementById('smartAllocSvgCanvas');
    if (!canvas) return;

    const { matchedPairs } = result;
    const width = canvas.clientWidth || 800;
    const height = 440;
    canvas.setAttribute('viewBox', `0 0 ${width} ${height}`);

    const leftX = 140;
    const rightX = width - 140;
    const total = matchedPairs.length;
    const spacing = total > 0 ? (height - 80) / Math.max(total, 1) : 40;

    let svgContent = '';
    matchedPairs.forEach((p, idx) => {
      const y = 50 + idx * spacing;
      svgContent += `
        <g transform="translate(${leftX}, ${y})">
          <rect x="-80" y="-18" width="100" height="36" rx="2" fill="var(--bg-surface)" stroke="var(--rule)" stroke-width="1.5" />
          <text x="-30" y="5" fill="var(--text-main)" font-size="12" font-weight="700" text-anchor="middle">${escapeHtml(p.donorId)} (${escapeHtml(p.donorBloodGroup)})</text>
        </g>
        <g transform="translate(${rightX}, ${y})">
          <rect x="-20" y="-18" width="100" height="36" rx="2" fill="var(--bg-surface)" stroke="var(--rule)" stroke-width="1.5" />
          <text x="30" y="5" fill="var(--text-main)" font-size="12" font-weight="700" text-anchor="middle">${escapeHtml(p.recipientId)} (${escapeHtml(p.requiredBloodGroup)})</text>
        </g>
        <path d="M ${leftX + 20} ${y} C ${leftX + 160} ${y}, ${rightX - 160} ${y}, ${rightX - 20} ${y}"
              fill="none" stroke="#FFFFFF" stroke-width="2.5" />
      `;
    });

    canvas.innerHTML = svgContent;
  },

  skipAnimation() {
    this.animationInProgress = false;
    if (this.animationTimer) clearTimeout(this.animationTimer);
    if (this.lastResult) this.renderCanvasStatic(this.lastResult);
    const alertBox = document.getElementById('rerouteAlertBox');
    if (alertBox) alertBox.classList.remove('active');
  }
};
