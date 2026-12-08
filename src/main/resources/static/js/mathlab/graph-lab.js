/**
 * Layer B: Graph Theory Lab Controller
 * Explores bipartite graphs, adjacency structures, and animated BFS/DFS traversal.
 */

window.GraphLabPage = {
  network: null,
  traversalSteps: [],
  currentStepIndex: -1,
  isPlaying: false,
  playbackTimer: null,
  playbackSpeed: 600,

  async load() {
    this.bindEvents();
    await this.renderGraph();
  },

  bindEvents() {
    const runBtn = document.getElementById('btnRunMathTraversal');
    if (runBtn) runBtn.onclick = () => this.runTraversal();

    const modeSelect = document.getElementById('selectMathGraphMode');
    if (modeSelect) modeSelect.onchange = () => this.renderGraph();

    const listTabBtn = document.getElementById('btnTabAdjList');
    const matrixTabBtn = document.getElementById('btnTabAdjMatrix');

    if (listTabBtn) {
      listTabBtn.onclick = () => {
        document.getElementById('mathAdjListContainer').style.display = 'block';
        document.getElementById('mathAdjMatrixContainer').style.display = 'none';
        listTabBtn.classList.add('btn-secondary');
        listTabBtn.classList.remove('btn-outline');
        if (matrixTabBtn) {
          matrixTabBtn.classList.add('btn-outline');
          matrixTabBtn.classList.remove('btn-secondary');
        }
      };
    }

    if (matrixTabBtn) {
      matrixTabBtn.onclick = () => {
        document.getElementById('mathAdjListContainer').style.display = 'none';
        document.getElementById('mathAdjMatrixContainer').style.display = 'block';
        matrixTabBtn.classList.add('btn-secondary');
        matrixTabBtn.classList.remove('btn-outline');
        if (listTabBtn) {
          listTabBtn.classList.add('btn-outline');
          listTabBtn.classList.remove('btn-secondary');
        }
      };
    }

    // Traversal Player Controls
    const btnPlay = document.getElementById('btnPlayerPlay');
    const btnStep = document.getElementById('btnPlayerStep');
    const btnReset = document.getElementById('btnPlayerReset');
    const speedSlider = document.getElementById('sliderPlayerSpeed');

    if (btnPlay) btnPlay.onclick = () => this.togglePlayback();
    if (btnStep) btnStep.onclick = () => this.stepForward();
    if (btnReset) btnReset.onclick = () => this.resetPlayback();
    if (speedSlider) speedSlider.oninput = () => {
      this.playbackSpeed = parseInt(speedSlider.value, 10);
    };
  },

  async renderGraph() {
    const container = document.getElementById('mathGraphNetworkCanvas');
    const mode = document.getElementById('selectMathGraphMode') ? document.getElementById('selectMathGraphMode').value : 'PREFERRED';

    if (!container) return;

    try {
      const graphData = await API.getGraph(mode);

      // Populate Start Node Dropdown
      const startSelect = document.getElementById('selectTraversalStart');
      if (startSelect) {
        startSelect.innerHTML = graphData.nodes.map(n => `
          <option value="${n.id}">${n.id} (${n.group.toUpperCase()}: ${n.bloodGroup}, ${n.city})</option>
        `).join('');
      }

      // Render Adjacency Structures
      this.renderAdjList(graphData.adjacencyList);
      this.renderAdjMatrix(graphData.matrixNodeOrder, graphData.adjacencyMatrix);

      // Vis network data
      const visNodes = [];
      const donors = graphData.nodes.filter(n => n.group === 'donor');
      const recipients = graphData.nodes.filter(n => n.group === 'recipient');

      donors.forEach((d, idx) => {
        visNodes.push({
          id: d.id,
          label: `${d.id}\n${d.bloodGroup}`,
          shape: 'box',
          x: -260,
          y: (idx - donors.length / 2) * 55,
          color: { background: '#261215', border: '#B3333F' },
          font: { color: '#FFFFFF', size: 12, face: 'Montserrat, sans-serif' }
        });
      });

      recipients.forEach((r, idx) => {
        visNodes.push({
          id: r.id,
          label: `${r.id}\n${r.bloodGroup}`,
          shape: 'ellipse',
          x: 260,
          y: (idx - recipients.length / 2) * 55,
          color: { background: '#1A1A1A', border: '#FFFFFF' },
          font: { color: '#FFFFFF', size: 12, face: 'Montserrat, sans-serif' }
        });
      });

      const visEdges = graphData.edges.map(e => ({
        id: e.id,
        from: e.from,
        to: e.to,
        color: { color: e.sameCity ? '#FFFFFF' : 'rgba(255,255,255,0.22)' },
        width: e.sameCity ? 2.2 : 1.0
      }));

      const data = {
        nodes: new vis.DataSet(visNodes),
        edges: new vis.DataSet(visEdges)
      };

      const options = {
        physics: false,
        interaction: { hover: true, navigationButtons: true }
      };

      if (this.network) this.network.destroy();
      this.network = new vis.Network(container, data, options);
    } catch (err) {
      console.error(err);
      Toast.error('Graph build failed: ' + err.message);
    }
  },

  renderAdjList(adj) {
    const container = document.getElementById('mathAdjListContainer');
    if (!container) return;

    let html = '<div style="font-family: var(--font-mono); font-size: 0.85rem; line-height: 1.8;">';
    for (const [node, nbrs] of Object.entries(adj)) {
      html += `
        <div style="border-bottom: 1px solid var(--border-color); padding: 4px 0;">
          <strong style="color: var(--color-math-600);">${node}</strong> &rarr; 
          [ ${nbrs.length > 0 ? nbrs.join(', ') : '∅'} ]
        </div>
      `;
    }
    html += '</div>';
    container.innerHTML = html;
  },

  renderAdjMatrix(nodes, matrix) {
    const container = document.getElementById('mathAdjMatrixContainer');
    if (!container) return;

    let html = '<table class="matrix-table">';
    html += '<thead><tr><th></th>' + nodes.map(n => `<th>${n}</th>`).join('') + '</tr></thead><tbody>';

    for (let i = 0; i < matrix.length; i++) {
      html += `<tr><th>${nodes[i]}</th>`;
      for (let j = 0; j < matrix[i].length; j++) {
        const val = matrix[i][j];
        html += `<td class="${val === 1 ? 'compatible' : 'incompatible'}">${val}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table>';
    container.innerHTML = html;
  },

  async runTraversal() {
    const startNode = document.getElementById('selectTraversalStart').value;
    const type = document.getElementById('selectTraversalType').value;
    const mode = document.getElementById('selectMathGraphMode') ? document.getElementById('selectMathGraphMode').value : 'PREFERRED';

    if (!startNode) return;

    try {
      const res = await API.traverseGraph(startNode, type, mode);
      this.traversalSteps = res.visitOrder || [];
      this.currentStepIndex = -1;

      // Render levels if BFS
      const levelsDiv = document.getElementById('mathTraversalLevels');
      if (levelsDiv) {
        if (res.levels) {
          levelsDiv.innerHTML = `
            <div style="margin-top: 8px;">
              <strong>BFS Distance Level Rings:</strong>
              <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 4px;">
                ${Object.entries(res.levels).map(([n, lvl]) => `
                  <span class="badge" style="background: var(--color-math-50); color: var(--color-math-600);">
                    ${n}: Ring ${lvl}
                  </span>
                `).join('')}
              </div>
            </div>
          `;
        } else {
          levelsDiv.innerHTML = '';
        }
      }

      document.getElementById('mathTraversalExplanation').textContent = res.mathematicalExplanation;
      document.getElementById('traversalPlayerControls').style.display = 'flex';

      this.resetPlayback();
      this.togglePlayback(); // start playing automatically
    } catch (err) {
      Toast.error('Traversal failed: ' + err.message);
    }
  },

  togglePlayback() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  },

  play() {
    if (this.traversalSteps.length === 0) return;
    this.isPlaying = true;
    const playBtn = document.getElementById('btnPlayerPlay');
    if (playBtn) playBtn.textContent = 'Pause';

    this.playbackTimer = setInterval(() => {
      if (this.currentStepIndex < this.traversalSteps.length - 1) {
        this.stepForward();
      } else {
        this.pause();
      }
    }, this.playbackSpeed);
  },

  pause() {
    this.isPlaying = false;
    if (this.playbackTimer) clearInterval(this.playbackTimer);
    const playBtn = document.getElementById('btnPlayerPlay');
    if (playBtn) playBtn.textContent = 'Play';
  },

  stepForward() {
    if (this.currentStepIndex < this.traversalSteps.length - 1) {
      this.currentStepIndex++;
      this.renderActiveStep();
    }
  },

  resetPlayback() {
    this.pause();
    this.currentStepIndex = -1;
    this.renderActiveStep();
  },

  renderActiveStep() {
    const displayEl = document.getElementById('traversalStepChips');
    if (!displayEl) return;

    displayEl.innerHTML = this.traversalSteps.map((nodeId, idx) => {
      const isVisited = idx <= this.currentStepIndex;
      const isCurrent = idx === this.currentStepIndex;
      return `
        <span class="badge ${isCurrent ? 'urgency-badge critical' : (isVisited ? 'badge-primary' : 'badge-outline')}"
              style="padding: 4px 8px; font-family: var(--font-mono); margin: 2px;">
          ${idx + 1}: ${nodeId}
        </span>
      `;
    }).join('');

    // Highlight node on network
    if (this.network && this.currentStepIndex >= 0) {
      const activeNode = this.traversalSteps[this.currentStepIndex];
      this.network.selectNodes([activeNode]);
    }
  }
};
