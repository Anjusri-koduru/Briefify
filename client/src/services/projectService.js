import { api } from './api.js';

export const projectService = {
  async getDashboardStats() {
    const { data } = await api.get('/projects/dashboard/stats');
    return data.data;
  },
  async getProjects(params = {}) {
    const { data } = await api.get('/projects', { params });
    return data.data;
  },
  async getProjectById(id) {
    const { data } = await api.get(`/projects/${id}`);
    return data.data.project;
  },
  async createProject(payload) {
    const { data } = await api.post('/projects', payload);
    return data.data.project;
  },
  async updateProject(id, payload) {
    const { data } = await api.put(`/projects/${id}`, payload);
    return data.data.project;
  },
  async deleteProject(id) {
    const { data } = await api.delete(`/projects/${id}`);
    return data.data;
  },
  async analyzeProject(projectId) {
    const { data } = await api.post(`/analysis/${projectId}`, {}, { timeout: 60000 });
    return data.data;
  },
  async getQuestions(projectId) {
    const { data } = await api.get(`/projects/${projectId}/questions`);
    return data.data;
  },
  async createQuestion(projectId, payload) {
    const { data } = await api.post(`/projects/${projectId}/questions`, payload);
    return data.data;
  },
  async updateQuestion(projectId, questionId, payload) {
    const { data } = await api.put(`/projects/${projectId}/questions/${questionId}`, payload);
    return data.data;
  },
  async deleteQuestion(projectId, questionId) {
    const { data } = await api.delete(`/projects/${projectId}/questions/${questionId}`);
    return data.data;
  },
  async createAnswer(projectId, payload) {
    const { data } = await api.post(`/projects/${projectId}/answers`, payload);
    return data.data;
  },
  async updateAnswer(projectId, answerId, payload) {
    const { data } = await api.put(`/projects/${projectId}/answers/${answerId}`, payload);
    return data.data;
  },
  async getBrief(projectId) {
    const { data } = await api.get(`/projects/${projectId}/brief`);
    return data.data;
  },
  async updateBrief(projectId, payload) {
    const { data } = await api.put(`/projects/${projectId}/brief`, payload);
    return data.data;
  },
  async approveBrief(projectId, payload) {
    const { data } = await api.post(`/projects/${projectId}/approve`, payload);
    return data.data.project;
  },
  async updateDeliverables(projectId, deliverables) {
    const { data } = await api.put(`/projects/${projectId}/deliverables`, { deliverables });
    return data.data;
  },
  async getRevisions(projectId) {
    const { data } = await api.get(`/projects/${projectId}/revisions`);
    return data.data;
  },
  async createRevision(projectId, note = '') {
    const { data } = await api.post(`/projects/${projectId}/revisions`, { note });
    return data.data.revision;
  },
  async markPdfExported(projectId) {
    const { data } = await api.post(`/projects/${projectId}/pdf-exported`);
    return data.data;
  },

  // Round 3 — Feature 1: Client Collaboration Portal (Owner)
  async getShareSettings(projectId) {
    const { data } = await api.get(`/projects/${projectId}/share`);
    return data.data;
  },
  async createShareLink(projectId, payload) {
    const { data } = await api.post(`/projects/${projectId}/share`, payload);
    return data.data;
  },
  async revokeShareLink(projectId) {
    const { data } = await api.delete(`/projects/${projectId}/share`);
    return data.data;
  },
  async markNotificationsRead(projectId) {
    const { data } = await api.put(`/projects/${projectId}/notifications/read`);
    return data.data;
  },
  async reviewClientAnswer(projectId, answerId) {
    const { data } = await api.put(`/projects/${projectId}/answers/${answerId}/review`);
    return data.data;
  },

  // Round 3 — Feature 1: Client Portal (Public token-scoped)
  async getClientPortal(token) {
    const { data } = await api.get(`/client-portal/${encodeURIComponent(token)}`);
    return data.data.portal;
  },
  async submitClientAnswer(token, payload) {
    const { data } = await api.post(`/client-portal/${encodeURIComponent(token)}/answers`, payload);
    return data.data;
  },
  async submitRequirementApproval(token, reqId, payload) {
    const { data } = await api.post(
      `/client-portal/${encodeURIComponent(token)}/requirements/${encodeURIComponent(reqId)}/approval`,
      payload
    );
    return data.data.portal;
  },

  // Round 3 — Feature 2: Advanced AI Requirement Validation
  async getValidation(projectId) {
    const { data } = await api.get(`/projects/${projectId}/validation`);
    return data.data;
  },
  async runValidation(projectId) {
    const { data } = await api.post(`/projects/${projectId}/validation`, {}, { timeout: 60000 });
    return data.data;
  },
  async updateConflictStatus(projectId, conflictId, payload) {
    const { data } = await api.put(
      `/projects/${projectId}/validation/conflicts/${encodeURIComponent(conflictId)}`,
      payload
    );
    return data.data;
  },
  async updateDependencyStatus(projectId, dependencyId, status) {
    const { data } = await api.put(
      `/projects/${projectId}/validation/dependencies/${encodeURIComponent(dependencyId)}`,
      { status }
    );
    return data.data;
  },

  // Round 3 — Feature 3: Intelligent Scope Change Analysis
  async getScopeChangeHistory(projectId) {
    const { data } = await api.get(`/projects/${projectId}/scope-changes/history`);
    return data.data;
  },
  async compareRevisions(projectId, fromVersion, toVersion) {
    const { data } = await api.get(`/projects/${projectId}/scope-changes/compare`, {
      params: { from: fromVersion, to: toVersion },
    });
    return data.data;
  },
  async generateScopeChangeReport(projectId, fromVersion, toVersion) {
    const { data } = await api.post(
      `/projects/${projectId}/scope-changes/analyze`,
      { fromVersion, toVersion },
      { timeout: 60000 }
    );
    return data.data;
  },
  async updateScopeChangeReport(projectId, reportId, payload) {
    const { data } = await api.put(
      `/projects/${projectId}/scope-changes/reports/${encodeURIComponent(reportId)}`,
      payload
    );
    return data.data;
  },
  async deleteScopeChangeReport(projectId, reportId) {
    const { data } = await api.delete(
      `/projects/${projectId}/scope-changes/reports/${encodeURIComponent(reportId)}`
    );
    return data.data;
  },
};
