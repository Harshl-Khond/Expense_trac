import React, { useEffect, useState } from 'react';
import apiClient from '../../api/apiClient';
import { ShieldAlert, FileWarning, Search, AlertCircle, PlusCircle, CheckCircle, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';

const AuditorCompliance = () => {
  const [alerts, setAlerts] = useState({ policy_violations: [], missing_documents: [], unusual_expenses: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('policy');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  // Log Finding Modal State
  const [showFindingModal, setShowFindingModal] = useState(false);
  const [linkedId, setLinkedId] = useState(null);
  const [linkedType, setLinkedType] = useState('EXPENSE');
  const [findingDescription, setFindingDescription] = useState('');
  const [findingType, setFindingType] = useState('POLICY_VIOLATION');
  const [severity, setSeverity] = useState('MEDIUM');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/auditor/compliance/alerts');
      setAlerts(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch compliance alerts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const openLogFinding = (requestId, requestType, defaultDesc) => {
    setLinkedId(requestId);
    setLinkedType(requestType || 'EXPENSE');
    setFindingDescription(`Compliance violation observed on request #${requestId}: ${defaultDesc}`);
    setFindingType(requestType === 'SETTLEMENT' ? 'MISSING_DOCUMENT' : 'POLICY_VIOLATION');
    setSeverity('MEDIUM');
    setSuccessMsg('');
    setShowFindingModal(true);
  };

  const handleLogFindingSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      await apiClient.post('/auditor/findings', {
        finding_type: findingType,
        severity,
        description: findingDescription,
        request_id: linkedId,
        request_type: linkedType === 'SETTLEMENT' ? 'EXPENSE' : linkedType
      });
      setSuccessMsg('Audit Finding logged successfully and synced with notifications.');
      setTimeout(() => {
        setShowFindingModal(false);
        fetchAlerts();
      }, 1500);
    } catch (err) {
      setError('Failed to submit audit finding. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const currentPolicyViolations = alerts.policy_violations.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const currentMissingDocuments = alerts.missing_documents.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const currentUnusualExpenses = alerts.unusual_expenses.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1 text-primary">Compliance Center</h4>
          <p className="text-muted small mb-0 font-semibold text-muted">Scan transactions and log findings (Read-Only auditing)</p>
        </div>
        <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2" onClick={fetchAlerts}>
          <RefreshCw size={16} /> Refresh Alerts
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      {/* Tabs */}
      <ul className="nav nav-pills gap-2 mb-4 bg-white p-2 rounded-4 shadow-sm border border-secondary" style={{ borderColor: 'var(--border-color)' }}>
        <li className="nav-item">
          <button 
            className={`nav-link px-4 py-2.5 rounded-3 d-flex align-items-center gap-2 border-0 ${activeTab === 'policy' ? 'active btn-primary' : 'bg-transparent text-muted'}`}
            onClick={() => { setActiveTab('policy'); setCurrentPage(1); }}
          >
            <ShieldAlert size={18} /> Policy Violations ({alerts.policy_violations.length})
          </button>
        </li>
        <li className="nav-item">
          <button 
            className={`nav-link px-4 py-2.5 rounded-3 d-flex align-items-center gap-2 border-0 ${activeTab === 'documents' ? 'active btn-primary' : 'bg-transparent text-muted'}`}
            onClick={() => { setActiveTab('documents'); setCurrentPage(1); }}
          >
            <FileWarning size={18} /> Missing Documents ({alerts.missing_documents.length})
          </button>
        </li>
        <li className="nav-item">
          <button 
            className={`nav-link px-4 py-2.5 rounded-3 d-flex align-items-center gap-2 border-0 ${activeTab === 'unusual' ? 'active btn-primary' : 'bg-transparent text-muted'}`}
            onClick={() => { setActiveTab('unusual'); setCurrentPage(1); }}
          >
            <AlertCircle size={18} /> Unusual Expenses ({alerts.unusual_expenses.length})
          </button>
        </li>
      </ul>

      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : activeTab === 'policy' ? (
          /* Policy Violations */
          <div>
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2"><ShieldAlert className="text-danger" /> Policy Threshold Deviations</h5>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Claim Number</th>
                    <th>Employee</th>
                    <th className="text-end">Claimed Amount</th>
                    <th>Violation Reason</th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.policy_violations.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-4 text-muted small">No policy violations detected currently.</td>
                    </tr>
                  ) : (
                    currentPolicyViolations.map((alert) => (
                      <tr key={alert.id}>
                        <td><span className="fw-semibold text-primary">{alert.claim_number}</span></td>
                        <td>{alert.employee_name}</td>
                        <td className="text-end fw-bold">₹{alert.amount.toLocaleString('en-IN')}</td>
                        <td className="text-danger fw-semibold">{alert.violation_reason}</td>
                        <td className="text-center">
                          <button 
                            className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1.5"
                            onClick={() => openLogFinding(alert.request_id, alert.request_type, alert.violation_reason)}
                            style={{ borderRadius: '8px' }}
                          >
                            <PlusCircle size={14} /> Log Finding
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {alerts.policy_violations.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3 bg-white">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, alerts.policy_violations.length)} of {alerts.policy_violations.length} entries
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
                    disabled={currentPage === Math.ceil(alerts.policy_violations.length / itemsPerPage)}
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    style={{ borderRadius: '8px' }}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : activeTab === 'documents' ? (
          /* Missing Documents */
          <div>
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2"><FileWarning className="text-warning" /> Missing Invoices & Receipt Uploads</h5>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Linked ID</th>
                    <th>Employee</th>
                    <th>Document Missing</th>
                    <th>Description</th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.missing_documents.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-4 text-muted small">All invoices and receipts are verified and complete.</td>
                    </tr>
                  ) : (
                    currentMissingDocuments.map((alert, idx) => (
                      <tr key={idx}>
                        <td><span className="fw-semibold text-primary">{alert.request_type === 'EXPENSE' ? 'EXP' : 'SET'}-{String(alert.request_id).padStart(5, '0')}</span></td>
                        <td>{alert.employee_name}</td>
                        <td><span className="badge bg-warning text-dark">{alert.document_type}</span></td>
                        <td className="text-muted small">{alert.description}</td>
                        <td className="text-center">
                          <button 
                            className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1.5"
                            onClick={() => openLogFinding(alert.request_id, alert.request_type, alert.description)}
                            style={{ borderRadius: '8px' }}
                          >
                            <PlusCircle size={14} /> Log Finding
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {alerts.missing_documents.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3 bg-white">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, alerts.missing_documents.length)} of {alerts.missing_documents.length} entries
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
                    disabled={currentPage === Math.ceil(alerts.missing_documents.length / itemsPerPage)}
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
          /* Unusual Expenses */
          <div>
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2"><AlertCircle className="text-info" /> Outlier Analytics (Potential Risk)</h5>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Linked ID</th>
                    <th>Employee</th>
                    <th className="text-end">Value</th>
                    <th>Outlier Flag</th>
                    <th>Description</th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.unusual_expenses.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted small">No unusual transaction sizes or travel deviations detected.</td>
                    </tr>
                  ) : (
                    currentUnusualExpenses.map((alert, idx) => (
                      <tr key={idx}>
                        <td><span className="fw-semibold text-primary">{alert.request_type === 'EXPENSE' ? 'EXP' : 'ADV'}-{String(alert.request_id).padStart(5, '0')}</span></td>
                        <td>{alert.employee_name}</td>
                        <td className="text-end fw-bold">₹{alert.amount.toLocaleString('en-IN')}</td>
                        <td><span className="badge bg-danger text-white">{alert.flag}</span></td>
                        <td className="text-muted small">{alert.description}</td>
                        <td className="text-center">
                          <button 
                            className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1.5"
                            onClick={() => openLogFinding(alert.request_id, alert.request_type, alert.description)}
                            style={{ borderRadius: '8px' }}
                          >
                            <PlusCircle size={14} /> Log Finding
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {alerts.unusual_expenses.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3 bg-white">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, alerts.unusual_expenses.length)} of {alerts.unusual_expenses.length} entries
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
                    disabled={currentPage === Math.ceil(alerts.unusual_expenses.length / itemsPerPage)}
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

      {/* Log Finding Modal */}
      {showFindingModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 rounded-4 shadow-lg">
              <div className="modal-header border-bottom py-3" style={{ background: '#3D4127', color: 'white' }}>
                <h5 className="modal-title fw-bold text-white">Log Compliance Audit Finding</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowFindingModal(false)}></button>
              </div>
              <form onSubmit={handleLogFindingSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small text-muted">Linked Transaction</label>
                    <input 
                      type="text" 
                      className="form-control bg-light" 
                      value={`${linkedType === 'SETTLEMENT' ? 'SET' : linkedType === 'EXPENSE' ? 'EXP' : 'ADV'}-${linkedId}`} 
                      disabled 
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small text-muted">Finding Category</label>
                    <select 
                      className="form-select" 
                      value={findingType}
                      onChange={(e) => setFindingType(e.target.value)}
                    >
                      <option value="POLICY_VIOLATION">Policy Violation</option>
                      <option value="MISSING_DOCUMENT">Missing Document</option>
                      <option value="UNUSUAL_EXPENSE">Unusual Expense (Risk)</option>
                      <option value="PAYMENT_ISSUE">Payment Discrepancy</option>
                      <option value="OTHER">Other Compliance Audit</option>
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small text-muted">Severity</label>
                    <select 
                      className="form-select" 
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value)}
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="CRITICAL">Critical</option>
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small text-muted">Description / Remarks</label>
                    <textarea 
                      className="form-control" 
                      rows="4" 
                      placeholder="Specify the details of the compliance breach..."
                      value={findingDescription}
                      onChange={(e) => setFindingDescription(e.target.value)}
                      required
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer border-top py-3">
                  <button type="button" className="btn btn-outline-secondary px-3" onClick={() => setShowFindingModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary px-4" disabled={submitting}>
                    {submitting ? 'Logging...' : 'Submit Log Finding'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditorCompliance;
