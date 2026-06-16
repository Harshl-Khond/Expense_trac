import React, { useEffect, useState } from 'react';
import advanceApi from '../../api/advanceApi';
import apiClient from '../../api/apiClient';
import { Wallet, Hourglass, Plus, ArrowUpRight, ClipboardCheck, Upload, Paperclip, MessageSquare, ChevronRight, ChevronLeft } from 'lucide-react';

const EmployeeAdvances = () => {
  // State
  const [advances, setAdvances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const advancesPerPage = 10;
  
  // Request Form State
  const [requestedAmount, setRequestedAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [quotationUrl, setQuotationUrl] = useState('');
  const [uploadingQuotation, setUploadingQuotation] = useState(false);

  // Settlement Form State
  const [settlingAdvance, setSettlingAdvance] = useState(null);
  const [actualAmount, setActualAmount] = useState('');
  const [billUrl, setBillUrl] = useState('');
  const [uploadingBill, setUploadingBill] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);

  // Clarification Form State
  const [clarifyingAdvance, setClarifyingAdvance] = useState(null);
  const [clarificationText, setClarificationText] = useState('');
  const [showClarifyModal, setShowClarifyModal] = useState(false);
  const [clarificationComments, setClarificationComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);

  useEffect(() => {
    fetchAdvances();
  }, []);

  const fetchAdvances = async () => {
    setLoading(true);
    try {
      const data = await advanceApi.getMyAdvances();
      setAdvances(data);
    } catch (err) {
      setError('Failed to fetch cash advances.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuotationUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingQuotation(true);
    setError('');
    setSuccess('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiClient.post('/expenses/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setQuotationUrl(res.data.file_url);
    } catch (err) {
      setError("Quotation upload failed.");
      console.error("Quotation upload failed", err);
    } finally {
      setUploadingQuotation(false);
    }
  };

  const handleRequestAdvance = async (e) => {
    e.preventDefault();
    if (!requestedAmount || !purpose) return;

    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await advanceApi.requestAdvance(requestedAmount, purpose, quotationUrl || undefined);
      setSuccess('Cash advance request submitted successfully.');
      setRequestedAmount('');
      setPurpose('');
      setQuotationUrl('');
      fetchAdvances();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit advance request.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSettleModal = (adv) => {
    setSettlingAdvance(adv);
    setActualAmount('');
    setBillUrl('');
    setUploadingBill(false);
    setShowSettleModal(true);
  };

  const handleBillUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingBill(true);
    setError('');
    setSuccess('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiClient.post('/expenses/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setBillUrl(res.data.file_url);
    } catch (err) {
      setError("Bill upload failed.");
      console.error("Bill upload failed", err);
    } finally {
      setUploadingBill(false);
    }
  };

  const handleSettleSubmit = async (e) => {
    e.preventDefault();
    if (!actualAmount) return;

    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await advanceApi.settleAdvance(settlingAdvance.id, actualAmount, billUrl || null);
      setSuccess('Settlement details submitted successfully for verification.');
      setShowSettleModal(false);
      fetchAdvances();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit settlement details.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenClarifyModal = async (adv) => {
    setClarifyingAdvance(adv);
    setClarificationText('');
    setClarificationComments([]);
    setShowClarifyModal(true);
    setLoadingComments(true);
    try {
      const res = await apiClient.get(`/approvals/comments/ADVANCE/${adv.id}`);
      setClarificationComments(res.data || []);
    } catch (err) {
      console.error("Failed to fetch clarification comments", err);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleClarifySubmit = async (e) => {
    e.preventDefault();
    if (!clarificationText.trim()) return;

    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await apiClient.post(`/approvals/comments/ADVANCE/${clarifyingAdvance.id}?comment_text=${encodeURIComponent(clarificationText)}`);
      setSuccess('Clarification details submitted successfully.');
      setShowClarifyModal(false);
      fetchAdvances();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit clarification details.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'PENDING': return 'badge bg-warning text-dark';
      case 'UNDER_REVIEW': return 'badge bg-info text-dark';
      case 'AWAITING_CLARIFICATION': return 'badge bg-warning text-dark border border-warning-subtle';
      case 'APPROVED_BY_MANAGER': return 'badge bg-info text-dark';
      case 'PAID': return 'badge bg-primary';
      case 'SETTLEMENT_PENDING': return 'badge bg-secondary';
      case 'SETTLED': return 'badge bg-success';
      case 'REJECTED_BY_MANAGER': return 'badge bg-danger';
      default: return 'badge bg-secondary';
    }
  };

  return (
    <div className="container-fluid py-2">
      <h4 className="fw-bold mb-4">Advance Fund Management</h4>

      {error && <div className="alert alert-danger py-2.5 px-3 rounded-3">{error}</div>}
      {success && <div className="alert alert-success py-2.5 px-3 rounded-3">{success}</div>}

      <div className="row g-4">
        {/* Request Form */}
        <div className="col-12 col-lg-5">
          <div className="card kpi-card p-4 shadow-sm">
            <h5 className="fw-bold mb-4">Request Cash Advance</h5>
            
            <form onSubmit={handleRequestAdvance}>
              <div className="mb-3">
                <label className="form-label small text-muted">Requested Amount (INR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  className="form-control"
                  placeholder="0.00"
                  value={requestedAmount}
                  onChange={(e) => setRequestedAmount(e.target.value)}
                  required
                />
              </div>

              <div className="mb-4">
                <label className="form-label small text-muted">Purpose of Advance</label>
                <textarea
                  className="form-control"
                  rows="4"
                  placeholder="Explain why you need this cash advance (e.g. Travel costs for upcoming client event)"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  required
                ></textarea>
              </div>

              {/* Quotation upload field */}
              <div className="mb-4">
                <label className="form-label small text-muted">Quotation / Bill Proof (PDF, PNG, JPG, JPEG)</label>
                <div className="mb-2">
                  <input 
                    type="file" 
                    id="quotation-upload"
                    className="form-control d-none" 
                    accept="image/*,application/pdf"
                    onChange={handleQuotationUpload}
                  />
                  <label 
                    htmlFor="quotation-upload" 
                    className="btn btn-outline-secondary w-100 py-3 rounded border-dashed d-flex flex-column align-items-center justify-content-center gap-1 cursor-pointer"
                    style={{ cursor: 'pointer', borderStyle: 'dashed' }}
                  >
                    <Upload size={24} className="text-muted" />
                    <span className="small">
                      {uploadingQuotation ? 'Uploading quotation file...' : 'Click to Upload Quotation Proof'}
                    </span>
                  </label>
                </div>
                {quotationUrl && (
                  <div className="alert alert-success py-1.5 px-3 small d-flex align-items-center justify-content-between mb-0">
                    <span>Quotation proof uploaded!</span>
                    <a 
                      href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${quotationUrl}`} 
                      target="_blank" 
                      rel="noreferrer"
                      className="btn btn-sm btn-link text-teal p-0 fw-bold"
                      style={{ color: 'var(--primary)', textDecoration: 'none' }}
                    >
                      View File
                    </a>
                  </div>
                )}
              </div>

              <button type="submit" className="btn btn-primary w-100 d-flex align-items-center justify-content-center gap-2" disabled={loading}>
                <ArrowUpRight size={18} /> Request Funds
              </button>
            </form>
          </div>
        </div>

        {/* Advances List */}
        <div className="col-12 col-lg-7">
          <div className="card kpi-card p-4 shadow-sm">
            <h5 className="fw-bold mb-4">My Cash Advances</h5>

            {loading && advances.length === 0 ? (
              <div className="text-center py-4">
                <div className="spinner-border text-teal" role="status"></div>
              </div>
            ) : advances.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <Hourglass size={48} className="mb-3 d-block mx-auto text-secondary" />
                No cash advance requests found.
              </div>
            ) : (
              <>
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Requested</th>
                        <th>Approved</th>
                        <th>Quotation</th>
                        <th>Status</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const totalPages = Math.ceil(advances.length / advancesPerPage);
                        const paginatedAdvances = advances.slice((currentPage - 1) * advancesPerPage, currentPage * advancesPerPage);
                        return paginatedAdvances.map((adv) => (
                          <tr key={adv.id}>
                            <td>#{adv.id}</td>
                            <td className="fw-bold">₹{parseFloat(adv.requested_amount).toFixed(2)}</td>
                            <td className="fw-bold text-teal" style={{ color: 'var(--primary)' }}>
                              {adv.approved_amount ? `₹${parseFloat(adv.approved_amount).toFixed(2)}` : '—'}
                            </td>
                            <td>
                              {adv.quotation_url ? (
                                <a 
                                  href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${adv.quotation_url}`} 
                                  target="_blank" 
                                  rel="noreferrer" 
                                  className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1 py-1 px-2"
                                  style={{ borderRadius: '6px', fontSize: '0.8rem' }}
                                >
                                  <Paperclip size={12} /> View Proof
                                </a>
                              ) : (
                                <span className="text-muted small">No file</span>
                              )}
                            </td>
                            <td>
                              <span className={getStatusColor(adv.status)}>
                                {adv.status.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="text-end">
                              {adv.status === 'PAID' && (
                                <button
                                  className="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-1.5"
                                  onClick={() => handleOpenSettleModal(adv)}
                                >
                                  <ClipboardCheck size={14} /> Settle
                                </button>
                              )}
                              {adv.status === 'AWAITING_CLARIFICATION' && (
                                <button
                                  className="btn btn-sm btn-outline-warning d-inline-flex align-items-center gap-1.5"
                                  onClick={() => handleOpenClarifyModal(adv)}
                                  style={{ borderRadius: '6px' }}
                                >
                                  <MessageSquare size={14} /> Clarify
                                </button>
                              )}
                              {adv.status === 'SETTLEMENT_PENDING' && (
                                <span className="small text-muted">Settlement Pending</span>
                              )}
                              {adv.status === 'SETTLED' && (
                                <span className="small text-success">Settled</span>
                              )}
                            </td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
                
                {/* Pagination Toolbar */}
                {!loading && advances.length > advancesPerPage && (
                  <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3">
                    <span className="text-muted small">
                      Showing {((currentPage - 1) * advancesPerPage) + 1} to {Math.min(currentPage * advancesPerPage, advances.length)} of {advances.length} entries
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
                        disabled={currentPage === Math.ceil(advances.length / advancesPerPage)}
                        onClick={() => setCurrentPage(prev => prev + 1)}
                        style={{ borderRadius: '8px' }}
                      >
                        Next <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Settle Advance Modal */}
      {showSettleModal && settlingAdvance && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">Settle Advance #{settlingAdvance.id}</h5>
                <button type="button" className="btn-close" onClick={() => setShowSettleModal(false)}></button>
              </div>
              <form onSubmit={handleSettleSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3 p-3 bg-light border rounded">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="small text-muted">Requested Amount:</span>
                      <span className="fw-bold">₹{parseFloat(settlingAdvance.requested_amount).toFixed(2)}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="small text-muted">Approved & Disbursed:</span>
                      <span className="fw-bold text-teal" style={{ color: 'var(--primary)' }}>₹{parseFloat(settlingAdvance.approved_amount).toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small text-muted">Actual Spent Amount (INR)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control"
                      placeholder="0.00"
                      value={actualAmount}
                      onChange={(e) => setActualAmount(e.target.value)}
                      required
                    />
                  </div>

                  {/* Upload Bill / Receipt Proof */}
                  <div className="mb-3">
                    <label className="form-label small text-muted">Bill / Receipt Proof (PDF, PNG, JPG, JPEG)</label>
                    <div className="mb-2">
                      <input 
                        type="file" 
                        id="settlement-bill-upload"
                        className="form-control d-none" 
                        accept="image/png, image/jpeg, image/jpg, application/pdf"
                        onChange={handleBillUpload}
                      />
                      <label 
                        htmlFor="settlement-bill-upload" 
                        className="btn btn-outline-secondary w-100 py-3 rounded border-dashed d-flex flex-column align-items-center justify-content-center gap-1"
                        style={{ cursor: 'pointer', borderStyle: 'dashed' }}
                      >
                        <Upload size={24} className="text-muted" />
                        <span className="small">
                          {uploadingBill ? 'Uploading bill file...' : 'Click to Upload Bill Proof'}
                        </span>
                      </label>
                    </div>
                    {billUrl && (
                      <div className="alert alert-success py-1.5 px-3 small d-flex align-items-center justify-content-between mb-0">
                        <span>Bill proof uploaded!</span>
                        <a 
                          href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${billUrl}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="btn btn-sm btn-link text-teal p-0 fw-bold"
                          style={{ color: 'var(--primary)', textDecoration: 'none' }}
                        >
                          View File
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="small text-muted mt-2">
                    Note: If you spent less than the approved amount, you will return the balance. If you spent more, you can submit settlement details to request reimbursement of the extra amount.
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowSettleModal(false)}>Close</button>
                  <button type="submit" className="btn btn-primary">Submit Settlement</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {/* Provide Clarification Modal */}
      {showClarifyModal && clarifyingAdvance && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', overflowY: 'auto' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-bottom p-4">
                <div>
                  <h5 className="modal-title fw-bold text-dark mb-0">Provide Clarification</h5>
                  <span className="text-muted small">Advance Request #ADV-{clarifyingAdvance.id}</span>
                </div>
                <button type="button" className="btn-close" onClick={() => setShowClarifyModal(false)}></button>
              </div>
              <form onSubmit={handleClarifySubmit}>
                <div className="modal-body p-4">
                  {/* Advance Workflow Stages Timeline */}
                  <div className="mb-4">
                    <h6 className="fw-bold text-muted small mb-3">Advance Workflow Stages</h6>
                    <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded border" style={{ borderColor: 'var(--border-color)' }}>
                      {['SUBMITTED', 'APPROVED BY MANAGER', 'DISBURSED (PAID)', 'SETTLED'].map((stepName, idx) => {
                        let active = false;
                        const status = clarifyingAdvance.status;
                        
                        if (stepName === 'SUBMITTED') {
                          active = true;
                        } else if (stepName === 'APPROVED BY MANAGER') {
                          active = ['APPROVED_BY_MANAGER', 'PAID', 'SETTLEMENT_PENDING', 'SETTLED'].includes(status);
                        } else if (stepName === 'DISBURSED (PAID)') {
                          active = ['PAID', 'SETTLEMENT_PENDING', 'SETTLED'].includes(status);
                        } else if (stepName === 'SETTLED') {
                          active = status === 'SETTLED';
                        }

                        let isRejected = ['REJECTED', 'REJECTED_BY_MANAGER'].includes(status);
                        let circleClass = 'bg-secondary text-white-50';
                        let displayName = stepName;
                        
                        if (active) {
                          circleClass = 'bg-success text-white';
                        } else if (isRejected && stepName === 'APPROVED BY MANAGER') {
                          circleClass = 'bg-danger text-white';
                          displayName = 'REJECTED';
                        }

                        return (
                          <React.Fragment key={idx}>
                            <div className="text-center flex-grow-1">
                              <div className={`rounded-circle mx-auto d-flex align-items-center justify-content-center fw-bold mb-1 ${circleClass}`} style={{ width: '32px', height: '32px', fontSize: '0.85rem' }}>
                                {isRejected && displayName === 'REJECTED' ? '✕' : idx + 1}
                              </div>
                              <span className="small fw-semibold text-dark d-block text-center" style={{ fontSize: '0.7rem' }}>{displayName}</span>
                            </div>
                            {idx < 3 && <ChevronRight size={18} className="text-muted flex-shrink-0 mx-2" />}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mb-4 p-3 bg-light border rounded">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="small text-muted">Requested Amount:</span>
                      <span className="fw-bold">₹{parseFloat(clarifyingAdvance.requested_amount).toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="small text-muted d-block mb-1">Purpose of Advance:</span>
                      <span className="small text-dark">{clarifyingAdvance.purpose}</span>
                    </div>
                  </div>

                  {/* Previous comments/remarks history */}
                  <h6 className="fw-bold text-dark mb-2">Remarks & Questions History</h6>
                  <div className="border rounded bg-light p-3 mb-4" style={{ maxHeight: '180px', overflowY: 'auto' }}>
                    {loadingComments ? (
                      <div className="text-center py-2">
                        <div className="spinner-border spinner-border-sm text-secondary" role="status"></div>
                      </div>
                    ) : clarificationComments.length === 0 ? (
                      <div className="text-center py-2 text-muted small">No remarks found.</div>
                    ) : (
                      <div className="d-flex flex-column gap-2.5">
                        {clarificationComments.map((c, idx) => (
                          <div key={idx} className="bg-white p-2.5 rounded shadow-xs border small">
                            <div className="d-flex justify-content-between mb-1">
                              <strong className="text-dark">{c.user_name}</strong>
                              <span className="text-muted extra-small">{new Date(c.created_at).toLocaleString()}</span>
                            </div>
                            <p className="mb-0 text-muted" style={{ wordBreak: 'break-word' }}>{c.comment_text}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-dark mb-1.5">Your Clarification Response</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={clarificationText}
                      onChange={(e) => setClarificationText(e.target.value)}
                      placeholder="Write your response to the manager's query..."
                      required
                    ></textarea>
                    <span className="form-text small text-muted">
                      Note: Submitting this response will transition the request status back to **Under Review** for the manager.
                    </span>
                  </div>
                </div>
                <div className="modal-footer border-top p-4 d-flex gap-2">
                  <button type="button" className="btn btn-outline-secondary flex-grow-1 py-2.5" onClick={() => setShowClarifyModal(false)} style={{ borderRadius: '8px' }}>Close</button>
                  <button type="submit" className="btn btn-primary flex-grow-1 py-2.5" style={{ borderRadius: '8px' }}>Submit Clarification</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeAdvances;
