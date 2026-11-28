/**
 * Layer A: Smart Allocation Page Controller (Motion-Graphics Centerpiece)
 * Assigns best donor to every patient with zero double-booking.
 * Features an animated allocation canvas with traveling glowing droplets,
 * re-routing notifications, replay/skip controls, and a math bridge deep-link.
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

  bindEvents() {
    const runBtn = document.getElementById('btnRunSmartAllocation');
    if (runBtn) {
      runBtn.onclick = () => this.runAllocation(true);
    }

    const replayBtn = document.getElementById('btnReplayAllocation');
    if (replayBtn) {
      replayBtn.onclick = () => {
        if (this.lastResult) this.playCanvasAnimation(this.lastResult);
      };
    }

    const skipBtn = document.getElementById('btnSkipAllocation');
    if (skipBtn) {
      skipBtn.onclick = () => this.skipAnimation();
    }
  },

  async runAllocation(animate = true) {
    const mode = document.getElementById('selectAllocLocationMode') ? document.getElementById('selectAllocLocationMode').value : 'PREFERRED';
    const urgency = document.getElementById('chkAllocPrioritizeUrgency') ? document.getElementById('chkAllocPrioritizeUrgency').checked : true;
    const stage = document.getElementById('smartAllocStage');

    if (stage) {
      stage.style.opacity = '0.5';
    }

    try {
      const result = await API.computeMatching(mode, urgency);
      this.lastResult = result;
      if (stage) stage.style.opacity = '1';

      this.renderAllocationUI(result, animate);
    } catch (err) {
      console.error(err);
      Toast.error('Allocation engine encountered an error: ' + err.message);
    }
  },

  renderAllocationUI(result, animate) {
    const { matchedPairs, unmatchedRecipients, unmatchedDonors, matchingSize, totalRecipientsConsidered, augmentingPathTrace } = result;

    // Check if any match reassignment happened in Kuhn's trace
    const hasReassignment = augmentingPathTrace && augmentingPathTrace.some(t => t.includes('Augmenting Path') || t.includes('Reassigned'));

    // Update Counter Summary
    document.getElementById('allocCountMatched').textContent = `${matchingSize} of ${totalRecipientsConsidered}`;
    document.getElementById('allocCountDonorsUsed').textContent = `${matchingSize} donors assigned`;
    document.getElementById('allocCountWaiting').textContent = `${unmatchedRecipients.length} patient${unmatchedRecipients.length !== 1 ? 's' : ''} waiting`;

    // Render Canvas Animation
    if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.playCanvasAnimation(result, hasReassignment);
    } else {
      this.renderCanvasStatic(result);
    }

    // Render Matched Pairs Table
    const tbody = document.getElementById('tbodyMatchedAllocations');
    if (tbody) {
      if (matchedPairs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 2rem; color: var(--text-muted);">No donors could be matched under current settings.</td></tr>`;
      } else {
        tbody.innerHTML = matchedPairs.map(p => `
          <tr style="background: rgba(16, 185, 129, 0.04);">
            <td>
              <strong>${escapeHtml(p.recipientName)}</strong>
              <div style="font-size: 0.78rem; color: var(--text-muted);">ID: ${p.recipientId} &bull; ${escapeHtml(p.recipientCity)}</div>
            </td>
            <td><span class="blood-badge">${p.requiredBloodGroup}</span></td>
            <td><span class="urgency-badge ${p.urgency.toLowerCase()}">${p.urgency}</span></td>
            <td>
              <strong>${escapeHtml(p.donorName)}</strong>
              <div style="font-size: 0.78rem; color: var(--text-muted);">ID: ${p.donorId} &bull; ${escapeHtml(p.donorCity)}</div>
            </td>
            <td><span class="blood-badge" style="background: var(--color-primary-50);">${p.donorBloodGroup}</span></td>
            <td>
              <span class="badge" style="background: ${p.sameCity ? 'var(--color-success-50)' : 'var(--color-warning-50)'}; color: ${p.sameCity ? 'var(--color-success-600)' : 'var(--color-warning-600)'}; font-size: 0.8rem; font-weight: 700; padding: 4px 8px; border-radius: 4px;">
                ${p.sameCity ? '📍 Local' : '✈️ Inter-City Transit'}
              </span>
            </td>
          </tr>
        `).join('');
      }
    }

    // Render Unmatched Diagnostics
    const unmatchedDiv = document.getElementById('allocUnmatchedPatientsList');
    if (unmatchedDiv) {
      if (unmatchedRecipients.length === 0) {
        unmatchedDiv.innerHTML = `<div style="color: var(--color-success-600); font-weight:600; padding: var(--space-3) 0;">✅ All waiting patients have been successfully assigned a compatible donor!</div>`;
      } else {
        unmatchedDiv.innerHTML = unmatchedRecipients.map(r => `
          <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid var(--border-color); font-size: 0.88rem;">
            <div>
              <strong>${escapeHtml(r.name)}</strong> (${r.recipientId}) &bull; Needs <span class="blood-badge" style="font-size:0.75rem; padding: 2px 6px;">${r.requiredBloodGroup}</span>
            </div>
            <span class="urgency-badge ${r.urgency.toLowerCase()}">${r.urgency}</span>
          </div>
        `).join('');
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

    // Draw Donor & Patient nodes
    matchedPairs.forEach((p, idx) => {
      const y = 50 + idx * spacing;
      // Donor Node (Left)
      svgContent += `
        <g class="alloc-node" transform="translate(${leftX}, ${y})">
          <rect x="-80" y="-18" width="100" height="36" rx="8" fill="var(--bg-surface)" stroke="var(--color-primary-400)" stroke-width="1.5" />
          <text x="-30" y="5" fill="var(--text-main)" font-size="12" font-weight="700" text-anchor="middle">${p.donorId} (${p.donorBloodGroup})</text>
        </g>
      `;

      // Patient Node (Right)
      svgContent += `
        <g class="alloc-node" transform="translate(${rightX}, ${y})">
          <rect x="-20" y="-18" width="100" height="36" rx="8" fill="var(--bg-surface)" stroke="var(--color-info-500)" stroke-width="1.5" />
          <text x="30" y="5" fill="var(--text-main)" font-size="12" font-weight="700" text-anchor="middle">${p.recipientId} (${p.requiredBloodGroup})</text>
        </g>
      `;

      // Connecting Path
      svgContent += `
        <path id="allocPath_${idx}" d="M ${leftX + 20} ${y} C ${leftX + 160} ${y}, ${rightX - 160} ${y}, ${rightX - 20} ${y}"
              fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="4 4" />
      `;
    });

    canvas.innerHTML = svgContent;

    // Animate glowing droplets along paths sequentially
    let delay = 200;
    matchedPairs.forEach((p, idx) => {
      setTimeout(() => {
        if (!this.animationInProgress) return;
        const pathEl = document.getElementById(`allocPath_${idx}`);
        if (pathEl) {
          pathEl.setAttribute('stroke', '#10b981');
          pathEl.setAttribute('stroke-width', '3');
          pathEl.removeAttribute('stroke-dasharray');

          // Add traveling pulse circle
          const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          circle.setAttribute('r', '6');
          circle.setAttribute('fill', '#10b981');
          circle.setAttribute('filter', 'drop-shadow(0 0 6px #10b981)');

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

    // If a reassignment occurred, trigger the friendly alert
    if (hasReassignment) {
      setTimeout(() => {
        if (alertBox) {
          alertBox.classList.add('active');
        }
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
          <rect x="-80" y="-18" width="100" height="36" rx="8" fill="var(--bg-surface)" stroke="var(--color-primary-500)" stroke-width="1.5" />
          <text x="-30" y="5" fill="var(--text-main)" font-size="12" font-weight="700" text-anchor="middle">${p.donorId} (${p.donorBloodGroup})</text>
        </g>
        <g transform="translate(${rightX}, ${y})">
          <rect x="-20" y="-18" width="100" height="36" rx="8" fill="var(--bg-surface)" stroke="var(--color-info-500)" stroke-width="1.5" />
          <text x="30" y="5" fill="var(--text-main)" font-size="12" font-weight="700" text-anchor="middle">${p.recipientId} (${p.requiredBloodGroup})</text>
        </g>
        <path d="M ${leftX + 20} ${y} C ${leftX + 160} ${y}, ${rightX - 160} ${y}, ${rightX - 20} ${y}"
              fill="none" stroke="#10b981" stroke-width="3" />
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
