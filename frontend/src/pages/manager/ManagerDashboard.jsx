import React, { useEffect, useState } from 'react';
import managerApi from '../../api/managerApi';
import { 
  Hourglass, CheckCircle2, XCircle, Wallet, 
  ArrowUpRight, ArrowLeftRight 
} from 'lucide-react';

const ManagerDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const statsData = await managerApi.getDashboardStats();
        setStats(statsData);
      } catch (err) {
        setError('Failed to load manager dashboard statistics.');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="spinner-border text-primary" role="status" style={{ color: 'var(--primary)' }}>
          <span className="visually-hidden">Loading Dashboard...</span>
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
    pending_advances: 0,
    pending_expenses: 0,
    pending_pre_approvals: 0,
    team_expense_total: 0,
    team_advance_total: 0
  };

  const categoryStats = stats?.category_stats || {
    pre_approval: { pending: 0, approved: 0, rejected: 0 },
    expense: { pending: 0, approved: 0, rejected: 0 },
    advance: { pending: 0, approved: 0, rejected: 0 }
  };

  const employeeAnalytics = stats?.employee_analytics || [];

  const renderCategoryStatsCard = (title, label, badgeStyle, data) => (
    <div className="col-12 col-md-4">
      <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
        <div className="d-flex align-items-center justify-content-between mb-3">
          <span className="fw-bold text-dark" style={{ fontSize: '0.95rem' }}>{title}</span>
          <span className="badge px-2.5 py-1.5" style={{ borderRadius: '6px', fontSize: '0.75rem', fontWeight: '700', ...badgeStyle }}>{label}</span>
        </div>
        <div className="d-flex justify-content-around text-center py-3 rounded-3" style={{ backgroundColor: '#F8FAFC' }}>
          <div>
            <span className="text-muted small d-block mb-1" style={{ fontSize: '0.8rem' }}>Pending</span>
            <span className="fw-bold text-warning fs-5">{data.pending}</span>
          </div>
          <div className="vr" style={{ height: '35px', margin: 'auto 0', color: '#E2E8F0' }}></div>
          <div>
            <span className="text-muted small d-block mb-1" style={{ fontSize: '0.8rem' }}>Approved</span>
            <span className="fw-bold text-success fs-5">{data.approved}</span>
          </div>
          <div className="vr" style={{ height: '35px', margin: 'auto 0', color: '#E2E8F0' }}></div>
          <div>
            <span className="text-muted small d-block mb-1" style={{ fontSize: '0.8rem' }}>Rejected</span>
            <span className="fw-bold text-danger fs-5">{data.rejected}</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="container-fluid py-2 animate-fade-in">
      {/* Title Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Manager Dashboard</h4>
          <p className="text-muted small mb-0">Overview of team requests, approvals, and budget spends</p>
        </div>
        <span className="text-muted small fw-semibold">Real-time update</span>
      </div>

      {/* Row 1: KPI Cards */}
      <div className="row g-4 mb-5">
        
        {/* Card 1: Pending Approvals */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="kpi-card card p-3 border-0 shadow-sm bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Pending Approvals</span>
              <div className="icon-box" style={{ background: 'rgba(245,158,11,0.15)', color: '#d97706', padding: '8px', borderRadius: '8px' }}>
                <Hourglass size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1">{counters.pending_approvals}</h3>
            <span className="text-warning small d-flex align-items-center gap-1">
              <span>{counters.pending_expenses} claims, {counters.pending_advances} cash, {counters.pending_pre_approvals} pre-reqs</span>
            </span>
          </div>
        </div>

        {/* Card 2: Actioned Approvals */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="kpi-card card p-3 border-0 shadow-sm bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Actioned Approvals</span>
              <div className="icon-box" style={{ background: 'rgba(16,185,129,0.15)', color: '#059669', padding: '8px', borderRadius: '8px' }}>
                <CheckCircle2 size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1">{counters.approved_requests}</h3>
            <span className="text-success small">Approved by you</span>
          </div>
        </div>

        {/* Card 3: Actioned Rejections */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="kpi-card card p-3 border-0 shadow-sm bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Actioned Rejections</span>
              <div className="icon-box" style={{ background: 'rgba(239,68,68,0.15)', color: '#dc2626', padding: '8px', borderRadius: '8px' }}>
                <XCircle size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1">{counters.rejected_requests}</h3>
            <span className="text-danger small">Rejected by you</span>
          </div>
        </div>

        {/* Card 4: Team Approved Spend */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="kpi-card card p-3 border-0 shadow-sm bg-white" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted small fw-semibold">Team Approved Spend</span>
              <div className="icon-box" style={{ background: 'rgba(0,136,122,0.1)', color: '#00887A', padding: '8px', borderRadius: '8px' }}>
                <Wallet size={20} />
              </div>
            </div>
            <h3 className="fw-bold mb-1">₹{parseFloat(counters.team_expense_total).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h3>
            <span className="text-primary small">Approved Reimbursements</span>
          </div>
        </div>

      </div>

      {/* Row 2: Secondary Cards */}
      <div className="row g-4 mb-5">
        
        {/* Approved Team Cash Advances */}
        <div className="col-12 col-md-6">
          <div className="card border-0 shadow-sm bg-white p-4 d-flex flex-row align-items-center gap-3" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <div style={{ background: 'rgba(119,166,247,0.15)', color: '#2563eb', padding: '12px', borderRadius: '12px' }}>
              <ArrowUpRight size={24} />
            </div>
            <div>
              <span className="text-muted small fw-semibold d-block">Approved Team Cash Advances</span>
              <h4 className="fw-bold mb-0 text-dark">₹{parseFloat(counters.team_advance_total).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h4>
            </div>
          </div>
        </div>
        
        {/* Direct Team Reports */}
        <div className="col-12 col-md-6">
          <div className="card border-0 shadow-sm bg-white p-4 d-flex flex-row align-items-center gap-3" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <div style={{ background: 'rgba(16,185,129,0.15)', color: '#059669', padding: '12px', borderRadius: '12px' }}>
              <ArrowLeftRight size={24} />
            </div>
            <div>
              <span className="text-muted small fw-semibold d-block">Direct Team Reports</span>
              <h4 className="fw-bold mb-0 text-dark">{employeeAnalytics.length} Team Members</h4>
            </div>
          </div>
        </div>

      </div>

      {/* Row 3: Request Categories Stats (Pre, Post, Advance) */}
      <h5 className="fw-bold mb-3 mt-4 text-dark" style={{ fontSize: '1.1rem' }}>Request Categories Stats (Pre, Post, Advance)</h5>
      <div className="row g-4 mb-4">
        {renderCategoryStatsCard("Pre-Approval Requests", "PRE", { backgroundColor: 'rgba(132, 94, 194, 0.15)', color: 'var(--primary)' }, categoryStats.pre_approval)}
        {renderCategoryStatsCard("Post-Expense Claims", "POST", { backgroundColor: 'rgba(0, 201, 167, 0.15)', color: 'var(--accent)' }, categoryStats.expense)}
        {renderCategoryStatsCard("Cash Advance Requests", "CASH", { backgroundColor: 'var(--action-color)', color: '#fff' }, categoryStats.advance)}
      </div>

    </div>
  );
};

export default ManagerDashboard;
