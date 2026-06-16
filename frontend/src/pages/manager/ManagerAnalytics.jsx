import React, { useEffect, useState } from 'react';
import managerApi from '../../api/managerApi';
import { 
  BarChart3, PieChart, TrendingUp, Users, DollarSign, 
  Eye, RefreshCw, AlertCircle, FileText
} from 'lucide-react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { 
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, 
  ArcElement, Title, Tooltip, Legend 
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const ManagerAnalytics = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const statsData = await managerApi.getDashboardStats();
      setStats(statsData);
    } catch (err) {
      setError('Failed to load manager analytics data.');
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
        <div className="spinner-border text-primary" role="status" style={{ color: 'var(--primary)' }}>
          <span className="visually-hidden">Loading Analytics...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-danger shadow-sm">{error}</div>;
  }

  const counters = stats?.counters || {
    pending_approvals: 0,
    approved_requests: 0,
    rejected_requests: 0,
    team_expense_total: 0,
    team_advance_total: 0
  };

  const chartCategories = stats?.charts?.category_spending || {};
  const chartMonthly = stats?.charts?.monthly_approvals || [];
  const employeeAnalytics = stats?.employee_analytics || [];

  const filteredEmployees = employeeAnalytics.filter(emp =>
    emp.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Monthly approvals trend chart data
  const monthlyData = {
    labels: chartMonthly.map(m => m.month),
    datasets: [
      {
        label: 'Approvals Actioned',
        data: chartMonthly.map(m => m.count),
        backgroundColor: 'rgba(132, 94, 194, 0.7)',
        borderColor: '#845EC2',
        borderWidth: 1.5,
        borderRadius: 6,
      }
    ]
  };

  // Category spending chart data
  const categoriesData = {
    labels: Object.keys(chartCategories).map(cat => cat.toUpperCase()),
    datasets: [
      {
        data: Object.values(chartCategories),
        backgroundColor: [
          '#845EC2', // Deep Purple
          '#00C9A7', // Turquoise
          '#77A6F7', // Soft Blue
          '#FFCCBC', // Soft Peach
          '#A78D78', // Taupe
          '#E2E8F0', // Slate Gray
        ],
        borderWidth: 1,
        borderColor: '#ffffff'
      }
    ]
  };

  // Employee Approved Totals Comparison Data
  const employeeComparisonData = {
    labels: filteredEmployees.map(emp => emp.full_name),
    datasets: [
      {
        label: 'Approved Expenses (₹)',
        data: filteredEmployees.map(emp => emp.total_expense_approved),
        backgroundColor: '#845EC2',
        borderColor: '#714fa3',
        borderWidth: 1,
        borderRadius: 4,
      },
      {
        label: 'Approved Cash Advances (₹)',
        data: filteredEmployees.map(emp => emp.total_advance_approved),
        backgroundColor: '#00C9A7',
        borderColor: '#00b092',
        borderWidth: 1,
        borderRadius: 4,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: '#3C2C54', font: { weight: '600' } }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#796696' }
      },
      y: {
        grid: { color: '#E6E4EC' },
        ticks: { color: '#796696' },
        suggestedMax: 5
      }
    }
  };

  const doubleBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: { color: '#3C2C54', font: { weight: '600' } }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#796696' }
      },
      y: {
        grid: { color: '#E6E4EC' },
        ticks: { color: '#796696' }
      }
    }
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#3C2C54', boxWidth: 12, font: { size: 11, weight: '500' } }
      }
    }
  };

  const hasCategoryData = Object.keys(chartCategories).length > 0;

  return (
    <div className="container-fluid py-2 animate-fade-in">
      
      {/* Title Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Team Analytics</h4>
          <p className="text-muted small mb-0">Inspect category breakdown, monthly trends, and team member spend activities</p>
        </div>
        <button 
          className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1.5"
          onClick={fetchStats}
          style={{ borderRadius: '8px' }}
        >
          <RefreshCw size={14} /> Refresh Data
        </button>
      </div>

      {/* Row 1: Context Cards */}
      <div className="row g-4 mb-4">
        {/* Approved Expenses */}
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm p-3 bg-white d-flex flex-row align-items-center gap-3" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <div className="icon-box icon-box-success" style={{ padding: '10px', borderRadius: '12px' }}>
              <DollarSign size={24} />
            </div>
            <div>
              <span className="text-muted small fw-semibold d-block">Approved Claims</span>
              <h5 className="fw-bold mb-0 text-dark">₹{counters.team_expense_total?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h5>
            </div>
          </div>
        </div>

        {/* Approved Advances */}
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm p-3 bg-white d-flex flex-row align-items-center gap-3" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <div className="icon-box icon-box-info" style={{ padding: '10px', borderRadius: '12px' }}>
              <TrendingUp size={24} />
            </div>
            <div>
              <span className="text-muted small fw-semibold d-block">Approved Advances</span>
              <h5 className="fw-bold mb-0 text-dark">₹{counters.team_advance_total?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h5>
            </div>
          </div>
        </div>

        {/* Active Members */}
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm p-3 bg-white d-flex flex-row align-items-center gap-3" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <div className="icon-box icon-box-primary" style={{ padding: '10px', borderRadius: '12px' }}>
              <Users size={24} />
            </div>
            <div>
              <span className="text-muted small fw-semibold d-block">Team Size</span>
              <h5 className="fw-bold mb-0 text-dark">{employeeAnalytics.length} Reports</h5>
            </div>
          </div>
        </div>

        {/* Actioned Total */}
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm p-3 bg-white d-flex flex-row align-items-center gap-3" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <div className="icon-box icon-box-warning" style={{ padding: '10px', borderRadius: '12px' }}>
              <BarChart3 size={24} />
            </div>
            <div>
              <span className="text-muted small fw-semibold d-block">Actioned Requests</span>
              <h5 className="fw-bold mb-0 text-dark">{counters.approved_requests + counters.rejected_requests} Total</h5>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Charts (Monthly trend & Category breakdown) */}
      <div className="row g-4 mb-5">
        {/* Monthly Trend */}
        <div className="col-12 col-lg-8">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ height: '380px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <h6 className="fw-bold text-dark mb-4 d-flex align-items-center gap-2">
              <TrendingUp size={18} className="text-primary" /> Approval Activities Trend (Last 6 Months)
            </h6>
            <div className="position-relative flex-grow-1" style={{ height: '260px' }}>
              {chartMonthly.length > 0 ? (
                <Bar data={monthlyData} options={chartOptions} />
              ) : (
                <div className="d-flex align-items-center justify-content-center h-100 text-muted small">No monthly trend logs available.</div>
              )}
            </div>
          </div>
        </div>

        {/* Category breakdown */}
        <div className="col-12 col-lg-4">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ height: '380px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <h6 className="fw-bold text-dark mb-4 d-flex align-items-center gap-2">
              <PieChart size={18} className="text-primary" /> Category Spending Breakdown
            </h6>
            <div className="position-relative flex-grow-1 d-flex align-items-center justify-content-center" style={{ height: '260px' }}>
              {hasCategoryData ? (
                <Doughnut data={categoriesData} options={pieOptions} />
              ) : (
                <div className="text-center text-muted small">
                  <AlertCircle size={28} className="text-muted mb-2 d-block mx-auto" />
                  No approved team expenses yet.<br/>Approved claims display category analytics.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section: Employee Analytics Table & Graph */}
      <div className="row g-4 mb-5">
        
        {/* Graph: Spend Comparison */}
        <div className="col-12 col-xl-5">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ height: '420px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <h6 className="fw-bold text-dark mb-2">Team Spend & Advances by Employee</h6>
            <p className="text-muted small mb-4">Approved totals per team member</p>
            <div className="position-relative flex-grow-1" style={{ height: '280px' }}>
              {filteredEmployees.length > 0 ? (
                <Bar data={employeeComparisonData} options={doubleBarOptions} />
              ) : (
                <div className="d-flex align-items-center justify-content-center h-100 text-muted small">
                  No reporting team members found.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Table: Employee details */}
        <div className="col-12 col-xl-7">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ height: '420px', borderRadius: '16px', border: '1px solid var(--border-color)', overflowY: 'auto' }}>
            <div className="d-flex justify-content-between align-items-start mb-2 flex-wrap gap-2">
              <div>
                <h6 className="fw-bold text-dark mb-0">Team Member Activity Overview</h6>
                <p className="text-muted small mb-0">Request tracking & spends per reporting employee</p>
              </div>
              <input 
                type="text" 
                className="form-control form-control-sm py-1.5 px-3 border" 
                placeholder="Search employee..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ maxWidth: '200px', borderRadius: '8px' }}
              />
            </div>
            
            <div className="table-responsive">
              <table className="table align-middle table-hover mb-0">
                <thead>
                  <tr className="text-muted small" style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <th className="py-2.5">Employee</th>
                    <th className="py-2.5 text-center">Pending</th>
                    <th className="py-2.5 text-center">Actioned (App/Rej)</th>
                    <th className="py-2.5 text-end">Approved Claims</th>
                    <th className="py-2.5 text-end">Approved Advances</th>
                    <th className="py-2.5 text-center">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.length > 0 ? (
                    filteredEmployees.map(emp => (
                      <tr key={emp.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td className="py-2.5">
                          <div className="fw-bold text-dark" style={{ fontSize: '0.9rem' }}>{emp.full_name}</div>
                          <div className="text-muted small" style={{ fontSize: '0.75rem' }}>{emp.email}</div>
                        </td>
                        <td className="text-center py-2.5">
                          {emp.total_pending > 0 ? (
                            <span className="badge bg-warning rounded-pill px-2.5 py-1" style={{ fontSize: '0.7rem' }}>{emp.total_pending}</span>
                          ) : (
                            <span className="text-muted small">-</span>
                          )}
                        </td>
                        <td className="text-center py-2.5" style={{ fontSize: '0.85rem' }}>
                          <span className="text-success fw-semibold">{emp.total_approved}</span>
                          <span className="text-muted mx-1">/</span>
                          <span className="text-danger fw-semibold">{emp.total_rejected}</span>
                        </td>
                        <td className="text-end fw-semibold text-dark py-2.5" style={{ fontSize: '0.85rem' }}>
                          ₹{emp.total_expense_approved.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </td>
                        <td className="text-end fw-semibold text-dark py-2.5" style={{ fontSize: '0.85rem' }}>
                          ₹{emp.total_advance_approved.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </td>
                        <td className="text-center py-2.5">
                          <button 
                            className="btn btn-sm btn-outline-secondary p-1 border-0 rounded-circle"
                            onClick={() => setSelectedEmployee(emp)}
                            title="View category breakdown"
                          >
                            <Eye size={16} className="text-primary" />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted small">
                        No team members report to you.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

      {/* Detailed Employee Stats Modal */}
      {selectedEmployee && (
        <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0, 0, 0, 0.4)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3" style={{ borderTopLeftRadius: '16px', borderTopRightRadius: '16px' }}>
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2">
                  <Users size={20} className="text-primary" />
                  {selectedEmployee.full_name}'s Stats
                </h5>
                <button type="button" className="btn-close" onClick={() => setSelectedEmployee(null)}></button>
              </div>
              <div className="modal-body p-4">
                <p className="text-muted small mb-4">Detailed category breakdown of requests submitted by {selectedEmployee.full_name} ({selectedEmployee.email}).</p>
                
                <div className="table-responsive">
                  <table className="table table-sm table-borderless align-middle mb-4">
                    <thead>
                      <tr className="text-muted small" style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <th>Category</th>
                        <th className="text-center">Pending</th>
                        <th className="text-center">Approved</th>
                        <th className="text-center">Rejected</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td className="fw-semibold py-2">Pre-Approval</td>
                        <td className="text-center text-warning fw-bold">{selectedEmployee.pre_approval.pending}</td>
                        <td className="text-center text-success fw-bold">{selectedEmployee.pre_approval.approved}</td>
                        <td className="text-center text-danger fw-bold">{selectedEmployee.pre_approval.rejected}</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td className="fw-semibold py-2">Expense Claim (Post)</td>
                        <td className="text-center text-warning fw-bold">{selectedEmployee.expense.pending}</td>
                        <td className="text-center text-success fw-bold">{selectedEmployee.expense.approved}</td>
                        <td className="text-center text-danger fw-bold">{selectedEmployee.expense.rejected}</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td className="fw-semibold py-2">Cash Advance</td>
                        <td className="text-center text-warning fw-bold">{selectedEmployee.advance.pending}</td>
                        <td className="text-center text-success fw-bold">{selectedEmployee.advance.approved}</td>
                        <td className="text-center text-danger fw-bold">{selectedEmployee.advance.rejected}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="row g-3">
                  <div className="col-6">
                    <div className="p-3 bg-light rounded-3 text-center">
                      <span className="text-muted small d-block mb-1">Approved Claims</span>
                      <span className="fw-bold text-dark">₹{selectedEmployee.total_expense_approved.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-3 bg-light rounded-3 text-center">
                      <span className="text-muted small d-block mb-1">Approved Advances</span>
                      <span className="fw-bold text-dark">₹{selectedEmployee.total_advance_approved.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer border-0 p-3 bg-light" style={{ borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px' }}>
                <button type="button" className="btn btn-primary w-100 py-2 border-0" onClick={() => setSelectedEmployee(null)}>Close Overview</button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ManagerAnalytics;
