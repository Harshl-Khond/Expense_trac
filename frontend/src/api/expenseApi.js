import apiClient from './apiClient';

const expenseApi = {
  uploadReceipt: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/expenses/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  createClaim: async (claimData, receiptUrls = []) => {
    const formData = new FormData();
    formData.append('claim_data_str', JSON.stringify(claimData));
    if (receiptUrls.length > 0) {
      formData.append('receipt_urls', receiptUrls.join(','));
    }
    const response = await apiClient.post('/expenses/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getMyClaims: async () => {
    const response = await apiClient.get('/expenses/my');
    return response.data;
  },

  getAllClaims: async (statusFilter = '') => {
    const url = statusFilter ? `/expenses/?status_filter=${statusFilter}` : '/expenses/';
    const response = await apiClient.get(url);
    return response.data;
  },

  getClaimDetails: async (claimId) => {
    const response = await apiClient.get(`/expenses/${claimId}`);
    return response.data;
  },

  deleteClaim: async (claimId) => {
    const response = await apiClient.delete(`/expenses/${claimId}`);
    return response.data;
  },

  approveClaim: async (claimId, status, remarks = '') => {
    const response = await apiClient.post(`/approvals/expenses/${claimId}`, {
      status,
      remarks,
    });
    return response.data;
  },
};

export default expenseApi;
