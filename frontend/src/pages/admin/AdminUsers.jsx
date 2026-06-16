import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import apiClient from '../../api/apiClient';
import { 
  Users, UserPlus, Search, Edit2, Lock, Unlock, 
  Trash2, Key, Check, X, ShieldAlert, AlertCircle, RefreshCw,
  ChevronLeft, ChevronRight
} from 'lucide-react';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 10;

  // Filter and Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modal / Form States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // Form Fields
  const [selectedUser, setSelectedUser] = useState(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('EMPLOYEE');
  const [managerId, setManagerId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isVerified, setIsVerified] = useState(true);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listUsers({
        search: searchQuery,
        role: roleFilter,
        status: statusFilter
      });
      setUsers(data);
    } catch (err) {
      setError('Failed to fetch system users.');
    } finally {
      setLoading(false);
    }
  };

  const fetchManagers = async () => {
    try {
      const res = await apiClient.get('/users/managers');
      setManagers(res.data);
    } catch (err) {
      console.error('Failed to load managers list', err);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchUsers();
    fetchManagers();
  }, [roleFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchUsers();
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    try {
      await adminApi.createUser({
        full_name: fullName,
        email,
        password,
        role,
        manager_id: managerId ? parseInt(managerId) : null,
        is_active: isActive,
        is_verified: isVerified
      });
      setInfo('User created successfully.');
      setShowCreateModal(false);
      resetForm();
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create user.');
    }
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    try {
      await adminApi.updateUser(selectedUser.id, {
        full_name: fullName,
        email,
        role,
        manager_id: managerId ? parseInt(managerId) : null,
        is_active: isActive,
        is_verified: isVerified
      });
      setInfo('User details updated successfully.');
      setShowEditModal(false);
      resetForm();
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update user.');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    try {
      await adminApi.resetUserPassword(selectedUser.id, newPassword);
      setInfo(`Password for user ${selectedUser.email} reset successfully.`);
      setShowPasswordModal(false);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.response?.data?.detail || 'Password reset failed.');
    }
  };

  const handleToggleLock = async (userId, isCurrentlyLocked) => {
    setError('');
    setInfo('');
    try {
      await adminApi.toggleUserLock(userId, !isCurrentlyLocked);
      setInfo(isCurrentlyLocked ? 'Account unlocked successfully.' : 'Account locked successfully.');
      fetchUsers();
    } catch (err) {
      setError('Failed to update account lock status.');
    }
  };

  const handleToggleStatus = async (userId, isCurrentlyActive) => {
    setError('');
    setInfo('');
    try {
      await adminApi.toggleUserStatus(userId, !isCurrentlyActive);
      setInfo(isCurrentlyActive ? 'Account deactivated.' : 'Account activated.');
      fetchUsers();
    } catch (err) {
      setError('Failed to update account status.');
    }
  };

  const openEditModal = (user) => {
    setSelectedUser(user);
    setFullName(user.full_name);
    setEmail(user.email);
    setRole(user.role);
    setManagerId(user.manager_id || '');
    setIsActive(user.is_active);
    setIsVerified(user.is_verified);
    setShowEditModal(true);
  };

  const openPasswordModal = (user) => {
    setSelectedUser(user);
    setShowPasswordModal(true);
  };

  const resetForm = () => {
    setSelectedUser(null);
    setFullName('');
    setEmail('');
    setPassword('');
    setRole('EMPLOYEE');
    setManagerId('');
    setIsActive(true);
    setIsVerified(true);
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">User Account Management</h4>
          <p className="text-muted small mb-0">Control employee access, setup administrators, unlock accounts, and update user structures</p>
        </div>
        <button 
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={() => { resetForm(); setShowCreateModal(true); }}
        >
          <UserPlus size={18} /> Create New User
        </button>
      </div>

      {/* Notifications */}
      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}
      {info && <div className="alert alert-info py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#EBF5FF', color: '#1E429F' }}>{info}</div>}

      {/* Filters & Search Toolbar */}
      <div className="card border-0 shadow-sm p-3 bg-white mb-4" style={{ borderRadius: '12px' }}>
        <form onSubmit={handleSearchSubmit} className="row g-3 align-items-center">
          <div className="col-12 col-md-5">
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0"><Search size={18} className="text-muted" /></span>
              <input 
                type="text" 
                className="form-control border-start-0" 
                placeholder="Search by name, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <select className="form-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="ALL">All Roles</option>
              <option value="EMPLOYEE">Employee</option>
              <option value="MANAGER">Manager</option>
              <option value="FINANCE">Finance Specialist</option>
              <option value="AUDITOR">Auditor</option>
              <option value="ADMIN">System Administrator</option>
            </select>
          </div>
          <div className="col-12 col-sm-6 col-md-2">
            <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending Approval</option>
              <option value="ACTIVE">Active</option>
              <option value="REJECTED">Rejected</option>
              <option value="LOCKED">Locked</option>
            </select>
          </div>
          <div className="col-12 col-md-2">
            <button type="submit" className="btn btn-outline-secondary w-100 py-2 d-flex align-items-center justify-content-center gap-1.5" style={{ height: '44px', borderRadius: '10px' }}>
              <RefreshCw size={16} /> Filter
            </button>
          </div>
        </form>
      </div>

      {/* Users Data Table */}
      <div className="card border-0 shadow-sm bg-white" style={{ borderRadius: '16px', overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table align-middle table-hover mb-0">
            <thead>
              <tr className="text-muted small bg-light" style={{ borderBottom: '1px solid var(--border-color)' }}>
                <th className="px-4 py-3">Full Name</th>
                <th className="py-3">Email Address</th>
                <th className="py-3">Role</th>
                <th className="py-3 text-center">Status</th>
                <th className="py-3 text-center">Account State</th>
                <th className="py-3 text-center">Verification</th>
                <th className="py-3 text-center">Failed Logins</th>
                <th className="px-4 py-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td className="px-4 py-3.5"><div className="skeleton skeleton-text" style={{ width: '80%', height: '14px' }}></div></td>
                    <td className="py-3.5"><div className="skeleton skeleton-text" style={{ width: '90%', height: '12px' }}></div></td>
                    <td className="py-3.5"><div className="skeleton skeleton-text" style={{ width: '60%', height: '12px' }}></div></td>
                    <td className="py-3.5 text-center"><div className="skeleton skeleton-text" style={{ width: '50%', height: '14px', borderRadius: '10px' }}></div></td>
                    <td className="py-3.5 text-center"><div className="skeleton skeleton-text" style={{ width: '40%', height: '14px', borderRadius: '10px' }}></div></td>
                    <td className="py-3.5 text-center"><div className="skeleton skeleton-text" style={{ width: '50%', height: '12px' }}></div></td>
                    <td className="py-3.5 text-center"><div className="skeleton skeleton-text" style={{ width: '30%', height: '12px' }}></div></td>
                    <td className="px-4 py-3.5 text-end"><div className="skeleton skeleton-text" style={{ width: '70%', height: '16px' }}></div></td>
                  </tr>
                ))
              ) : users.length > 0 ? (
                (() => {
                  const totalPages = Math.ceil(users.length / usersPerPage);
                  const paginatedUsers = users.slice((currentPage - 1) * usersPerPage, currentPage * usersPerPage);
                  return paginatedUsers.map(u => (
                    <tr key={u.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td className="px-4 py-3.5 fw-bold text-dark">{u.full_name}</td>
                      <td className="py-3.5 text-muted small">{u.email}</td>
                      <td className="py-3.5">
                        <span className="badge bg-primary text-uppercase px-2.5 py-1" style={{ fontSize: '0.75rem' }}>{u.role}</span>
                      </td>
                      <td className="py-3.5 text-center">
                        <span className={`badge px-2.5 py-1 rounded-pill ${
                          u.status === 'ACTIVE' ? 'bg-success' : u.status === 'PENDING' ? 'bg-warning' : 'bg-danger text-white'
                        }`} style={{ fontSize: '0.75rem' }}>{u.status}</span>
                      </td>
                      <td className="py-3.5 text-center">
                        <button 
                          onClick={() => handleToggleStatus(u.id, u.is_active)}
                          className={`btn btn-sm px-2.5 py-1 rounded-pill border-0 ${
                            u.is_active ? 'btn-success text-white' : 'btn-outline-danger'
                          }`}
                          style={{ fontSize: '0.75rem' }}
                        >
                          {u.is_active ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-3.5 text-center">
                        {u.is_verified ? (
                          <span className="text-success small fw-semibold d-flex align-items-center justify-content-center gap-1"><Check size={14} /> Verified</span>
                        ) : (
                          <span className="text-danger small fw-semibold d-flex align-items-center justify-content-center gap-1"><X size={14} /> Pending OTP</span>
                        )}
                      </td>
                      <td className="py-3.5 text-center fw-semibold" style={{ color: u.failed_login_attempts > 0 ? '#E74C3C' : 'inherit' }}>
                        {u.failed_login_attempts} / 5
                      </td>
                      <td className="px-4 py-3.5 text-end">
                        <div className="d-flex justify-content-end gap-1.5">
                          <button className="btn btn-sm btn-outline-secondary p-1 border-0 rounded-circle" title="Edit details" onClick={() => openEditModal(u)}><Edit2 size={16} className="text-primary" /></button>
                          <button className="btn btn-sm btn-outline-secondary p-1 border-0 rounded-circle" title="Reset Password" onClick={() => openPasswordModal(u)}><Key size={16} className="text-warning" /></button>
                          <button 
                            className="btn btn-sm btn-outline-secondary p-1 border-0 rounded-circle" 
                            title={u.is_locked ? "Unlock Account" : "Lock Account"} 
                            onClick={() => handleToggleLock(u.id, u.is_locked)}
                          >
                            {u.is_locked ? <Unlock size={16} className="text-success" /> : <Lock size={16} className="text-danger" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ));
                })()
              ) : (
                <tr>
                  <td colSpan="8" className="text-center py-4 text-muted small">No accounts match the current query.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Footer */}
        {!loading && users.length > usersPerPage && (
          <div className="d-flex justify-content-between align-items-center px-4 py-3 border-top bg-light" style={{ borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px' }}>
            <span className="text-muted small">
              Showing {((currentPage - 1) * usersPerPage) + 1} to {Math.min(currentPage * usersPerPage, users.length)} of {users.length} entries
            </span>
            <div className="d-flex gap-2">
              <button 
                className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1 px-3 py-1.5"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => prev - 1)}
                style={{ borderRadius: '8px' }}
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <button 
                className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1 px-3 py-1.5"
                disabled={currentPage === Math.ceil(users.length / usersPerPage)}
                onClick={() => setCurrentPage(prev => prev + 1)}
                style={{ borderRadius: '8px' }}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CREATE USER MODAL */}
      {showCreateModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0, 0, 0, 0.4)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2"><UserPlus size={20} className="text-primary" /> Create System User</h5>
                <button type="button" className="btn-close" onClick={() => setShowCreateModal(false)}></button>
              </div>
              <form onSubmit={handleCreateUser}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small text-muted">Full Name</label>
                    <input type="text" className="form-control" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Email Address</label>
                    <input type="email" className="form-control" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@company.com" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Temporary Password</label>
                    <input type="password" className="form-control" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 6 characters" minLength="6" />
                  </div>
                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label small text-muted">Assign System Role</label>
                      <select className="form-select" value={role} onChange={(e) => setRole(e.target.value)}>
                        <option value="EMPLOYEE">Employee</option>
                        <option value="MANAGER">Manager</option>
                        <option value="FINANCE">Finance Specialist</option>
                        <option value="AUDITOR">Auditor</option>
                        <option value="ADMIN">System Administrator</option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label small text-muted">Line Manager (Optional)</label>
                      <select className="form-select" value={managerId} onChange={(e) => setManagerId(e.target.value)}>
                        <option value="">No Manager</option>
                        {managers.map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-check form-switch mb-2">
                    <input className="form-check-input" type="checkbox" id="isActiveSwitch" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                    <label className="form-check-label small text-muted" htmlFor="isActiveSwitch">Set account status to Active immediately</label>
                  </div>
                  <div className="form-check form-switch">
                    <input className="form-check-input" type="checkbox" id="isVerifiedSwitch" checked={isVerified} onChange={(e) => setIsVerified(e.target.checked)} />
                    <label className="form-check-label small text-muted" htmlFor="isVerifiedSwitch">Mark email address as Verified</label>
                  </div>
                </div>
                <div className="modal-footer border-0 p-3 bg-light">
                  <button type="button" className="btn btn-secondary py-2 border-0 bg-transparent text-dark" onClick={() => setShowCreateModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary py-2 px-4 border-0">Save User</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* EDIT USER DETAILS MODAL */}
      {showEditModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0, 0, 0, 0.4)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2"><Edit2 size={18} className="text-primary" /> Modify User Properties</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <form onSubmit={handleEditUser}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small text-muted">Full Name</label>
                    <input type="text" className="form-control" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Email Address</label>
                    <input type="email" className="form-control" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@company.com" />
                  </div>
                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label small text-muted">System Role</label>
                      <select className="form-select" value={role} onChange={(e) => setRole(e.target.value)}>
                        <option value="EMPLOYEE">Employee</option>
                        <option value="MANAGER">Manager</option>
                        <option value="FINANCE">Finance Specialist</option>
                        <option value="AUDITOR">Auditor</option>
                        <option value="ADMIN">System Administrator</option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label small text-muted">Line Manager</label>
                      <select className="form-select" value={managerId} onChange={(e) => setManagerId(e.target.value)}>
                        <option value="">No Manager</option>
                        {managers.filter(m => m.id !== selectedUser?.id).map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-check form-switch mb-2">
                    <input className="form-check-input" type="checkbox" id="isActiveEditSwitch" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                    <label className="form-check-label small text-muted" htmlFor="isActiveEditSwitch">Account status is Active</label>
                  </div>
                  <div className="form-check form-switch">
                    <input className="form-check-input" type="checkbox" id="isVerifiedEditSwitch" checked={isVerified} onChange={(e) => setIsVerified(e.target.checked)} />
                    <label className="form-check-label small text-muted" htmlFor="isVerifiedEditSwitch">Email verified state</label>
                  </div>
                </div>
                <div className="modal-footer border-0 p-3 bg-light">
                  <button type="button" className="btn btn-secondary py-2 border-0 bg-transparent text-dark" onClick={() => setShowEditModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary py-2 px-4 border-0">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {showPasswordModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0, 0, 0, 0.4)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2"><Key size={18} className="text-warning" /> Force Password Update</h5>
                <button type="button" className="btn-close" onClick={() => setShowPasswordModal(false)}></button>
              </div>
              <form onSubmit={handleResetPassword}>
                <div className="modal-body p-4">
                  <div className="alert alert-warning border-0 small d-flex gap-2" style={{ background: '#FFFDF5', color: '#92400E' }}>
                    <ShieldAlert size={20} className="flex-shrink-0" />
                    <div>Forcing a password reset overrides user secrets directly. Make sure to communicate the new password to the user.</div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">User Account</label>
                    <input type="text" className="form-control bg-light" disabled value={selectedUser?.email || ''} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">New Password</label>
                    <input type="password" className="form-control" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimum 6 characters" minLength="6" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Confirm New Password</label>
                    <input type="password" className="form-control" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat password" />
                  </div>
                </div>
                <div className="modal-footer border-0 p-3 bg-light">
                  <button type="button" className="btn btn-secondary py-2 border-0 bg-transparent text-dark" onClick={() => setShowPasswordModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-warning py-2 px-4 border-0 text-white">Reset Password</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
