import { api } from './client';

export const groupsApi = {
  getMyGroup: (courseId) => api.get(`/api/courses/${courseId}/groups/mine`),
  listByCourse: (courseId) => api.get(`/api/courses/${courseId}/groups`),
  create: (courseId, data) => api.post(`/api/courses/${courseId}/groups`, data),
  addMember: (groupId, identifier) => api.post(`/api/groups/${groupId}/members`, { identifier }),
  removeMember: (groupId, studentId) => api.delete(`/api/groups/${groupId}/members/${studentId}`),
  transferLeader: (groupId, studentId) => api.patch(`/api/groups/${groupId}/leader`, { studentId }),
};

export default groupsApi;
