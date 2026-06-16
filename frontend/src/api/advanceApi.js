import apiClient from './apiClient';

const advanceApi = {
  requestAdvance: async (requestedAmount, purpose, quotationUrl = null) => {
    const response = await apiClient.post('/advances/', {
      requested_amount: parseFloat(requestedAmount),
      purpose,
      quotation_url: quotationUrl,
    });
    return response.data;
  },

  getMyAdvances: async () => {
    const response = await apiClient.get('/advances/my');
    return response.data;
  },

  getAllAdvances: async (statusFilter = '') => {
    const url = statusFilter ? `/advances/?status_filter=${statusFilter}` : '/advances/';
    const response = await apiClient.get(url);
    return response.data;
  },

  getAdvanceDetails: async (advanceId) => {
    const response = await apiClient.get(`/advances/${advanceId}`);
    return response.data;
  },

  settleAdvance: async (advanceId, actualAmount, receiptUrl = null) => {
    const response = await apiClient.post(`/advances/${advanceId}/settle`, {
      actual_amount: parseFloat(actualAmount),
      receipt_url: receiptUrl,
    });
    return response.data;
  },

  approveAdvance: async (advanceId, status, remarks = '', approvedAmount = null) => {
    const payload = { status, remarks };
    if (approvedAmount !== null) {
      payload.approved_amount = parseFloat(approvedAmount);
    }
    const response = await apiClient.post(`/approvals/advances/${advanceId}`, payload);
    return response.data;
  },

  verifySettlement: async (settlementId, status, remarks = '') => {
    const response = await apiClient.post(`/approvals/settlements/${settlementId}`, {
      status,
      remarks,
    });
    return response.data;
  },
};

export default advanceApi;
