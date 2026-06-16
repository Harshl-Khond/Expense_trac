import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import { Shield, Copy, Edit2, ShieldAlert, Check, AlertCircle } from 'lucide-react';

const AdminRoles = () => {
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Editing / Mapping states
  const [selectedRole, setSelectedRole] = useState(null);
  const [rolePermissions, setRolePermissions] = useState([]); // Array of permission IDs

  // Cloning role states
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [sourceRoleName, setSourceRoleName] = useState('');
  const [targetRoleName, setTargetRoleName] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const rolesData = await adminApi.listRoles();
      const permsData = await adminApi.listPermissions();
      setRoles(rolesData);
      setPermissions(permsData);
    } catch (err) {
      setError('Failed to fetch role and permissions details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSelectRoleForPermissions = (role) => {
    setSelectedRole(role);
    setRolePermissions(role.permissions.map(p => p.id));
  };

  const handleTogglePermissionId = (permId) => {
    if (rolePermissions.includes(permId)) {
      setRolePermissions(rolePermissions.filter(id => id !== permId));
    } else {
      setRolePermissions([...rolePermissions, permId]);
    }
  };

  const handleSavePermissions = async () => {
    setError('');
    setInfo('');
    try {
      await adminApi.updateRolePermissions(selectedRole.id, rolePermissions);
      setInfo(`Permissions updated for role ${selectedRole.name}.`);
      setSelectedRole(null);
      fetchData();
    } catch (err) {
      setError('Failed to update role permissions configuration.');
    }
  };

  const handleCloneRole = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!sourceRoleName || !targetRoleName) {
      setError('Please fill in all cloning inputs.');
      return;
    }
    try {
      await adminApi.cloneRole(sourceRoleName, targetRoleName);
      setInfo(`Role cloned successfully: ${sourceRoleName} cloned into ${targetRoleName}.`);
      setShowCloneModal(false);
      setSourceRoleName('');
      setTargetRoleName('');
      fetchData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to clone role.');
    }
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">System Role Management</h4>
          <p className="text-muted small mb-0">Assign system permissions, edit functional accessibility scopes, and clone existing authorization schemes</p>
        </div>
        <button 
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={() => setShowCloneModal(true)}
        >
          <Copy size={18} /> Clone Existing Role
        </button>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}
      {info && <div className="alert alert-info py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#EBF5FF', color: '#1E429F' }}>{info}</div>}

      <div className="row g-4">
        {/* Roles List */}
        <div className="col-12 col-lg-5">
          <div className="card border-0 shadow-sm bg-white p-4" style={{ borderRadius: '16px', minHeight: '400px' }}>
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2"><Shield size={18} className="text-primary" /> Active Roles</h6>
            
            {loading ? (
              <div className="d-flex flex-column gap-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="skeleton skeleton-table-row"></div>
                ))}
              </div>
            ) : roles.length > 0 ? (
              <div className="list-group list-group-flush">
                {roles.map(r => (
                  <div 
                    key={r.id} 
                    className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center py-3 border-0 rounded-3 mb-2 cursor-pointer transition-all ${
                      selectedRole?.id === r.id ? 'bg-light border-start border-primary fw-bold' : ''
                    }`}
                    onClick={() => handleSelectRoleForPermissions(r)}
                    style={{ borderLeft: selectedRole?.id === r.id ? '4px solid var(--primary) !important' : 'none' }}
                  >
                    <div>
                      <span className="text-dark d-block text-uppercase">{r.name}</span>
                      <span className="text-muted small fw-normal">{r.description || 'System role definition.'}</span>
                    </div>
                    <span className="badge bg-primary rounded-pill px-2.5 py-1 small">{r.permissions?.length || 0} Perms</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-5 text-muted small">No roles initialized.</div>
            )}
          </div>
        </div>

        {/* Permissions Assignment Panel */}
        <div className="col-12 col-lg-7">
          <div className="card border-0 shadow-sm bg-white p-4" style={{ borderRadius: '16px', minHeight: '400px' }}>
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
              <ShieldAlert size={18} className="text-primary" />
              {selectedRole ? `Permission Mapping: ${selectedRole.name}` : 'Select a Role to Manage Permissions'}
            </h6>
            
            {selectedRole ? (
              <div>
                <p className="text-muted small mb-4">Toggle checkmark properties to grant or restrict specific feature scopes for the chosen security entity.</p>
                <div className="row g-3 mb-4" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                  {permissions.map(p => {
                    const isChecked = rolePermissions.includes(p.id);
                    return (
                      <div className="col-12 col-md-6" key={p.id}>
                        <div 
                          className={`p-3 rounded border cursor-pointer d-flex align-items-start gap-2.5 transition-all ${
                            isChecked ? 'border-primary bg-light' : 'border-light'
                          }`}
                          onClick={() => handleTogglePermissionId(p.id)}
                        >
                          <input 
                            type="checkbox" 
                            className="form-check-input mt-1 cursor-pointer"
                            checked={isChecked}
                            onChange={() => {}} // handled by click container
                          />
                          <div>
                            <span className="fw-bold d-block text-dark small">{p.code}</span>
                            <span className="text-muted small" style={{ fontSize: '0.75rem' }}>{p.description}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                <div className="d-flex justify-content-end gap-2 border-top pt-3">
                  <button className="btn btn-secondary border-0 bg-transparent text-dark py-2" onClick={() => setSelectedRole(null)}>Cancel</button>
                  <button className="btn btn-primary py-2 px-4 border-0 d-flex align-items-center gap-1.5" onClick={handleSavePermissions}>
                    <Check size={16} /> Save Authorization Map
                  </button>
                </div>
              </div>
            ) : (
              <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted small h-100">
                <AlertCircle size={32} className="text-muted mb-2" />
                Select a role from the left list to change its associated permission scopes.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CLONE ROLE MODAL */}
      {showCloneModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0, 0, 0, 0.4)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2"><Copy size={20} className="text-primary" /> Duplicate System Role</h5>
                <button type="button" className="btn-close" onClick={() => setShowCloneModal(false)}></button>
              </div>
              <form onSubmit={handleCloneRole}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small text-muted">Source Role (Clone From)</label>
                    <select className="form-select text-uppercase" required value={sourceRoleName} onChange={(e) => setSourceRoleName(e.target.value)}>
                      <option value="">-- Choose Role --</option>
                      {roles.map(r => <option key={r.id} value={r.name}>{r.name}</option>)}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Target Role Name (New Role)</label>
                    <input 
                      type="text" 
                      className="form-control text-uppercase" 
                      required 
                      value={targetRoleName} 
                      onChange={(e) => setTargetRoleName(e.target.value)} 
                      placeholder="e.g. COMPLIANCE_SPECIALIST" 
                    />
                  </div>
                </div>
                <div className="modal-footer border-0 p-3 bg-light">
                  <button type="button" className="btn btn-secondary py-2 border-0 bg-transparent text-dark" onClick={() => setShowCloneModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary py-2 px-4 border-0">Clone Role</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminRoles;
