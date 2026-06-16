import React, { useEffect, useState } from 'react';
import financeApi from '../../api/financeApi';
import { 
  CreditCard, ArrowLeftRight, Landmark, Coins, AlertTriangle, 
  TrendingUp, FileText, CheckCircle2, ShieldCheck, RefreshCw, Clock, AlertCircle
} from 'lucide-react';
import { Line, Doughnut } from 'react-chartjs-2';
import { 
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Title, Tooltip, Legend 
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend);

const FinanceDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await financeApi.getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch finance dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="spinner-border text-teal" role="status" style={{ color: '#059669' }}>
          <span className="visually-hidden">Loading Finance Dashboard...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-danger shadow-sm">{error}</div>;
  }

  // Monthly Outflows Line Chart
  const months = stats?.monthly_reimbursements?.map(m => m.month) || [];
  const reimbs = stats?.monthly_reimbursements?.map(m => m.total) || [];
  const advances = stats?.monthly_advance_releases?.map(m => m.total) || [];

  const trendData = {
    labels: months,
    datasets: [
      {
        label: 'Reimbursements (₹)',
        data: reimbs,
        borderColor: '#059669', // Emerald Green
        backgroundColor: 'rgba(5, 150, 105, 0.1)',
        tension: 0.3,
        fill: true
      },
      {
        label: 'Advance Releases (₹)',
        data: advances,
        borderColor: '#1E3A8A', // Navy Blue
        backgroundColor: 'rgba(30, 58, 138, 0.1)',
        tension: 0.3,
        fill: true
      }
    ]
  };

  // Category spending Doughnut Chart
  const categories = stats?.category_spending || [];
  const catLabels = categories.map(c => c.category);
  const catTotals = categories.map(c => c.total);

  const categoryData = {
    labels: catLabels,
    datasets: [
      {
        data: catTotals,
        backgroundColor: [
          '#059669', // Emerald Green
          '#1E3A8A', // Navy Blue
          '#3B82F6', // Blue
          '#F59E0B', // Amber
          '#EF4444', // Red
          '#6B7280'  // Silver/Gray
        ],
        borderWidth: 1
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: '#1E293B', font: { weight: '600' } }
      }
    },
    scales: {
      x: {
        grid: { display: false }
      },
      y: {
        grid: { color: '#E2E8F0' }
      }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 12, font: { size: 11 } }
      }
    }
  };

  return (
    <div className="container-fluid py-2">
      
      {/* Title Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Finance Control Center</h4>
          <p className="text-muted small mb-0">Financial Verification, Cash Releases & Settlement Auditing</p>
        </div>
        <button 
          className="btn btn-outline-success btn-sm d-flex align-items-center gap-2"
          onClick={fetchStats}
          style={{ borderColor: '#059669', color: '#059669', borderRadius: '8px' }}
        >
          <RefreshCw size={14} /> Refresh Analytics
        </button>
      </div>

      {/* KPI Cards Row 1 */}
      <div className="row g-4 mb-4">
        {/* Pending Reimbursements */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: '16px' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Pending Reimbursements</span>
              <div className="p-2 bg-emerald-soft rounded text-emerald" style={{ backgroundColor: 'rgba(5,150,105,0.1)', color: '#059669' }}>
                <CreditCard size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1 text-dark">{stats?.pending_reimbursements || 0}</h3>
            <span className="text-emerald small">Verified & Awaiting Cash</span>
          </div>
        </div>

        {/* Pending Advances */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: '16px' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Pending Advances</span>
              <div className="p-2 bg-navy-soft rounded text-navy" style={{ backgroundColor: 'rgba(30,58,138,0.1)', color: '#1E3A8A' }}>
                <ArrowLeftRight size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1 text-dark">{stats?.pending_advance_requests || 0}</h3>
            <span className="text-navy small">Approved & Awaiting Release</span>
          </div>
        </div>

        {/* Pending Settlements */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: '16px' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Pending Settlements</span>
              <div className="p-2 bg-blue-soft rounded text-primary" style={{ backgroundColor: 'rgba(59,130,246,0.1)' }}>
                <Landmark size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1 text-dark">{stats?.pending_settlements || 0}</h3>
            <span className="text-primary small">Unverified Settlement Claims</span>
          </div>
        </div>

        {/* Total Paid Reimbursements */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: '16px' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Total Paid Claims</span>
              <div className="p-2 bg-emerald-soft rounded text-emerald" style={{ backgroundColor: 'rgba(5,150,105,0.1)', color: '#059669' }}>
                <Coins size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1 text-dark">₹{stats?.total_paid_reimbursements?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h3>
            <span className="text-emerald small">YTD Paid Claims</span>
          </div>
        </div>
      </div>

      {/* KPI Cards Row 2 */}
      <div className="row g-4 mb-4">
        {/* Total Released Advances */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: '16px' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Released Advances</span>
              <div className="p-2 bg-navy-soft rounded text-navy" style={{ backgroundColor: 'rgba(30,58,138,0.1)', color: '#1E3A8A' }}>
                <Coins size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1 text-dark">₹{stats?.total_released_advances?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h3>
            <span className="text-navy small">YTD Released Funds</span>
          </div>
        </div>

        {/* Outstanding Advances */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: '16px' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Outstanding Cash Value</span>
              <div className="p-2 bg-amber-soft rounded text-warning" style={{ backgroundColor: 'rgba(245,158,11,0.1)', color: '#D97706' }}>
                <Clock size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1 text-dark">₹{stats?.outstanding_advances?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h3>
            <span className="text-warning small">Unsettled Cash Active</span>
          </div>
        </div>

        {/* Overdue Settlements */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: '16px' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Overdue Settlements</span>
              <div className="p-2 bg-red-soft rounded text-danger" style={{ backgroundColor: 'rgba(239,68,68,0.1)', color: '#EF4444' }}>
                <AlertTriangle size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1 text-danger">{stats?.overdue_settlements || 0}</h3>
            <span className="text-danger small">Over 30 Days Aging Limit</span>
          </div>
        </div>

        {/* Duplicate Claim Warnings */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: '16px' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Duplicate Claim Alerts</span>
              <div className="p-2 bg-red-soft rounded text-danger" style={{ backgroundColor: 'rgba(239,68,68,0.1)', color: '#EF4444' }}>
                <AlertCircle size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1 text-danger">{stats?.duplicate_claim_alerts || 0}</h3>
            <span className="text-danger small">Fraud Audit Flags Active</span>
          </div>
        </div>
      </div>

      {/* Row 3: Charts */}
      <div className="row g-4 mb-4">
        {/* Monthly Payout Trend */}
        <div className="col-12 col-lg-8">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ height: '380px', borderRadius: '16px' }}>
            <h6 className="fw-bold text-dark mb-4 d-flex align-items-center gap-2">
              <TrendingUp size={18} className="text-emerald" style={{ color: '#059669' }} /> Payout & Cash Flow Trend
            </h6>
            <div className="position-relative flex-grow-1" style={{ height: '260px' }}>
              {months.length > 0 ? (
                <Line data={trendData} options={chartOptions} />
              ) : (
                <div className="d-flex align-items-center justify-content-center h-100 text-muted small">No outflow trend logs available.</div>
              )}
            </div>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="col-12 col-lg-4">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ height: '380px', borderRadius: '16px' }}>
            <h6 className="fw-bold text-dark mb-4 d-flex align-items-center gap-2">
              <Coins size={18} className="text-navy" style={{ color: '#1E3A8A' }} /> Category Spend Breakdown
            </h6>
            <div className="position-relative flex-grow-1 d-flex align-items-center justify-content-center" style={{ height: '260px' }}>
              {categories.length > 0 ? (
                <Doughnut data={categoryData} options={doughnutOptions} />
              ) : (
                <div className="text-center text-muted small">
                  <AlertCircle size={28} className="text-muted mb-2 d-block mx-auto" />
                  No approved claims available for category analysis.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Dynamic Widgets */}
      <div className="row g-4">
        {/* High Value & Exceptions */}
        <div className="col-12 col-xl-6">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ borderRadius: '16px', minHeight: '350px' }}>
            <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
              <AlertTriangle size={18} className="text-warning" style={{ color: '#D97706' }} /> High Value & Policy Exception Alerts
            </h6>
            <div className="table-responsive">
              <table className="table align-middle table-sm">
                <thead>
                  <tr className="text-muted small">
                    <th>Employee</th>
                    <th>Type / Category</th>
                    <th className="text-end">Amount</th>
                    <th>Status / Flag</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.high_value_requests?.map((req, idx) => (
                    <tr key={`hv-${idx}`}>
                      <td className="py-2 fw-semibold text-dark">{req.employee_name}</td>
                      <td>High-Value {req.type}</td>
                      <td className="text-end fw-bold text-danger">₹{req.amount.toLocaleString('en-IN')}</td>
                      <td><span className="badge bg-danger">Audit Required</span></td>
                    </tr>
                  ))}
                  {stats?.policy_exception_requests?.map((exc, idx) => (
                    <tr key={`exc-${idx}`}>
                      <td className="py-2 fw-semibold text-dark">{exc.employee_name}</td>
                      <td>Exception: {exc.category}</td>
                      <td className="text-end fw-bold text-warning">₹{exc.amount.toLocaleString('en-IN')}</td>
                      <td className="text-muted small">{exc.reason}</td>
                    </tr>
                  ))}
                  {(!stats?.high_value_requests?.length && !stats?.policy_exception_requests?.length) && (
                    <tr>
                      <td colSpan="4" className="text-center py-5 text-muted small">No exceptions or high-value items flagged.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Outstanding Advances & Recent Payments */}
        <div className="col-12 col-xl-6">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ borderRadius: '16px', minHeight: '350px' }}>
            <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
              <Clock size={18} className="text-navy" style={{ color: '#1E3A8A' }} /> Outstanding Cash Reminders
            </h6>
            <div className="table-responsive">
              <table className="table align-middle table-sm">
                <thead>
                  <tr className="text-muted small">
                    <th>Employee</th>
                    <th className="text-end">Owed Amount</th>
                    <th>Due Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.outstanding_advances_list?.map((adv, idx) => (
                    <tr key={`adv-${idx}`}>
                      <td className="py-2 fw-semibold text-dark">{adv.employee_name}</td>
                      <td className="text-end fw-bold text-dark">₹{adv.amount.toLocaleString('en-IN')}</td>
                      <td>{new Date(adv.due_date).toLocaleDateString()}</td>
                      <td>
                        <span className={`badge ${adv.status === 'ESCALATED' ? 'bg-danger' : 'bg-warning text-dark'}`}>
                          {adv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!stats?.outstanding_advances_list?.length && (
                    <tr>
                      <td colSpan="4" className="text-center py-5 text-muted small">No outstanding advance balances active.</td>
                    </tr>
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

export default FinanceDashboard;
