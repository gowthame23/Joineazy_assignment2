import { api } from './client';

export const assignmentsApi = {
  listByCourse: (courseId) => api.get(`/api/courses/${courseId}/assignments`),
  create: (courseId, data) => api.post(`/api/courses/${courseId}/assignments`, data),
  get: (id) => api.get(`/api/assignments/${id}`),
  update: (id, data) => api.patch(`/api/assignments/${id}`, data),
  delete: (id) => api.delete(`/api/assignments/${id}`),
  getSubmissions: (id, params = {}) => {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.q) query.set('q', params.q);
    const qs = query.toString();
    return api.get(`/api/assignments/${id}/submissions${qs ? `?${qs}` : ''}`);
  },
  submit: (id) => api.post(`/api/assignments/${id}/submit`, {}),
  acknowledge: (id) => api.post(`/api/assignments/${id}/acknowledge`, {}),
  undoSubmit: (id) => api.delete(`/api/assignments/${id}/submit`),
};

export default assignmentsApi;
