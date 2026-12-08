/**
 * Layer A: Network Map Page Controller
 * Human-language bipartite network visualization using vis-network.
 * Donors on left, patients on right, lines showing potential assistance.
 */

window.NetworkMapPage = {
  network: null,

  async load() {
    this.bindEvents();
    await this.renderMap();
  },

  bindEvents() {
    const modeSelect = document.getElementById('selectNetworkMapMode');
    if (modeSelect) {
      modeSelect.onchange = () => this.renderMap();
    }
  },

  async renderMap() {
    const container = document.getElementById('networkMapCanvas');
    const summaryEl = document.getElementById('networkMapSummary');
    if (!container) return;

    const mode = document.getElementById('selectNetworkMapMode') ? document.getElementById('selectNetworkMapMode').value : 'PREFERRED';

    if (summaryEl) summaryEl.textContent = 'Loading connections...';

    try {
      const graphData = await API.getGraph(mode);
      if (summaryEl) {
        summaryEl.textContent = `${graphData.totalDonors} Donors &bull; ${graphData.totalRecipients} Patients &bull; ${graphData.totalEdges} Potential Connections`;
      }

      const visNodes = [];
      const donors = graphData.nodes.filter(n => n.group === 'donor');
      const recipients = graphData.nodes.filter(n => n.group === 'recipient');

      donors.forEach((d, idx) => {
        visNodes.push({
          id: d.id,
          label: `${d.id}\n${d.bloodGroup}`,
          title: `<b>${d.id}</b> (Donor)<br>Blood: ${d.bloodGroup}<br>City: ${d.city}<br>${d.extra}`,
          shape: 'box',
          x: -280,
          y: (idx - donors.length / 2) * 55,
          color: {
            background: '#261215',
            border: '#B3333F',
            highlight: { background: '#B3333F', border: '#FFFFFF' }
          },
          font: { color: '#FFFFFF', size: 13, face: 'Montserrat, sans-serif' }
        });
      });

      recipients.forEach((r, idx) => {
        visNodes.push({
          id: r.id,
          label: `${r.id}\n${r.bloodGroup}`,
          title: `<b>${r.id}</b> (Patient)<br>Blood Needed: ${r.bloodGroup}<br>City: ${r.city}<br>${r.extra}`,
          shape: 'ellipse',
          x: 280,
          y: (idx - recipients.length / 2) * 55,
          color: {
            background: '#1A1A1A',
            border: '#FFFFFF',
            highlight: { background: '#FFFFFF', border: '#FFFFFF' }
          },
          font: { color: '#FFFFFF', size: 13, face: 'Montserrat, sans-serif' }
        });
      });

      const visEdges = graphData.edges.map(e => ({
        id: e.id,
        from: e.from,
        to: e.to,
        color: { color: e.sameCity ? '#FFFFFF' : 'rgba(255,255,255,0.22)', highlight: '#B3333F' },
        width: e.sameCity ? 2.2 : 1.0,
        dashes: !e.sameCity
      }));

      const data = {
        nodes: new vis.DataSet(visNodes),
        edges: new vis.DataSet(visEdges)
      };

      const options = {
        physics: false,
        interaction: {
          hover: true,
          navigationButtons: true,
          zoomView: true
        }
      };

      if (this.network) this.network.destroy();
      this.network = new vis.Network(container, data, options);

      // Node click handler
      this.network.on('click', (params) => {
        if (params.nodes.length > 0) {
          const selectedId = params.nodes[0];
          const neighbors = graphData.adjacencyList[selectedId] || [];
          Toast.info(`Selected ${selectedId}: Connected to [${neighbors.join(', ') || 'None'}]`);
        }
      });
    } catch (err) {
      console.error(err);
      Toast.error('Could not load network map: ' + err.message);
    }
  }
};
