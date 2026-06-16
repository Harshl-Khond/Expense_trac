import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import { 
  Users, UserCheck, UserX, Lock, Shield, FileText, 
  Receipt, ArrowLeftRight, CreditCard, RefreshCw, 
  TrendingUp, Calendar, AlertCircle
} from 'lucide-react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { 
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, 
  ArcElement, PointElement, LineElement, Title, Tooltip, Legend 
} from 'chart.js';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, ArcElement, 
  PointElement, LineElement, Title, Tooltip, Legend
);

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const stats = await adminApi.getDashboardStats();
      setData(stats);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch dashboard stats.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleApprove = async (userId) => {
    try {
      await adminApi.approveUser(userId);
      fetchStats();
    } catch (err) {
      alert('Failed to approve user');
    }
  };

  const handleReject = async (userId) => {
    try {
      await adminApi.rejectUser(userId);
      fetchStats();
    } catch (err) {
      alert('Failed to reject user');
    }
  };

  const handleUnlock = async (userId) => {
    try {
      await adminApi.toggleUserLock(userId, false);
      fetchStats();
    } catch (err) {
      alert('Failed to unlock account');
    }
  };

  if (loading) {
    return (
      <div className="container-fluid py-2 animate-fade-in">
        {/* Page Header Skeleton */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div className="w-50">
            <div className="skeleton skeleton-title"></div>
            <div className="skeleton skeleton-text" style={{ width: '80%' }}></div>
          </div>
          <div className="skeleton" style={{ width: '120px', height: '35px' }}></div>
        </div>

        {/* KPI Cards Grid Skeleton - 12 Cards */}
        <div className="row g-3 mb-4">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div key={idx} className="col-6 col-sm-4 col-md-3 col-xl-2">
              <div className="card border-0 p-3 d-flex flex-row align-items-center gap-3 bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)', height: '78px' }}>
                <div className="skeleton skeleton-avatar flex-shrink-0"></div>
                <div className="flex-grow-1">
                  <div className="skeleton skeleton-text" style={{ width: '80%', height: '8px' }}></div>
                  <div className="skeleton skeleton-text" style={{ width: '50%', height: '14px', marginBottom: 0 }}></div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row Skeleton */}
        <div className="row g-4 mb-4">
          <div className="col-12 col-lg-6">
            <div className="card border-0 p-4 bg-white" style={{ height: '320px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
              <div className="skeleton skeleton-title" style={{ width: '40%' }}></div>
              <div className="skeleton skeleton-chart"></div>
            </div>
          </div>
          <div className="col-12 col-lg-6">
            <div className="card border-0 p-4 bg-white" style={{ height: '320px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
              <div className="skeleton skeleton-title" style={{ width: '45%' }}></div>
              <div className="skeleton skeleton-chart"></div>
            </div>
          </div>
        </div>

        {/* Tables Row Skeleton */}
        <div className="row g-4">
          <div className="col-12 col-xl-6">
            <div className="card border-0 p-4 bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)', minHeight: '350px' }}>
              <div className="skeleton skeleton-title" style={{ width: '30%' }}></div>
              <div className="d-flex flex-column gap-3 mt-3">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="skeleton skeleton-table-row"></div>
                ))}
              </div>
            </div>
          </div>
          <div className="col-12 col-md-6 col-xl-3">
             <div className="card border-0 p-4 bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)', minHeight: '350px' }}>
               <div className="skeleton skeleton-title" style={{ width: '50%' }}></div>
               <div className="d-flex flex-column gap-3 mt-3">
                 {Array.from({ length: 4 }).map((_, idx) => (
                   <div key={idx} className="skeleton skeleton-table-row"></div>
                 ))}
               </div>
             </div>
           </div>
           <div className="col-12 col-md-6 col-xl-3">
             <div className="card border-0 p-4 bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)', minHeight: '350px' }}>
               <div className="skeleton skeleton-title" style={{ width: '60%' }}></div>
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

  if (error) {
    return (
      <div className="alert alert-danger d-flex align-items-center gap-2 m-4 border-0" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>
        <AlertCircle size={20} />
        <div>{error}</div>
      </div>
    );
  }

  // Fallbacks if data is missing
  const stats = data || {};
  const charts = stats.charts || {};
  
  // Charts Configurations
  const userGrowthData = {
    labels: (charts.user_growth || []).map(d => d.month),
    datasets: [{
      label: 'Registrations',
      data: (charts.user_growth || []).map(d => d.count),
      backgroundColor: '#4F46E5',
      borderColor: '#4F46E5',
      borderWidth: 2,
      tension: 0.3,
      fill: false
    }]
  };

  const monthlyRequestsData = {
    labels: (charts.monthly_requests || []).map(d => d.month),
    datasets: [
      {
        label: 'Claims',
        data: (charts.monthly_requests || []).map(d => d.claims),
        backgroundColor: '#4F46E5',
        borderRadius: 4
      },
      {
        label: 'Advances',
        data: (charts.monthly_requests || []).map(d => d.advances),
        backgroundColor: '#0EA5E9',
        borderRadius: 4
      },
      {
        label: 'Settlements',
        data: (charts.monthly_requests || []).map(d => d.settlements),
        backgroundColor: '#10B981',
        borderRadius: 4
      }
    ]
  };

  const roleLabels = (charts.role_distribution || []).map(d => d.role);
  const roleCounts = (charts.role_distribution || []).map(d => d.count);
  const roleDistData = {
    labels: roleLabels,
    datasets: [{
      data: roleCounts,
      backgroundColor: ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#6366F1'],
      borderWidth: 1
    }]
  };

  const dauData = {
    labels: (charts.daily_active_users || []).map(d => d.date),
    datasets: [{
      label: 'Daily Active Logins',
      data: (charts.daily_active_users || []).map(d => d.active_users),
      borderColor: '#10B981',
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      fill: true,
      tension: 0.4,
      pointRadius: 4
    }]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { boxWidth: 12, font: { size: 11 } } }
    },
    scales: {
      x: { grid: { display: false } },
      y: { grid: { color: '#E2E8F0' }, ticks: { stepSize: 1 } }
    }
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">System Administration Control Center</h4>
          <p className="text-muted small mb-0">Unified platform health monitor, registrations queue, security telemetry and master data controls</p>
        </div>
        <button className="btn btn-primary btn-sm d-flex align-items-center gap-2" onClick={fetchStats}>
          <RefreshCw size={14} /> Refresh stats
        </button>
      </div>

      {/* KPI Cards Grid - 12 Cards */}
      <div className="row g-3 mb-4">
        {/* Total Users */}
        <div className="col-6 col-sm-4 col-md-3 col-xl-2">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-primary"><Users size={20} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Total Users</span>
              <h5 className="fw-bold mb-0">{stats.total_users || 0}</h5>
            </div>
          </div>
        </div>
        {/* Active Users */}
        <div className="col-6 col-sm-4 col-md-3 col-xl-2">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-success"><UserCheck size={20} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Active Users</span>
              <h5 className="fw-bold mb-0">{stats.active_users || 0}</h5>
            </div>
          </div>
        </div>
        {/* Pending Approvals */}
        <div className="col-6 col-sm-4 col-md-3 col-xl-2">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-warning"><UserX size={20} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Pending Approvals</span>
              <h5 className="fw-bold mb-0 text-warning">{stats.pending_users || 0}</h5>
            </div>
          </div>
        </div>
        {/* Locked Accounts */}
        <div className="col-6 col-sm-4 col-md-3 col-xl-2">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-danger"><Lock size={20} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Locked Accounts</span>
              <h5 className="fw-bold mb-0 text-danger">{stats.locked_users || 0}</h5>
            </div>
          </div>
        </div>
        {/* Employees */}
        <div className="col-6 col-sm-4 col-md-3 col-xl-2">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-info"><Shield size={20} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Employees</span>
              <h5 className="fw-bold mb-0">{stats.employees || 0}</h5>
            </div>
          </div>
        </div>
        {/* Managers */}
        <div className="col-6 col-sm-4 col-md-3 col-xl-2">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-primary"><Shield size={20} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Managers</span>
              <h5 className="fw-bold mb-0">{stats.managers || 0}</h5>
            </div>
          </div>
        </div>
        {/* Finance */}
        <div className="col-6 col-sm-4 col-md-3 col-xl-2">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-success"><Shield size={20} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Finance Users</span>
              <h5 className="fw-bold mb-0">{stats.finance || 0}</h5>
            </div>
          </div>
        </div>
        {/* Auditors */}
        <div className="col-6 col-sm-4 col-md-3 col-xl-2">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-info"><Shield size={20} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Auditors</span>
              <h5 className="fw-bold mb-0">{stats.auditors || 0}</h5>
            </div>
          </div>
        </div>
        {/* Expense Requests */}
        <div className="col-6 col-sm-4 col-md-3 col-xl-2">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-warning"><FileText size={20} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Expense Requests</span>
              <h5 className="fw-bold mb-0">{stats.total_claims || 0}</h5>
            </div>
          </div>
        </div>
        {/* Total Reimbursements */}
        <div className="col-6 col-sm-4 col-md-3 col-xl-2">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-success"><Receipt size={20} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Reimbursements</span>
              <h5 className="fw-bold mb-0">₹{(stats.total_reimbursements || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h5>
            </div>
          </div>
        </div>
        {/* Total Advances */}
        <div className="col-6 col-sm-4 col-md-3 col-xl-2">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-info"><ArrowLeftRight size={20} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Advances</span>
              <h5 className="fw-bold mb-0">₹{(stats.total_advances || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h5>
            </div>
          </div>
        </div>
        {/* Total Payments */}
        <div className="col-6 col-sm-4 col-md-3 col-xl-2">
          <div className="card kpi-card p-3 d-flex flex-row align-items-center gap-3">
            <div className="icon-box icon-box-primary"><CreditCard size={20} /></div>
            <div>
              <span className="text-muted small fw-semibold d-block">Total Paid</span>
              <h5 className="fw-bold mb-0">₹{(stats.total_payments || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h5>
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Charts - Row 1 */}
      <div className="row g-4 mb-4">
        {/* User Growth */}
        <div className="col-12 col-lg-6">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ height: '320px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2"><TrendingUp size={16} className="text-primary" /> User Registration Growth</h6>
            <div className="position-relative flex-grow-1" style={{ height: '220px' }}>
              <Line data={userGrowthData} options={chartOptions} />
            </div>
          </div>
        </div>
        {/* Monthly Requests */}
        <div className="col-12 col-lg-6">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ height: '320px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2"><FileText size={16} className="text-primary" /> Monthly Expense Requests Trend</h6>
            <div className="position-relative flex-grow-1" style={{ height: '220px' }}>
              <Bar data={monthlyRequestsData} options={chartOptions} />
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Charts - Row 2 */}
      <div className="row g-4 mb-4">
        {/* Role Distribution */}
        <div className="col-12 col-lg-4">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ height: '320px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2"><Shield size={16} className="text-primary" /> Role Distribution</h6>
            <div className="position-relative flex-grow-1 d-flex justify-content-center align-items-center" style={{ height: '220px' }}>
              {roleCounts.length > 0 ? (
                <Doughnut data={roleDistData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }} />
              ) : (
                <span className="text-muted small">No roles to analyze.</span>
              )}
            </div>
          </div>
        </div>
        {/* System Usage Trend */}
        <div className="col-12 col-lg-8">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ height: '320px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2"><Calendar size={16} className="text-primary" /> Daily Active Users (DAU Logins)</h6>
            <div className="position-relative flex-grow-1" style={{ height: '220px' }}>
              <Line data={dauData} options={chartOptions} />
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Approval Queues and Widgets */}
      <div className="row g-4">
        {/* Pending Approvals */}
        <div className="col-12 col-xl-6">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)', minHeight: '350px' }}>
            <h6 className="fw-bold mb-3">Pending User Approval Queue</h6>
            <div className="table-responsive">
              <table className="table align-middle table-hover">
                <thead>
                  <tr className="text-muted small">
                    <th>Name</th>
                    <th>Email</th>
                    <th>Date Registered</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(stats.pending_approvals || []).length > 0 ? (
                    (stats.pending_approvals || []).map(u => (
                      <tr key={u.id}>
                        <td><span className="fw-bold text-dark">{u.full_name}</span></td>
                        <td>{u.email}</td>
                        <td className="small text-muted">{new Date(u.created_at).toLocaleDateString()}</td>
                        <td className="text-center">
                          <button className="btn btn-sm btn-success me-2 py-1 px-2.5 small" onClick={() => handleApprove(u.id)}>Approve</button>
                          <button className="btn btn-sm btn-outline-danger py-1 px-2.5 small" onClick={() => handleReject(u.id)}>Reject</button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan="4" className="text-center py-4 text-muted small">No pending registrations requiring approval.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Locked Accounts */}
        <div className="col-12 col-md-6 col-xl-3">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)', minHeight: '350px' }}>
            <h6 className="fw-bold mb-3">Locked Accounts</h6>
            <div className="table-responsive" style={{ maxHeight: '250px', overflowY: 'auto' }}>
              <table className="table align-middle table-hover mb-0">
                <thead>
                  <tr className="text-muted small">
                    <th>User</th>
                    <th className="text-center">Attempts</th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(stats.locked_accounts || []).length > 0 ? (
                    (stats.locked_accounts || []).map(u => (
                      <tr key={u.id}>
                        <td>
                          <div className="fw-bold text-dark small">{u.full_name}</div>
                          <div className="text-muted small">{u.email}</div>
                        </td>
                        <td className="text-center text-danger fw-bold">{u.failed_attempts || 5}</td>
                        <td className="text-center">
                          <button className="btn btn-sm btn-outline-primary py-1 px-2 small" onClick={() => handleUnlock(u.id)}>Unlock</button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan="3" className="text-center py-4 text-muted small">No accounts locked out currently.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Recent Admin Activities */}
        <div className="col-12 col-md-6 col-xl-3">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)', minHeight: '350px' }}>
            <h6 className="fw-bold mb-3">Recent Admin Activities</h6>
            <div className="d-flex flex-column gap-3" style={{ maxHeight: '250px', overflowY: 'auto' }}>
              {(stats.recent_admin_activities || []).length > 0 ? (
                (stats.recent_admin_activities || []).map(act => (
                  <div key={act.id} className="border-bottom pb-2">
                    <span className="small d-block text-muted">{new Date(act.timestamp).toLocaleString()}</span>
                    <span className="small fw-semibold text-dark d-block text-truncate" title={act.action}>{act.action}</span>
                    <span className="small text-muted">By: {act.user_name}</span>
                  </div>
                ))
              ) : (
                <span className="text-muted text-center py-4 small">No recent administrative logs.</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
