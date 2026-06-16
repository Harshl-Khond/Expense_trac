import apiClient from './apiClient';

const financeApi = {
  getDashboardStats: async () => {
    const response = await apiClient.get('/finance/dashboard/stats');
    return response.data;
  },

  getVerificationRequests: async (reqType) => {
    const response = await apiClient.get(`/finance/verification/${reqType}`);
    return response.data;
  },

  processVerificationAction: async (reqType, id, actionData) => {
    const response = await apiClient.post(
      `/finance/verification/${reqType}/${id}/action`,
      actionData
    );
    return response.data;
  },

  processBulkPayment: async (batchData) => {
    const response = await apiClient.post('/finance/payments/bulk', batchData);
    return response.data;
  },

  getPaymentBatches: async () => {
    const response = await apiClient.get('/finance/payments/batches');
    return response.data;
  },

  getDuplicateClaims: async () => {
    const response = await apiClient.get('/finance/bill-verification/duplicates');
    return response.data;
  },

  getOutstandingAdvances: async () => {
    const response = await apiClient.get('/finance/outstanding-advances');
    return response.data;
  },

  processRecoveryAction: async (id, actionData) => {
    const response = await apiClient.post(
      `/finance/outstanding-advances/${id}/action`,
      actionData
    );
    return response.data;
  },

  getClarifications: async () => {
    const response = await apiClient.get('/finance/clarifications');
    return response.data;
  },

  getComplianceAudit: async () => {
    const response = await apiClient.get('/finance/compliance/audit');
    return response.data;
  }
};

export default financeApi;
