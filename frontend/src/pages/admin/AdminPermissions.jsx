import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import { Shield, ShieldCheck, AlertCircle } from 'lucide-react';

const AdminPermissions = () => {
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPerms = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await adminApi.listPermissions();
        setPermissions(data);
      } catch (err) {
        setError('Failed to fetch permissions registry.');
      } finally {
        setLoading(false);
      }
    };
    fetchPerms();
  }, []);

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">System Permissions Reference</h4>
          <p className="text-muted small mb-0">System-defined security operations representing core capability controls in the RBAC engine</p>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}

      <div className="card border-0 shadow-sm bg-white" style={{ borderRadius: '16px', overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table align-middle table-hover mb-0">
            <thead>
              <tr className="text-muted small bg-light" style={{ borderBottom: '1px solid var(--border-color)' }}>
                <th className="px-4 py-3">Permission Code</th>
                <th className="py-3">Functional Description</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="3" className="text-center py-5">
                    <div className="spinner-border text-primary spinner-border-sm" role="status"></div>
                  </td>
                </tr>
              ) : permissions.length > 0 ? (
                permissions.map(p => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td className="px-4 py-3.5 fw-bold text-dark text-monospace">
                      <div className="d-flex align-items-center gap-2">
                        <ShieldCheck size={16} className="text-primary" />
                        <code>{p.code}</code>
                      </div>
                    </td>
                    <td className="py-3.5 text-muted small">{p.description}</td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="badge bg-success rounded-pill px-2.5 py-1" style={{ fontSize: '0.75rem' }}>Active</span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" className="text-center py-5 text-muted small">
                    <AlertCircle size={28} className="text-muted mb-2 d-block mx-auto" />
                    No permissions loaded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminPermissions;
