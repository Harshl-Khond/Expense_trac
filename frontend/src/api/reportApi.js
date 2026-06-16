import apiClient from './apiClient';

const reportApi = {
  getEmployeeDashboard: async () => {
    const response = await apiClient.get('/reports/dashboard/employee');
    return response.data;
  },

  getManagerDashboard: async () => {
    const response = await apiClient.get('/reports/dashboard/manager');
    return response.data;
  },

  getFinanceDashboard: async () => {
    const response = await apiClient.get('/reports/dashboard/finance');
    return response.data;
  },

  getAdminDashboard: async () => {
    const response = await apiClient.get('/reports/dashboard/admin');
    return response.data;
  },

  getAuditLogs: async (skip = 0, limit = 100) => {
    const response = await apiClient.get(`/audit/?skip=${skip}&limit=${limit}`);
    return response.data;
  },

  getPayments: async () => {
    const response = await apiClient.get('/payments/');
    return response.data;
  },

  payExpense: async (expenseId, amount, transactionId) => {
    const response = await apiClient.post('/payments/expense', {
      expense_id: parseInt(expenseId),
      amount: parseFloat(amount),
      transaction_id: transactionId,
    });
    return response.data;
  },

  payAdvance: async (advanceId, amount, transactionId) => {
    const response = await apiClient.post('/payments/advance', {
      advance_id: parseInt(advanceId),
      amount: parseFloat(amount),
      transaction_id: transactionId,
    });
    return response.data;
  },

  // Admin APIs (user list, user role/status update)
  getUsers: async () => {
    const response = await apiClient.get('/users/');
    return response.data;
  },

  updateUserRole: async (userId, role) => {
    const response = await apiClient.put(`/users/${userId}/role?role=${role}`);
    return response.data;
  },

  updateUserStatus: async (userId, isActive) => {
    const response = await apiClient.put(`/users/${userId}/status?is_active=${isActive}`);
    return response.data;
  },

  downloadExpensesCsv: async () => {
    const response = await apiClient.get('/reports/export/expenses', {
      responseType: 'blob',
    });
    
    // Create local download link
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'expense_claims_report.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
};

export default reportApi;
export { apiClient };
