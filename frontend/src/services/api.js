import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Ministers API
export const ministersApi = {
  getAll: (params) => apiClient.get('/ministers', { params }),
  getById: (id) => apiClient.get(`/ministers/${id}`),
  create: (data) => apiClient.post('/ministers', data),
  research: (names, speechText = null, speechUrl = null) => {
    // Handle both single name and array of names
    if (Array.isArray(names)) {
      return apiClient.post('/ministers/research', { names });
    } else {
      return apiClient.post('/ministers/research', { name: names, speechText, speechUrl });
    }
  },
  delete: (id) => apiClient.delete(`/ministers/${id}`),
};

// Tags API
export const tagsApi = {
  getAll: () => apiClient.get('/tags'),
  create: (data) => apiClient.post('/tags', data),
  assign: (tagId) => apiClient.post(`/tags/${tagId}/assign`),
};

// Search API
export const searchApi = {
  byTags: (tags, matchAll = false) => apiClient.post('/search/tags', { tags, matchAll }),
  byName: (name) => apiClient.post('/search/names', { name }),
  semantic: (query) => apiClient.post('/search/semantic', { query }),
  naturalLanguage: (query) => apiClient.post('/search/natural-language', { query }),
};

// Charts API
export const chartsApi = {
  getDistribution: (tagIds) => apiClient.post('/charts/distribution', { tagIds }),
  getAxis: (xAxis, yAxis) => apiClient.post('/charts/axis', { xAxis, yAxis }),
};

// Jobs API
export const jobsApi = {
  // Create research job(s)
  createResearch: (name, names, speechText, speechUrl, sessionId) => {
    if (names && Array.isArray(names)) {
      return apiClient.post('/jobs/research', { names, sessionId });
    } else {
      return apiClient.post('/jobs/research', { name, speechText, speechUrl, sessionId });
    }
  },

  // Get active jobs for a session
  getActive: (sessionId) => apiClient.get('/jobs', { params: { sessionId } }),

  // Get job status by ID
  getStatus: (jobId) => apiClient.get(`/jobs/${jobId}`),

  // Get jobs by batch ID
  getBatch: (batchId) => apiClient.get(`/jobs/batch/${batchId}`),

  // Cancel a job
  cancel: (jobId) => apiClient.post(`/jobs/${jobId}/cancel`),

  // Retry a failed job
  retry: (jobId) => apiClient.post(`/jobs/${jobId}/retry`),

  // Get SSE stream URL
  getStreamUrl: (sessionId) => {
    const baseUrl = API_BASE_URL.replace('/api', '');
    return `${baseUrl}/api/jobs/stream${sessionId ? `?sessionId=${sessionId}` : ''}`;
  },
};

export default apiClient;
