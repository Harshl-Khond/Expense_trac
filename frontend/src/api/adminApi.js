import apiClient from './apiClient';

const adminApi = {
  // Telemetry Dashboard
  getDashboardStats: async () => {
    const res = await apiClient.get('/admin/dashboard/stats');
    return res.data;
  },

  // User Management
  listUsers: async (params) => {
    const res = await apiClient.get('/admin/users', { params });
    return res.data;
  },
  createUser: async (data) => {
    const res = await apiClient.post('/admin/users', data);
    return res.data;
  },
  updateUser: async (id, data) => {
    const res = await apiClient.put(`/admin/users/${id}`, data);
    return res.data;
  },
  toggleUserStatus: async (id, isActive) => {
    const res = await apiClient.put(`/admin/users/${id}/status`, null, {
      params: { is_active: isActive }
    });
    return res.data;
  },
  toggleUserLock: async (id, lock) => {
    const res = await apiClient.put(`/admin/users/${id}/lock`, null, {
      params: { lock }
    });
    return res.data;
  },
  resetUserPassword: async (id, newPassword) => {
    const res = await apiClient.post(`/admin/users/${id}/reset-password`, null, {
      params: { new_password: newPassword }
    });
    return res.data;
  },

  // User Approval Queue
  getPendingUsers: async () => {
    const res = await apiClient.get('/admin/users/pending');
    return res.data;
  },
  approveUser: async (id) => {
    const res = await apiClient.post(`/admin/users/${id}/approve`);
    return res.data;
  },
  rejectUser: async (id) => {
    const res = await apiClient.post(`/admin/users/${id}/reject`);
    return res.data;
  },

  // Roles & Permissions
  listRoles: async () => {
    const res = await apiClient.get('/admin/roles');
    return res.data;
  },
  listPermissions: async () => {
    const res = await apiClient.get('/admin/permissions');
    return res.data;
  },
  updateRolePermissions: async (roleId, permissionIds) => {
    const res = await apiClient.put(`/admin/roles/${roleId}/permissions`, {
      permission_ids: permissionIds
    });
    return res.data;
  },
  cloneRole: async (sourceName, targetName) => {
    const res = await apiClient.post('/admin/roles/clone', null, {
      params: { source_role_name: sourceName, target_role_name: targetName }
    });
    return res.data;
  },

  // Workflows
  listWorkflows: async () => {
    const res = await apiClient.get('/admin/workflows');
    return res.data;
  },
  updateWorkflow: async (id, data) => {
    const res = await apiClient.put(`/admin/workflows/${id}`, data);
    return res.data;
  },

  // Expense Categories
  listCategories: async () => {
    const res = await apiClient.get('/admin/categories');
    return res.data;
  },
  createCategory: async (data) => {
    const res = await apiClient.post('/admin/categories', data);
    return res.data;
  },
  updateCategory: async (id, data) => {
    const res = await apiClient.put(`/admin/categories/${id}`, data);
    return res.data;
  },

  // Master Data
  listMasterData: async (category) => {
    const res = await apiClient.get('/admin/master-data', {
      params: category ? { category } : {}
    });
    return res.data;
  },
  createMasterData: async (data) => {
    const res = await apiClient.post('/admin/master-data', data);
    return res.data;
  },
  updateMasterData: async (id, data) => {
    const res = await apiClient.put(`/admin/master-data/${id}`, data);
    return res.data;
  },
  deleteMasterData: async (id) => {
    const res = await apiClient.delete(`/admin/master-data/${id}`);
    return res.data;
  },

  // Notifications
  listTemplates: async () => {
    const res = await apiClient.get('/admin/notifications/templates');
    return res.data;
  },
  createTemplate: async (data) => {
    const res = await apiClient.post('/admin/notifications/templates', data);
    return res.data;
  },
  updateTemplate: async (id, data) => {
    const res = await apiClient.put(`/admin/notifications/templates/${id}`, data);
    return res.data;
  },

  // Logs
  listAuditLogs: async (params) => {
    const res = await apiClient.get('/admin/logs', { params });
    return res.data;
  },

  // Security
  getSecurityDashboard: async () => {
    const res = await apiClient.get('/admin/security/dashboard');
    return res.data;
  },
  getLoginHistory: async () => {
    const res = await apiClient.get('/admin/security/login-history');
    return res.data;
  },
  forceLogout: async (userId) => {
    const res = await apiClient.post(`/admin/security/force-logout/${userId}`);
    return res.data;
  },

  // Reports
  downloadReport: async (reportType) => {
    const response = await apiClient.get('/admin/reports/generate', {
      params: { report_type: reportType },
      responseType: 'blob'
    });
    return response.data;
  },

  // Support
  listTickets: async () => {
    const res = await apiClient.get('/admin/tickets');
    return res.data;
  },
  assignTicket: async (ticketId, assigneeId) => {
    const res = await apiClient.put(`/admin/tickets/${ticketId}/assign`, null, {
      params: { assigned_to_id: assigneeId }
    });
    return res.data;
  },
  escalateTicket: async (ticketId, priority) => {
    const res = await apiClient.put(`/admin/tickets/${ticketId}/escalate`, null, {
      params: { priority }
    });
    return res.data;
  },
  closeTicket: async (ticketId) => {
    const res = await apiClient.put(`/admin/tickets/${ticketId}/close`);
    return res.data;
  },

  // System Settings
  getSettings: async () => {
    const res = await apiClient.get('/admin/settings');
    return res.data;
  },
  updateSettings: async (settingsDict) => {
    const res = await apiClient.put('/admin/settings', settingsDict);
    return res.data;
  }
};

export default adminApi;
