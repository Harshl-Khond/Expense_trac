import apiClient from './apiClient';

const managerApi = {
  getDashboardStats: async () => {
    const response = await apiClient.get('/manager/dashboard/stats');
    return response.data;
  },

  getPendingApprovals: async () => {
    const response = await apiClient.get('/manager/approvals/pending');
    return response.data;
  },

  getTeamMembers: async () => {
    const response = await apiClient.get('/manager/team');
    return response.data;
  },

  getTeamExpenses: async (params = {}) => {
    const response = await apiClient.get('/manager/expenses', { params });
    return response.data;
  },

  processApprovalAction: async (requestType, requestId, actionData) => {
    const response = await apiClient.post(
      `/manager/approvals/${requestType}/${requestId}/action`,
      actionData
    );
    return response.data;
  },

  getApprovedExpenses: async () => {
    const response = await apiClient.get('/manager/expenses/approved');
    return response.data;
  },

  getTeamAdvances: async (params = {}) => {
    const response = await apiClient.get('/manager/advances', { params });
    return response.data;
  },

  getTeamPreApprovals: async (params = {}) => {
    const response = await apiClient.get('/manager/pre-approvals', { params });
    return response.data;
  }
};

export default managerApi;
