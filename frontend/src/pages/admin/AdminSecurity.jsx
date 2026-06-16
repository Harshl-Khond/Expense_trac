import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import { ShieldAlert, Unlock, LogOut, Clock, ShieldCheck, UserX, AlertCircle, RefreshCw } from 'lucide-react';

const AdminSecurity = () => {
  const [secData, setSecData] = useState(null);
  const [loginHistory, setLoginHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const fetchSecurityData = async () => {
    setLoading(true);
    setError('');
    try {
      const dashboard = await adminApi.getSecurityDashboard();
      const logins = await adminApi.getLoginHistory();
      setSecData(dashboard);
      setLoginHistory(logins);
    } catch (err) {
      setError('Failed to fetch security analytics data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSecurityData();
  }, []);

  const handleUnlock = async (userId, email) => {
    setError('');
    setInfo('');
    try {
      await adminApi.toggleUserLock(userId, false);
      setInfo(`User account for ${email} has been unlocked successfully.`);
      fetchSecurityData();
    } catch (err) {
      setError('Failed to unlock user account.');
    }
  };

  const handleForceLogout = async (userId, email) => {
    if (!window.confirm(`Are you sure you want to force terminate all active login sessions for ${email}?`)) return;
    setError('');
    setInfo('');
    try {
      await adminApi.forceLogout(userId);
      setInfo(`Force logout session invalidation triggered for ${email}.`);
      fetchSecurityData();
    } catch (err) {
      setError('Failed to trigger session invalidation.');
    }
  };

  if (loading && !secData) {
    return (
      <div className="container-fluid py-2 animate-fade-in">
        {/* Header Skeleton */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div className="w-50">
            <div className="skeleton skeleton-title"></div>
            <div className="skeleton skeleton-text" style={{ width: '80%' }}></div>
          </div>
          <div className="skeleton" style={{ width: '120px', height: '35px' }}></div>
        </div>

        {/* Cards Skeleton */}
        <div className="row g-4 mb-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="col-12 col-md-4">
              <div className="card border-0 p-3 d-flex flex-row align-items-center gap-3 bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)', height: '78px' }}>
                <div className="skeleton skeleton-avatar flex-shrink-0"></div>
                <div className="flex-grow-1">
                  <div className="skeleton skeleton-text" style={{ width: '60%', height: '8px' }}></div>
                  <div className="skeleton skeleton-text" style={{ width: '40%', height: '14px', marginBottom: 0 }}></div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Panels Skeleton */}
        <div className="row g-4">
          <div className="col-12 col-lg-6">
            <div className="card border-0 p-4 bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)', minHeight: '350px' }}>
              <div className="skeleton skeleton-title" style={{ width: '40%' }}></div>
              <div className="d-flex flex-column gap-3 mt-3">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="skeleton skeleton-table-row"></div>
                ))}
              </div>
            </div>
          </div>
          <div className="col-12 col-lg-6">
            <div className="card border-0 p-4 bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)', minHeight: '350px' }}>
              <div className="skeleton skeleton-title" style={{ width: '40%' }}></div>
              <div className="d-flex flex-column gap-3 mt-3">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="skeleton skeleton-table-row"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const sec = secData || {
    locked_accounts_count: 0,
    failed_attempts_total: 0,
    suspicious_activities_count: 0,
    locked_accounts: [],
    suspicious_activities: []
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">System Security Command Center</h4>
          <p className="text-muted small mb-0">Monitor platform lockouts, review failed authentication logs, force session logouts, and unlock accounts</p>
        </div>
        <button className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1.5" onClick={fetchSecurityData}>
          <RefreshCw size={14} /> Refresh telemetry
        </button>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}
      {info && <div className="alert alert-info py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#EBF5FF', color: '#1E429F' }}>{info}</div>}

      {/* KPI Cards Grid */}
      <div className="row g-4 mb-4">
        {/* Locked Accounts */}
        <div className="col-12 col-md-4">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-danger"><UserX size={24} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Locked Accounts</span>
              <h5 className="fw-bold mb-0 text-danger">{sec.locked_accounts_count} Accounts</h5>
            </div>
          </div>
        </div>
        {/* Failed Login Attempts */}
        <div className="col-12 col-md-4">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-warning"><ShieldAlert size={24} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Failed Login Attempts</span>
              <h5 className="fw-bold mb-0 text-warning">{sec.failed_attempts_total} Total</h5>
            </div>
          </div>
        </div>
        {/* Suspicious Activities */}
        <div className="col-12 col-md-4">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-info"><Clock size={24} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Auth Events (Suspicious/Fails)</span>
              <h5 className="fw-bold mb-0 text-info">{sec.suspicious_activities_count} events</h5>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {/* Locked Accounts List */}
        <div className="col-12 col-lg-6">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ borderRadius: '16px', minHeight: '350px' }}>
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2"><UserX size={18} className="text-danger" /> Locked Accounts Directory</h6>
            <div className="table-responsive" style={{ maxHeight: '250px', overflowY: 'auto' }}>
              <table className="table align-middle table-hover mb-0">
                <thead>
                  <tr className="text-muted small">
                    <th>User</th>
                    <th className="text-center">Failed Entries</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sec.locked_accounts.length > 0 ? (
                    sec.locked_accounts.map(u => (
                      <tr key={u.id}>
                        <td>
                          <div className="fw-bold text-dark small">{u.full_name}</div>
                          <div className="text-muted small">{u.email}</div>
                        </td>
                        <td className="text-center text-danger fw-bold">{u.failed_attempts}</td>
                        <td className="text-end">
                          <div className="d-flex justify-content-end gap-1.5">
                            <button className="btn btn-sm btn-outline-success py-1 px-2.5 small d-flex align-items-center gap-1" onClick={() => handleUnlock(u.id, u.email)}>
                              <Unlock size={12} /> Unlock Account
                            </button>
                            <button className="btn btn-sm btn-outline-danger py-1 px-2.5 small d-flex align-items-center gap-1" onClick={() => handleForceLogout(u.id, u.email)}>
                              <LogOut size={12} /> Force Logout
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan="3" className="text-center py-5 text-muted small">No accounts locked out currently.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Suspicious Auth Log Events */}
        <div className="col-12 col-lg-6">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ borderRadius: '16px', minHeight: '350px' }}>
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2"><ShieldAlert size={18} className="text-warning" /> Recent Suspicious Activities</h6>
            <div className="d-flex flex-column gap-2" style={{ maxHeight: '250px', overflowY: 'auto' }}>
              {sec.suspicious_activities.length > 0 ? (
                sec.suspicious_activities.map(log => (
                  <div key={log.id} className="border-bottom pb-2">
                    <div className="d-flex justify-content-between align-items-start">
                      <span className="small fw-bold text-danger">{log.action}</span>
                      <span className="small text-muted">{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                    <span className="small text-muted d-block mt-0.5">User: {log.user_name}</span>
                  </div>
                ))
              ) : (
                <div className="text-center py-5 text-muted small">No suspicious activity log events recorded.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Standard Login History */}
      <div className="row g-4 mt-2">
        <div className="col-12">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ borderRadius: '16px' }}>
            <h6 className="fw-bold mb-4 d-flex align-items-center gap-2"><Clock size={18} className="text-primary" /> Active Login History Logs</h6>
            <div className="table-responsive">
              <table className="table align-middle table-hover mb-0">
                <thead>
                  <tr className="text-muted small bg-light">
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="py-3">Email Address</th>
                    <th className="py-3">User Name</th>
                    <th className="py-3">Authentication Event</th>
                    <th className="px-4 py-3 text-end">Client IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {loginHistory.length > 0 ? (
                    loginHistory.map(hist => (
                      <tr key={hist.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td className="px-4 py-3 text-muted small">{new Date(hist.timestamp).toLocaleString()}</td>
                        <td className="py-3 text-dark fw-bold">{hist.user_email}</td>
                        <td className="py-3 text-muted small">{hist.user_name}</td>
                        <td className="py-3">
                          <span className={`badge px-2.5 py-1 ${
                            hist.action === 'OTP_LOGIN_SUCCESS' ? 'bg-success' : 'bg-warning'
                          }`} style={{ fontSize: '0.75rem' }}>{hist.action}</span>
                        </td>
                        <td className="px-4 py-3 text-end text-muted font-monospace small">{hist.ip_address || 'Internal'}</td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan="5" className="text-center py-5 text-muted small">No login history log recorded.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSecurity;
