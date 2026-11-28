/**
 * API Client & Toast Notification Utility for Blood Donation Matching System
 */

window.escapeHtml = function(text) {
  if (text === null || text === undefined) return '';
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
};
function escapeHtml(text) {
  return window.escapeHtml(text);
}

window.API = {
  baseUrl: '/api',

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options.headers
    };

    try {
      const response = await fetch(url, { ...options, headers });
      if (response.status === 204) {
        return null;
      }
      const data = await response.json();
      if (!response.ok) {
        const errorMsg = data.message || `Error ${response.status}: ${data.error || 'Request failed'}`;
        const errorDetails = data.details ? data.details.join('; ') : '';
        throw new Error(errorDetails ? `${errorMsg} (${errorDetails})` : errorMsg);
      }
      return data;
    } catch (err) {
      console.error(`API Call failed [${endpoint}]:`, err);
      throw err;
    }
  },

  // Stats
  getStats() {
    return this.request('/stats');
  },

  // Donors
  getDonors(params = {}) {
    const q = new URLSearchParams();
    if (params.query) q.append('query', params.query);
    if (params.bloodGroup) q.append('bloodGroup', params.bloodGroup);
    if (params.city) q.append('city', params.city);
    if (params.available !== undefined && params.available !== '') q.append('available', params.available);
    const qs = q.toString() ? `?${q.toString()}` : '';
    return this.request(`/donors${qs}`);
  },

  getDonorById(id) {
    return this.request(`/donors/${id}`);
  },

  createDonor(donorData) {
    return this.request('/donors', {
      method: 'POST',
      body: JSON.stringify(donorData)
    });
  },

  updateDonor(id, donorData) {
    return this.request(`/donors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(donorData)
    });
  },

  updateDonorAvailability(id, available) {
    return this.request(`/donors/${id}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ available })
    });
  },

  deleteDonor(id) {
    return this.request(`/donors/${id}`, {
      method: 'DELETE'
    });
  },

  // Recipients
  getRecipients(params = {}) {
    const q = new URLSearchParams();
    if (params.query) q.append('query', params.query);
    if (params.bloodGroup) q.append('bloodGroup', params.bloodGroup);
    if (params.city) q.append('city', params.city);
    if (params.urgency) q.append('urgency', params.urgency);
    const qs = q.toString() ? `?${q.toString()}` : '';
    return this.request(`/recipients${qs}`);
  },

  getRecipientById(id) {
    return this.request(`/recipients/${id}`);
  },

  createRecipient(recipientData) {
    return this.request('/recipients', {
      method: 'POST',
      body: JSON.stringify(recipientData)
    });
  },

  updateRecipient(id, recipientData) {
    return this.request(`/recipients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(recipientData)
    });
  },

  deleteRecipient(id) {
    return this.request(`/recipients/${id}`, {
      method: 'DELETE'
    });
  },

  getCompatibleDonors(id, mode = 'PREFERRED') {
    return this.request(`/recipients/${id}/compatible-donors?mode=${mode}`);
  },

  // Set Theory
  executeSetOperation(body) {
    return this.request('/sets/operate', {
      method: 'POST',
      body: JSON.stringify(body)
    });
  },

  getAcademicDemoSet() {
    return this.request('/sets/academic-demo');
  },

  // Graph Theory
  getGraph(mode = 'PREFERRED') {
    return this.request(`/graph?mode=${mode}`);
  },

  traverseGraph(startNode, type = 'BFS', mode = 'PREFERRED') {
    return this.request(`/graph/traverse?start=${encodeURIComponent(startNode)}&type=${type}&mode=${mode}`);
  },

  // Matching (Kuhn)
  computeMatching(mode = 'PREFERRED', orderByUrgency = true, recipientIds = null) {
    return this.request('/matching', {
      method: 'POST',
      body: JSON.stringify({ mode, orderByUrgency, recipientIds })
    });
  }
};
