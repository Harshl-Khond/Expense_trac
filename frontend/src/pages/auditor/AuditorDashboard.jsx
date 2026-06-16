import React, { useEffect, useState } from 'react';
import apiClient from '../../api/apiClient';
import { 
  FileText, Coins, Award, Clock, AlertTriangle, HelpCircle, TrendingUp, BarChart3, PieChart, ShieldAlert,
  ArrowRight, CheckCircle, Flame, DollarSign, Activity, FileSpreadsheet, RefreshCw
} from 'lucide-react';

const AuditorDashboard = () => {
  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [findings, setFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, chartsRes, alertsRes, findingsRes] = await Promise.all([
        apiClient.get('/auditor/dashboard/stats'),
        apiClient.get('/auditor/dashboard/charts'),
        apiClient.get('/auditor/compliance/alerts'),
        apiClient.get('/auditor/findings')
      ]);

      setStats(statsRes.data);
      setCharts(chartsRes.data);
      setAlerts(alertsRes.data);
      setFindings(findingsRes.data.slice(0, 5)); // slice first 5 items
    } catch (err) {
      console.error(err);
      setError('Failed to retrieve compliance dashboard telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  // Fallback structures if empty
  const cardData = stats || {
    total_expense_claims: 0,
    total_reimbursements: 0,
    total_advances_released: 0,
    outstanding_advances: 0,
    overdue_settlements: 0,
    policy_violations: 0,
    open_audit_findings: 0,
    high_value_transactions: 0
  };

  const chartData = charts || {
    expense_trend: [],
    reimbursement_trend: { paid: 0, pending: 0 },
    advance_trend: { released: 0, settled: 0 },
    category_spending: [],
    outstanding_advance_trend: [],
    department_spending: []
  };

  const alertData = alerts || {
    policy_violations: [],
    missing_documents: [],
    unusual_expenses: []
  };

  // Safe Math helpers for custom SVG charts
  const maxExpense = Math.max(...chartData.expense_trend.map(d => d.total), 1);
  const totalReimbVal = chartData.reimbursement_trend.paid + chartData.reimbursement_trend.pending;
  const paidPercent = totalReimbVal > 0 ? (chartData.reimbursement_trend.paid / totalReimbVal) * 100 : 0;
  const pendingPercent = totalReimbVal > 0 ? (chartData.reimbursement_trend.pending / totalReimbVal) * 100 : 0;
  
  const totalAdvVal = chartData.advance_trend.released;
  const settledPercent = totalAdvVal > 0 ? (chartData.advance_trend.settled / totalAdvVal) * 100 : 0;
  const outstandingPercent = totalAdvVal > 0 ? ((totalAdvVal - chartData.advance_trend.settled) / totalAdvVal) * 100 : 0;

  const totalCatSpending = chartData.category_spending.reduce((acc, c) => acc + c.total, 0) || 1;
  const maxOutstanding = Math.max(...chartData.outstanding_advance_trend.map(d => d.total), 1);

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1 text-primary">Compliance Monitoring Control Room</h4>
          <p className="text-muted small mb-0 font-semibold text-muted">Auditing dashboard providing full visibility into the expense management lifecycle</p>
        </div>
        <button className="btn btn-outline-primary btn-sm d-flex align-items-center gap-2" onClick={fetchDashboardData}>
          <RefreshCw size={16} /> Sync Dashboard
        </button>
      </div>

      {/* Row 1: KPI Cards Grid */}
      <div className="row g-3 mb-4">
        {/* KPI 1 */}
        <div className="col-6 col-md-3">
          <div className="kpi-card card p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">Expense Claims</span>
              <div className="icon-box icon-box-primary p-2" style={{ width: '36px', height: '36px', borderRadius: '8px' }}>
                <FileText size={16} />
              </div>
            </div>
            <h3 className="fw-bold mb-0 text-dark">{cardData.total_expense_claims}</h3>
            <span className="text-muted extra-small mt-1">Submitted claims</span>
          </div>
        </div>
        {/* KPI 2 */}
        <div className="col-6 col-md-3">
          <div className="kpi-card card p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">Reimbursements</span>
              <div className="icon-box icon-box-success p-2" style={{ width: '36px', height: '36px', borderRadius: '8px' }}>
                <CheckCircle size={16} />
              </div>
            </div>
            <h3 className="fw-bold mb-0 text-dark">{cardData.total_reimbursements}</h3>
            <span className="text-success extra-small mt-1">Claims verified/paid</span>
          </div>
        </div>
        {/* KPI 3 */}
        <div className="col-6 col-md-3">
          <div className="kpi-card card p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">Advances Released</span>
              <div className="icon-box icon-box-info p-2" style={{ width: '36px', height: '36px', borderRadius: '8px' }}>
                <Coins size={16} />
              </div>
            </div>
            <h3 className="fw-bold mb-0 text-dark">₹{cardData.total_advances_released.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h3>
            <span className="text-info extra-small mt-1">Upfront funds released</span>
          </div>
        </div>
        {/* KPI 4 */}
        <div className="col-6 col-md-3">
          <div className="kpi-card card p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">Outstanding Advances</span>
              <div className="icon-box icon-box-warning p-2" style={{ width: '36px', height: '36px', borderRadius: '8px' }}>
                <Activity size={16} />
              </div>
            </div>
            <h3 className="fw-bold mb-0 text-dark">₹{cardData.outstanding_advances.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h3>
            <span className="text-warning extra-small mt-1">Total active float capital</span>
          </div>
        </div>
        {/* KPI 5 */}
        <div className="col-6 col-md-3">
          <div className="kpi-card card p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">Overdue Settlements</span>
              <div className="icon-box icon-box-danger p-2" style={{ width: '36px', height: '36px', borderRadius: '8px' }}>
                <Clock size={16} />
              </div>
            </div>
            <h3 className="fw-bold mb-0 text-danger">{cardData.overdue_settlements}</h3>
            <span className="text-danger extra-small mt-1">Overdue past 30 days</span>
          </div>
        </div>
        {/* KPI 6 */}
        <div className="col-6 col-md-3">
          <div className="kpi-card card p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">Policy Violations</span>
              <div className="icon-box icon-box-danger p-2" style={{ width: '36px', height: '36px', borderRadius: '8px' }}>
                <ShieldAlert size={16} />
              </div>
            </div>
            <h3 className="fw-bold mb-0 text-danger">{cardData.policy_violations}</h3>
            <span className="text-danger extra-small mt-1">Meal / Value deviations</span>
          </div>
        </div>
        {/* KPI 7 */}
        <div className="col-6 col-md-3">
          <div className="kpi-card card p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">Open Audit Findings</span>
              <div className="icon-box icon-box-primary p-2" style={{ width: '36px', height: '36px', borderRadius: '8px' }}>
                <AlertTriangle size={16} />
              </div>
            </div>
            <h3 className="fw-bold mb-0 text-dark">{cardData.open_audit_findings}</h3>
            <span className="text-primary extra-small mt-1">Logged compliance findings</span>
          </div>
        </div>
        {/* KPI 8 */}
        <div className="col-6 col-md-3">
          <div className="kpi-card card p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="text-muted small fw-semibold">High Value Transactions</span>
              <div className="icon-box icon-box-warning p-2" style={{ width: '36px', height: '36px', borderRadius: '8px' }}>
                <Flame size={16} />
              </div>
            </div>
            <h3 className="fw-bold mb-0 text-dark">{cardData.high_value_transactions}</h3>
            <span className="text-warning extra-small mt-1">Claims / Advances &gt; 25k</span>
          </div>
        </div>
      </div>

      {/* Row 2: Charts (SVG telemetry) */}
      <div className="row g-4 mb-4">
        {/* Chart 1: Expense Volume Trend */}
        <div className="col-12 col-md-6 col-lg-4">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2 text-primary">
              <BarChart3 size={18} /> Monthly Expense Volume (INR)
            </h6>
            {chartData.expense_trend.length === 0 ? (
              <div className="d-flex align-items-center justify-content-center h-100 text-muted small">No trend data available</div>
            ) : (
              <div className="d-flex align-items-end justify-content-between pt-4 pb-2" style={{ height: '180px' }}>
                {chartData.expense_trend.map((item, idx) => {
                  const pctHeight = (item.total / maxExpense) * 100;
                  return (
                    <div key={idx} className="d-flex flex-column align-items-center flex-grow-1" style={{ height: '100%' }}>
                      <div className="text-muted small extra-small mb-1">₹{item.total >= 1000 ? `${(item.total / 1000).toFixed(0)}k` : item.total}</div>
                      <div 
                        className="bg-primary rounded-top transition-all" 
                        style={{ height: `${pctHeight}%`, width: '24px', opacity: 0.8 }}
                        title={`${item.month}: ₹${item.total}`}
                      ></div>
                      <div className="text-muted extra-small mt-2" style={{ fontSize: '0.65rem' }}>{item.month}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Chart 2: Category Spending */}
        <div className="col-12 col-md-6 col-lg-4">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2 text-primary">
              <PieChart size={18} /> Category Spending Breakdown
            </h6>
            {chartData.category_spending.length === 0 ? (
              <div className="d-flex align-items-center justify-content-center h-100 text-muted small">No spending records logged</div>
            ) : (
              <div className="d-flex flex-column justify-content-center h-100">
                <div className="d-flex flex-column gap-2.5">
                  {chartData.category_spending.map((item, idx) => {
                    const pct = (item.total / totalCatSpending) * 100;
                    return (
                      <div key={idx}>
                        <div className="d-flex justify-content-between small mb-1">
                          <span className="fw-semibold text-dark">{item.category}</span>
                          <span className="text-muted fw-bold">₹{item.total.toLocaleString()} ({pct.toFixed(0)}%)</span>
                        </div>
                        <div className="progress" style={{ height: '8px', borderRadius: '4px' }}>
                          <div 
                            className="progress-bar bg-primary" 
                            style={{ width: `${pct}%`, borderRadius: '4px', opacity: 1 - idx * 0.15 }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Chart 3: Outstanding Advance Trend */}
        <div className="col-12 col-lg-4">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2 text-primary">
              <TrendingUp size={18} /> Outstanding Advances Trend (INR)
            </h6>
            {chartData.outstanding_advance_trend.length === 0 ? (
              <div className="d-flex align-items-center justify-content-center h-100 text-muted small">No outstanding advances at this moment</div>
            ) : (
              <div className="d-flex align-items-end justify-content-between pt-4 pb-2" style={{ height: '180px' }}>
                {chartData.outstanding_advance_trend.map((item, idx) => {
                  const pctHeight = (item.total / maxOutstanding) * 100;
                  return (
                    <div key={idx} className="d-flex flex-column align-items-center flex-grow-1" style={{ height: '100%' }}>
                      <div className="text-muted small extra-small mb-1">₹{(item.total / 1000).toFixed(0)}k</div>
                      <div 
                        className="bg-info rounded-top transition-all" 
                        style={{ height: `${pctHeight}%`, width: '24px', backgroundColor: 'var(--accent)' }}
                        title={`${item.month}: ₹${item.total}`}
                      ></div>
                      <div className="text-muted extra-small mt-2" style={{ fontSize: '0.65rem' }}>{item.month}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Progress Telemetries Row */}
      <div className="row g-4 mb-4">
        {/* Progress 1: Reimbursements Trend */}
        <div className="col-12 col-md-6">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <h6 className="fw-bold mb-3 text-primary">Reimbursements: Paid vs Pending</h6>
            <div className="d-flex justify-content-between small text-muted mb-2">
              <span>Paid: <strong>₹{chartData.reimbursement_trend.paid.toLocaleString()}</strong></span>
              <span>Pending Audit/Disbursal: <strong>₹{chartData.reimbursement_trend.pending.toLocaleString()}</strong></span>
            </div>
            <div className="progress" style={{ height: '20px', borderRadius: '10px' }}>
              <div 
                className="progress-bar bg-success" 
                style={{ width: `${paidPercent}%`, borderRadius: '10px 0 0 10px' }}
                title="Paid"
              >
                {paidPercent > 10 ? `${paidPercent.toFixed(0)}%` : ''}
              </div>
              <div 
                className="progress-bar bg-warning text-dark" 
                style={{ width: `${pendingPercent}%`, borderRadius: '0 10px 10px 0' }}
                title="Pending"
              >
                {pendingPercent > 10 ? `${pendingPercent.toFixed(0)}%` : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Progress 2: Advance Trend */}
        <div className="col-12 col-md-6">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <h6 className="fw-bold mb-3 text-primary">Advances: Released vs Settled</h6>
            <div className="d-flex justify-content-between small text-muted mb-2">
              <span>Settled: <strong>₹{chartData.advance_trend.settled.toLocaleString()}</strong></span>
              <span>Outstanding Active: <strong>₹{(chartData.advance_trend.released - chartData.advance_trend.settled).toLocaleString()}</strong></span>
            </div>
            <div className="progress" style={{ height: '20px', borderRadius: '10px' }}>
              <div 
                className="progress-bar bg-success" 
                style={{ width: `${settledPercent}%`, borderRadius: '10px 0 0 10px' }}
                title="Settled"
              >
                {settledPercent > 10 ? `${settledPercent.toFixed(0)}%` : ''}
              </div>
              <div 
                className="progress-bar bg-warning text-dark" 
                style={{ width: `${outstandingPercent}%`, borderRadius: '0 10px 10px 0' }}
                title="Outstanding"
              >
                {outstandingPercent > 10 ? `${outstandingPercent.toFixed(0)}%` : ''}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Widgets Grids */}
      <div className="row g-4">
        {/* Compliance alerts list */}
        <div className="col-12 col-lg-6">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2 text-danger">
              <ShieldAlert /> Compliance Exception Alerts
            </h5>
            <div className="d-flex flex-column gap-2">
              {/* Policy Alerts */}
              {alertData.policy_violations.slice(0, 3).map((a, idx) => (
                <div key={idx} className="p-3 bg-light border-start border-4 border-danger rounded-3 small">
                  <div className="d-flex justify-content-between fw-bold text-dark mb-1">
                    <span>{a.claim_number} ({a.employee_name})</span>
                    <span className="text-danger">₹{a.amount.toLocaleString()}</span>
                  </div>
                  <div className="text-muted">{a.violation_reason}</div>
                </div>
              ))}

              {/* Overdue alerts */}
              {alertData.missing_documents.slice(0, 2).map((a, idx) => (
                <div key={idx} className="p-3 bg-light border-start border-4 border-warning rounded-3 small">
                  <div className="d-flex justify-content-between fw-bold text-dark mb-1">
                    <span>Missing docs: {a.request_type} #{a.request_id}</span>
                    <span className="text-warning">{a.document_type}</span>
                  </div>
                  <div className="text-muted">{a.description}</div>
                </div>
              ))}

              {alertData.policy_violations.length === 0 && alertData.missing_documents.length === 0 && (
                <div className="text-center py-5 text-muted small">No compliance exceptions logged currently.</div>
              )}
            </div>
          </div>
        </div>

        {/* Findings widget */}
        <div className="col-12 col-lg-6">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2 text-primary">
              <FileSpreadsheet /> Recent Audit Findings
            </h5>
            <div className="d-flex flex-column gap-2.5">
              {findings.length === 0 ? (
                <div className="text-center py-5 text-muted small">No recent findings. Compliance verification is clear.</div>
              ) : (
                findings.map((f) => (
                  <div key={f.id} className="p-2.5 border-bottom border-light d-flex align-items-center justify-content-between">
                    <div>
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <span className={`badge px-2 py-0.5 rounded-pill small ${
                          f.severity === 'CRITICAL' ? 'bg-danger text-white' : f.severity === 'HIGH' ? 'bg-warning text-dark' : 'bg-primary text-white'
                        }`} style={{ fontSize: '0.65rem' }}>
                          {f.severity}
                        </span>
                        <span className="extra-small text-muted">{new Date(f.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="mb-0 text-dark small text-truncate" style={{ maxWidth: '280px' }}>{f.description}</p>
                    </div>
                    <span className="small font-monospace text-muted">{f.request_id ? `${f.request_type} #${f.request_id}` : 'General'}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditorDashboard;
