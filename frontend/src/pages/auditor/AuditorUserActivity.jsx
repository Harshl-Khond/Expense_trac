import React, { useEffect, useState } from 'react';
import apiClient from '../../api/apiClient';
import { RefreshCw, Search, Users, ShieldAlert, Award, CreditCard, ChevronLeft, ChevronRight } from 'lucide-react';

const AuditorUserActivity = () => {
  const [activityData, setActivityData] = useState({ employee_activity: [], manager_activity: [], finance_activity: [], admin_activity: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState('employee');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchActivity = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/auditor/user-activity');
      setActivityData(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch user activity monitoring data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivity();
  }, []);

  const currentEmployeeData = activityData.employee_activity.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const currentManagerData = activityData.manager_activity.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const currentFinanceData = activityData.finance_activity.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const currentAdminData = activityData.admin_activity.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1 text-primary">User Activity Monitoring</h4>
          <p className="text-muted small mb-0">Track compliance performance parameters across all organizational hierarchy levels</p>
        </div>
        <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2" onClick={fetchActivity}>
          <RefreshCw size={16} /> Refresh Data
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4 border-bottom border-secondary">
        <li className="nav-item">
          <button 
            className={`nav-link border-0 border-bottom px-4 py-2.5 d-flex align-items-center gap-2 bg-transparent ${activeSection === 'employee' ? 'active border-primary text-primary fw-bold' : 'text-muted'}`}
            onClick={() => { setActiveSection('employee'); setCurrentPage(1); }}
          >
            <Users size={18} /> Employee Activity
          </button>
        </li>
        <li className="nav-item">
          <button 
            className={`nav-link border-0 border-bottom px-4 py-2.5 d-flex align-items-center gap-2 bg-transparent ${activeSection === 'manager' ? 'active border-primary text-primary fw-bold' : 'text-muted'}`}
            onClick={() => { setActiveSection('manager'); setCurrentPage(1); }}
          >
            <Award size={18} /> Manager Approvals
          </button>
        </li>
        <li className="nav-item">
          <button 
            className={`nav-link border-0 border-bottom px-4 py-2.5 d-flex align-items-center gap-2 bg-transparent ${activeSection === 'finance' ? 'active border-primary text-primary fw-bold' : 'text-muted'}`}
            onClick={() => { setActiveSection('finance'); setCurrentPage(1); }}
          >
            <CreditCard size={18} /> Finance Specialized Actions
          </button>
        </li>
        <li className="nav-item">
          <button 
            className={`nav-link border-0 border-bottom px-4 py-2.5 d-flex align-items-center gap-2 bg-transparent ${activeSection === 'admin' ? 'active border-primary text-primary fw-bold' : 'text-muted'}`}
            onClick={() => { setActiveSection('admin'); setCurrentPage(1); }}
          >
            <ShieldAlert size={18} /> Admin Controls
          </button>
        </li>
      </ul>

      <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : activeSection === 'employee' ? (
          /* Employee Grid */
          <div>
            <h5 className="fw-bold mb-3">Employee Claims & Submissions</h5>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>User ID</th>
                    <th>Full Name</th>
                    <th>Email Address</th>
                    <th className="text-center">Claims Submitted</th>
                    <th className="text-center">Advances Requested</th>
                    <th className="text-center">Settlements Reconciled</th>
                    <th className="text-center">Account Status</th>
                  </tr>
                </thead>
                <tbody>
                  {currentEmployeeData.map((emp) => (
                    <tr key={emp.user_id}>
                      <td><span className="fw-semibold text-muted">#USR-{String(emp.user_id).padStart(4, '0')}</span></td>
                      <td><span className="fw-bold">{emp.full_name}</span></td>
                      <td>{emp.email}</td>
                      <td className="text-center fw-semibold text-primary">{emp.claims_submitted}</td>
                      <td className="text-center fw-semibold text-info">{emp.advances_requested}</td>
                      <td className="text-center fw-semibold text-success">{emp.settlements_submitted}</td>
                      <td className="text-center">
                        <span className={`badge ${emp.is_active ? 'bg-success text-white' : 'bg-danger text-white'} px-2 py-1 rounded-pill`}>
                          {emp.is_active ? 'ACTIVE' : 'DEACTIVATED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {activityData.employee_activity.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3 bg-white">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, activityData.employee_activity.length)} of {activityData.employee_activity.length} entries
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
                    disabled={currentPage === Math.ceil(activityData.employee_activity.length / itemsPerPage)}
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    style={{ borderRadius: '8px' }}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : activeSection === 'manager' ? (
          /* Manager Grid */
          <div>
            <h5 className="fw-bold mb-3">Manager Approval Performance Matrix</h5>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>User ID</th>
                    <th>Full Name</th>
                    <th>Email Address</th>
                    <th className="text-center">Approvals Processed</th>
                    <th className="text-center">Rejections Processed</th>
                    <th className="text-center">Clarifications Triggered</th>
                    <th className="text-center">Account Status</th>
                  </tr>
                </thead>
                <tbody>
                  {currentManagerData.map((mgr) => (
                    <tr key={mgr.user_id}>
                      <td><span className="fw-semibold text-muted">#USR-{String(mgr.user_id).padStart(4, '0')}</span></td>
                      <td><span className="fw-bold">{mgr.full_name}</span></td>
                      <td>{mgr.email}</td>
                      <td className="text-center fw-semibold text-success">{mgr.approvals}</td>
                      <td className="text-center fw-semibold text-danger">{mgr.rejections}</td>
                      <td className="text-center fw-semibold text-warning">{mgr.clarifications}</td>
                      <td className="text-center">
                        <span className={`badge ${mgr.is_active ? 'bg-success text-white' : 'bg-danger text-white'} px-2 py-1 rounded-pill`}>
                          {mgr.is_active ? 'ACTIVE' : 'DEACTIVATED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {activityData.manager_activity.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3 bg-white">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, activityData.manager_activity.length)} of {activityData.manager_activity.length} entries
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
                    disabled={currentPage === Math.ceil(activityData.manager_activity.length / itemsPerPage)}
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    style={{ borderRadius: '8px' }}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : activeSection === 'finance' ? (
          /* Finance Grid */
          <div>
            <h5 className="fw-bold mb-3">Finance Specialized Actions Tracking</h5>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>User ID</th>
                    <th>Full Name</th>
                    <th>Email Address</th>
                    <th className="text-center">Bulk Payouts Executed</th>
                    <th className="text-center">Settlement Audits Verified</th>
                    <th className="text-center">Account Status</th>
                  </tr>
                </thead>
                <tbody>
                  {currentFinanceData.map((fin) => (
                    <tr key={fin.user_id}>
                      <td><span className="fw-semibold text-muted">#USR-{String(fin.user_id).padStart(4, '0')}</span></td>
                      <td><span className="fw-bold">{fin.full_name}</span></td>
                      <td>{fin.email}</td>
                      <td className="text-center fw-semibold text-success">{fin.payments_processed}</td>
                      <td className="text-center fw-semibold text-primary">{fin.settlements_verified}</td>
                      <td className="text-center">
                        <span className={`badge ${fin.is_active ? 'bg-success text-white' : 'bg-danger text-white'} px-2 py-1 rounded-pill`}>
                          {fin.is_active ? 'ACTIVE' : 'DEACTIVATED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {activityData.finance_activity.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3 bg-white">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, activityData.finance_activity.length)} of {activityData.finance_activity.length} entries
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
                    disabled={currentPage === Math.ceil(activityData.finance_activity.length / itemsPerPage)}
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    style={{ borderRadius: '8px' }}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Admin Grid */
          <div>
            <h5 className="fw-bold mb-3">Admin Overrides & Config Logs</h5>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>User ID</th>
                    <th>Full Name</th>
                    <th>Email Address</th>
                    <th className="text-center">Admin System Logs Actioned</th>
                    <th className="text-center">Account Status</th>
                  </tr>
                </thead>
                <tbody>
                  {currentAdminData.map((adm) => (
                    <tr key={adm.user_id}>
                      <td><span className="fw-semibold text-muted">#USR-{String(adm.user_id).padStart(4, '0')}</span></td>
                      <td><span className="fw-bold">{adm.full_name}</span></td>
                      <td>{adm.email}</td>
                      <td className="text-center fw-semibold text-danger">{adm.configuration_logs}</td>
                      <td className="text-center">
                        <span className={`badge ${adm.is_active ? 'bg-success text-white' : 'bg-danger text-white'} px-2 py-1 rounded-pill`}>
                          {adm.is_active ? 'ACTIVE' : 'DEACTIVATED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {activityData.admin_activity.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3 bg-white">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, activityData.admin_activity.length)} of {activityData.admin_activity.length} entries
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
                    disabled={currentPage === Math.ceil(activityData.admin_activity.length / itemsPerPage)}
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    style={{ borderRadius: '8px' }}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditorUserActivity;
