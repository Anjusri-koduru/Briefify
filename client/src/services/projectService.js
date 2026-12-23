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
};
