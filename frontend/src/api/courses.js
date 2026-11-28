import { api } from './client';

export const coursesApi = {
  list: () => api.get('/api/courses'),
  get: (id) => api.get(`/api/courses/${id}`),
  create: (data) => api.post('/api/courses', data),
  update: (id, data) => api.patch(`/api/courses/${id}`, data),
  delete: (id) => api.delete(`/api/courses/${id}`),
  getStudents: (courseId) => api.get(`/api/courses/${courseId}/students`),
  enrollStudents: (courseId, identifiers) => api.post(`/api/courses/${courseId}/enroll`, { identifiers }),
  removeStudent: (courseId, studentId) => api.delete(`/api/courses/${courseId}/students/${studentId}`),
  getAnalytics: (courseId) => api.get(`/api/courses/${courseId}/analytics`),
};

export default coursesApi;
