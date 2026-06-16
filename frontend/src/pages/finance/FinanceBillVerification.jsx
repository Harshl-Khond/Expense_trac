import React, { useEffect, useState } from 'react';
import financeApi from '../../api/financeApi';
import { 
  Receipt, AlertTriangle, ShieldCheck, HelpCircle, 
  Trash2, FileText, CheckCircle, RefreshCw, XCircle
} from 'lucide-react';

const FinanceBillVerification = () => {
  const [duplicates, setDuplicates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [remarks, setRemarks] = useState('');
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchDuplicates = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await financeApi.getDuplicateClaims();
      setDuplicates(data || []);
    } catch (err) {
      console.error(err);
      setError('Failed to load bill duplicate checks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDuplicates();
  }, []);

  const handleOpenAction = (alert) => {
    setSelectedAlert(alert);
    setRemarks('');
  };

  const handleAction = async (decision) => {
    if (!remarks.trim()) {
      setError('Remarks are mandatory for overriding fraud alerts.');
      return;
    }

    setActionLoading(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        request_id: selectedAlert.id,
        request_type: 'EXPENSE',
        action: decision,
        remarks: remarks
      };
      // Process verification decision
      await financeApi.processVerificationAction('reimbursements', selectedAlert.id, payload);
      setSuccess(`Audit override complete: Claim has been ${decision.toLowerCase()}.`);
      setSelectedAlert(null);
      fetchDuplicates();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Override failed.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="container-fluid py-2">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Bill & Invoice Verification</h4>
          <p className="text-muted small mb-0">Scan for duplicate claims, receipt fraud, and matching merchants.</p>
        </div>
        <button 
          className="btn btn-outline-success btn-sm d-flex align-items-center gap-2"
          onClick={fetchDuplicates}
          style={{ borderColor: '#059669', color: '#059669', borderRadius: '8px' }}
        >
          <RefreshCw size={14} /> Re-Scan Database
        </button>
      </div>

      {error && <div className="alert alert-danger shadow-sm border-0 py-2 px-3 mb-3">{error}</div>}
      {success && <div className="alert alert-success shadow-sm border-0 py-2 px-3 mb-3">{success}</div>}

      <div className="row g-4">
        {/* Statistics info */}
        <div className="col-12 col-lg-3">
          <div className="card border-0 shadow-sm p-4 bg-white mb-4" style={{ borderRadius: '16px' }}>
            <h6 className="fw-bold text-dark mb-3">Audit Scan Summary</h6>
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="p-3 rounded bg-red-soft text-danger" style={{ backgroundColor: 'rgba(239,68,68,0.1)' }}>
                <AlertTriangle size={24} />
              </div>
              <div>
                <span className="text-muted small d-block">Duplicate Flags</span>
                <strong className="fs-5 text-dark">{duplicates.length} Active</strong>
              </div>
            </div>
            <p className="text-muted small mb-0">
              The system scans active submissions against previously processed bills to prevent double-claiming.
            </p>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="col-12 col-lg-9">
          <div className="card border-0 shadow-sm p-4 rounded-4 bg-white">
            <h6 className="fw-bold text-dark mb-3">Flagged Claims Audit Queue</h6>
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success" role="status" style={{ color: '#059669' }}></div>
              </div>
            ) : duplicates.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <ShieldCheck size={48} className="mb-3 d-block mx-auto text-success" />
                No duplicate claims detected. All active invoices cleared.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle table-hover">
                  <thead>
                    <tr className="text-muted small">
                      <th>Employee</th>
                      <th>Merchant / Category</th>
                      <th className="text-end">Amount</th>
                      <th>Warning Rationale</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {duplicates.map((alert, idx) => (
                      <tr key={`alert-${idx}`}>
                        <td>
                          <div className="fw-semibold text-dark">{alert.employee_name}</div>
                          <span className="text-muted small" style={{ fontSize: '0.75rem' }}>{new Date(alert.created_at).toLocaleDateString()}</span>
                        </td>
                        <td>
                          <div className="fw-bold text-dark">{alert.category}</div>
                          {alert.receipt_url && (
                            <a 
                              href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${alert.receipt_url}`} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-success small d-flex align-items-center gap-1 mt-1 text-decoration-none"
                            >
                              <FileText size={12} /> View File
                            </a>
                          )}
                        </td>
                        <td className="text-end fw-bold text-dark">₹{alert.amount.toLocaleString('en-IN')}</td>
                        <td>
                          <span className="badge bg-danger-soft text-danger p-2" style={{ backgroundColor: 'rgba(239,68,68,0.1)', whiteSpace: 'normal' }}>
                            {alert.reason}
                          </span>
                        </td>
                        <td className="text-end">
                          <button 
                            className="btn btn-xs btn-outline-success border-0 px-2 py-1"
                            onClick={() => handleOpenAction(alert)}
                          >
                            Resolve Alert
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Modal */}
      {selectedAlert && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2">
                  <AlertTriangle size={20} className="text-danger" />
                  Override Duplicate Claim Alert
                </h5>
                <button type="button" className="btn-close" onClick={() => setSelectedAlert(null)}></button>
              </div>
              <div className="modal-body p-4">
                <div className="p-3 bg-light border rounded-3 mb-3">
                  <div className="mb-2"><strong>Employee:</strong> {selectedAlert.employee_name}</div>
                  <div className="mb-2"><strong>Amount:</strong> ₹{selectedAlert.amount}</div>
                  <div><strong>Flag:</strong> {selectedAlert.reason}</div>
                </div>

                <div className="mb-3">
                  <label className="form-label small text-muted">Override Reason / Audit Remarks (Mandatory)</label>
                  <textarea 
                    className="form-control"
                    rows="3"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Provide justification for clearing or rejecting this flag..."
                    required
                  ></textarea>
                </div>

                <div className="d-flex gap-3">
                  <button 
                    type="button" 
                    className="btn btn-success flex-grow-1 border-0"
                    onClick={() => handleAction('APPROVED')}
                    disabled={actionLoading || !remarks.trim()}
                    style={{ backgroundColor: '#059669' }}
                  >
                    <CheckCircle size={16} className="me-1" /> Allow Override
                  </button>
                  <button 
                    type="button" 
                    className="btn btn-danger flex-grow-1 border-0"
                    onClick={() => handleAction('REJECTED')}
                    disabled={actionLoading || !remarks.trim()}
                  >
                    <XCircle size={16} className="me-1" /> Reject Fraud
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default FinanceBillVerification;
