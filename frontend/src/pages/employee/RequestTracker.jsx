import React, { useState, useEffect } from 'react';
import expenseApi from '../../api/expenseApi';
import advanceApi from '../../api/advanceApi';
import apiClient from '../../api/apiClient';
import { ClipboardList, Wallet, Hourglass, CheckCircle2, Shield, Search, Filter, Eye, Trash, CreditCard, ChevronRight, ChevronLeft, FileText } from 'lucide-react';

const RequestTracker = () => {
  const [activeTab, setActiveTab] = useState('pre-approvals'); // pre-approvals, reimbursements, advances
  const [preApprovals, setPreApprovals] = useState([]);
  const [claims, setClaims] = useState([]);
  const [advances, setAdvances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, statusFilter]);

  // Detail Modals State
  const [selectedPreApproval, setSelectedPreApproval] = useState(null);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [selectedAdvance, setSelectedAdvance] = useState(null);
  const [approvalHistory, setApprovalHistory] = useState([]);
  const [showPreModal, setShowPreModal] = useState(false);
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);

  // Status Alerts
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Clarification Comments State
  const [commentsList, setCommentsList] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const preData = await apiClient.get('/pre-approvals/my');
      const claimsData = await expenseApi.getMyClaims();
      const advancesData = await advanceApi.getMyAdvances();
      
      setPreApprovals(preData.data);
      setClaims(claimsData);
      setAdvances(advancesData);
    } catch (err) {
      console.error("Failed to load tracker data", err);
      setErrorMsg("Failed to sync your request records.");
    } finally {
      setLoading(false);
    }
  };

  const handleViewPreApproval = async (pre) => {
    setSelectedPreApproval(pre);
    setCommentsList([]);
    try {
      const res = await apiClient.get(`/approvals/comments/PRE_APPROVAL/${pre.id}`);
      setCommentsList(res.data);
    } catch (err) {
      console.error("Failed to load comments", err);
    }
    setShowPreModal(true);
  };

  const handleViewClaim = async (claimId) => {
    try {
      const claim = await expenseApi.getClaimDetails(claimId);
      setSelectedClaim(claim);
      // Fetch approval history logs
      const res = await apiClient.get(`/approvals/history/EXPENSE/${claimId}`);
      setApprovalHistory(res.data);
      // Fetch comments
      const commentsRes = await apiClient.get(`/approvals/comments/EXPENSE/${claimId}`);
      setCommentsList(commentsRes.data);
      setShowClaimModal(true);
    } catch (err) {
      console.error("Failed to load claim details", err);
    }
  };

  const handleViewAdvance = async (adv) => {
    setSelectedAdvance(adv);
    try {
      // Fetch approval history logs
      const res = await apiClient.get(`/approvals/history/ADVANCE/${adv.id}`);
      setApprovalHistory(res.data);
      // Fetch comments
      const commentsRes = await apiClient.get(`/approvals/comments/ADVANCE/${adv.id}`);
      setCommentsList(commentsRes.data);
      setShowAdvanceModal(true);
    } catch (err) {
      console.error("Failed to load advance history", err);
    }
  };

  const handleSendComment = async (refType, refId) => {
    if (!newComment.trim()) return;
    setSubmittingComment(true);
    try {
      await apiClient.post(`/approvals/comments/${refType}/${refId}?comment_text=${encodeURIComponent(newComment)}`);
      setNewComment('');
      
      // Refresh comments list
      const commentsRes = await apiClient.get(`/approvals/comments/${refType}/${refId}`);
      setCommentsList(commentsRes.data);
      
      // Update selected item status locally
      if (refType === 'PRE_APPROVAL' && selectedPreApproval) {
        setSelectedPreApproval(prev => ({ ...prev, status: 'UNDER_REVIEW' }));
      } else if (refType === 'EXPENSE' && selectedClaim) {
        setSelectedClaim(prev => ({ ...prev, status: 'UNDER_REVIEW' }));
      } else if (refType === 'ADVANCE' && selectedAdvance) {
        setSelectedAdvance(prev => ({ ...prev, status: 'UNDER_REVIEW' }));
      }
      
      // Refresh ledger datasets
      fetchData();
      
      setSuccessMsg("Clarification details submitted successfully!");
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error("Failed to send comment", err);
      setErrorMsg("Failed to submit clarification.");
      setTimeout(() => setErrorMsg(''), 4000);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteClaim = async (claimId) => {
    if (!window.confirm("Are you sure you want to delete this pending reimbursement claim?")) return;
    try {
      await expenseApi.deleteClaim(claimId);
      setSuccessMsg("Claim deleted successfully.");
      fetchData();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || "Delete failed.");
    }
  };

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'DRAFT': return 'bg-secondary text-white';
      case 'SUBMITTED': return 'bg-warning text-dark';
      case 'UNDER_REVIEW': return 'bg-info text-dark';
      case 'AWAITING_CLARIFICATION': return 'bg-warning text-dark';
      case 'APPROVED': return 'bg-success text-white';
      case 'REJECTED': return 'bg-danger text-white';
      case 'PENDING': return 'bg-warning text-dark';
      case 'APPROVED_BY_MANAGER': return 'bg-info text-dark';
      case 'VERIFIED_BY_FINANCE': return 'bg-primary text-white';
      case 'PAID': return 'bg-success text-white';
      case 'SETTLED': return 'bg-success text-white';
      case 'SETTLEMENT_PENDING': return 'bg-secondary text-white';
      case 'REJECTED_BY_MANAGER':
      case 'REJECTED_BY_FINANCE': return 'bg-danger text-white';
      default: return 'bg-secondary text-white';
    }
  };

  // Filters logic
  const filteredPreApprovals = preApprovals.filter(pre => {
    const statusMatch = statusFilter === 'ALL' || pre.status === statusFilter;
    const searchMatch = pre.title.toLowerCase().includes(searchQuery.toLowerCase()) || pre.id.toString().includes(searchQuery);
    return statusMatch && searchMatch;
  });

  const filteredClaims = claims.filter(claim => {
    const statusMatch = statusFilter === 'ALL' || claim.status === statusFilter;
    const searchMatch = claim.id.toString().includes(searchQuery) || claim.total_amount.toString().includes(searchQuery);
    return statusMatch && searchMatch;
  });

  const filteredAdvances = advances.filter(adv => {
    const statusMatch = statusFilter === 'ALL' || adv.status === statusFilter;
    const searchMatch = adv.id.toString().includes(searchQuery) || adv.requested_amount.toString().includes(searchQuery);
    return statusMatch && searchMatch;
  });

  const renderPagination = (totalItems) => {
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    if (totalItems <= itemsPerPage) return null;
    return (
      <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3">
        <span className="text-muted small">
          Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} entries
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
            disabled={currentPage === totalPages || totalPages === 0}
            onClick={() => setCurrentPage(prev => prev + 1)}
            style={{ borderRadius: '8px' }}
          >
            Next <ChevronRight size={16} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="container-fluid py-2">
      <div className="d-flex align-items-center gap-3 mb-4">
        <ClipboardList size={28} className="text-teal" style={{ color: 'var(--primary)' }} />
        <h4 className="fw-bold mb-0">Claim & Request Tracker</h4>
      </div>

      {successMsg && <div className="alert alert-success py-2 px-3 small mb-3">{successMsg}</div>}
      {errorMsg && <div className="alert alert-danger py-2 px-3 small mb-3">{errorMsg}</div>}

      {/* Tabs Row */}
      <div className="nav nav-pills mb-4 gap-2 border-bottom pb-3">
        <button
          onClick={() => { setActiveTab('pre-approvals'); setStatusFilter('ALL'); }}
          className={`btn btn-sm ${activeTab === 'pre-approvals' ? 'btn-primary' : 'btn-outline-secondary'}`}
          style={{ borderRadius: '8px' }}
        >
          <FileText size={16} className="me-2" />
          Pre-Approvals ({preApprovals.length})
        </button>
        <button
          onClick={() => { setActiveTab('reimbursements'); setStatusFilter('ALL'); }}
          className={`btn btn-sm ${activeTab === 'reimbursements' ? 'btn-primary' : 'btn-outline-secondary'}`}
          style={{ borderRadius: '8px' }}
        >
          <Wallet size={16} className="me-2" />
          Reimbursements ({claims.length})
        </button>
        <button
          onClick={() => { setActiveTab('advances'); setStatusFilter('ALL'); }}
          className={`btn btn-sm ${activeTab === 'advances' ? 'btn-primary' : 'btn-outline-secondary'}`}
          style={{ borderRadius: '8px' }}
        >
          <CreditCard size={16} className="me-2" />
          Cash Advances ({advances.length})
        </button>
      </div>

      {/* Filtering Options */}
      <div className="card kpi-card p-3 mb-4">
        <div className="row g-3">
          <div className="col-md-6">
            <div className="position-relative">
              <span className="position-absolute top-50 translate-middle-y start-0 ps-3 text-muted">
                <Search size={16} />
              </span>
              <input 
                type="text" 
                className="form-control ps-5" 
                placeholder="Search by ID, title or amount..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-4">
            <div className="d-flex align-items-center gap-2">
              <Filter size={16} className="text-muted" />
              <select 
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                {activeTab === 'pre-approvals' ? (
                  <>
                    <option value="DRAFT">Draft</option>
                    <option value="SUBMITTED">Submitted</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="AWAITING_CLARIFICATION">Awaiting Clarification</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                  </>
                ) : (
                  <>
                    <option value="PENDING">Pending</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="AWAITING_CLARIFICATION">Awaiting Clarification</option>
                    <option value="PAID">Paid / Disbursed</option>
                    <option value="REJECTED_BY_MANAGER">Rejected</option>
                    {activeTab === 'advances' && <option value="SETTLED">Settled</option>}
                  </>
                )}
              </select>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-teal" role="status"></div>
        </div>
      ) : activeTab === 'pre-approvals' ? (
        /* PRE-APPROVALS TRACKER LIST */
        <div className="card kpi-card p-4">
          <h5 className="fw-bold mb-3">Pre-Approval Requests Ledger</h5>
          {filteredPreApprovals.length === 0 ? (
            <p className="text-muted text-center py-4 mb-0">No pre-approval requests found.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Title</th>
                    <th>Estimated Amount</th>
                    <th>Purpose</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPreApprovals.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map(pre => (
                    <tr key={pre.id}>
                      <td className="fw-bold">#PRE-{pre.id}</td>
                      <td className="fw-semibold">{pre.title}</td>
                      <td className="fw-bold text-dark">₹{parseFloat(pre.estimated_amount).toFixed(2)}</td>
                      <td className="text-truncate small text-muted" style={{ maxWidth: '200px' }}>{pre.purpose}</td>
                      <td>
                        <span className={`badge ${getStatusBadgeColor(pre.status)}`}>
                          {pre.status}
                        </span>
                      </td>
                      <td className="text-end">
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => handleViewPreApproval(pre)}
                        >
                          <Eye size={14} /> Track
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {renderPagination(filteredPreApprovals.length)}
        </div>
      ) : activeTab === 'reimbursements' ? (
        /* REIMBURSEMENTS TRACKER LIST */
        <div className="card kpi-card p-4">
          <h5 className="fw-bold mb-3">Reimbursement Requests Ledger</h5>
          {filteredClaims.length === 0 ? (
            <p className="text-muted text-center py-4 mb-0">No reimbursement claims found.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Claim ID</th>
                    <th>Date Submitted</th>
                    <th>Total Amount</th>
                    <th>Current Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredClaims.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map(claim => (
                    <tr key={claim.id}>
                      <td className="fw-bold">#CLM-{claim.id}</td>
                      <td>{new Date(claim.created_at).toLocaleDateString()}</td>
                      <td className="fw-bold text-dark">₹{parseFloat(claim.total_amount).toFixed(2)}</td>
                      <td>
                        <span className={`badge ${getStatusBadgeColor(claim.status)}`}>
                          {claim.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="text-end">
                        <button 
                          className="btn btn-sm btn-outline-primary me-2"
                          onClick={() => handleViewClaim(claim.id)}
                        >
                          <Eye size={14} /> Track
                        </button>
                        {claim.status === 'PENDING' && (
                          <button 
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteClaim(claim.id)}
                          >
                            <Trash size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {renderPagination(filteredClaims.length)}
        </div>
      ) : (
        /* CASH ADVANCES TRACKER LIST */
        <div className="card kpi-card p-4">
          <h5 className="fw-bold mb-3">Cash Advances Ledger</h5>
          {filteredAdvances.length === 0 ? (
            <p className="text-muted text-center py-4 mb-0">No cash advance requests found.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Advance ID</th>
                    <th>Requested</th>
                    <th>Approved Amount</th>
                    <th>Current Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAdvances.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map(adv => (
                    <tr key={adv.id}>
                      <td className="fw-bold">#ADV-{adv.id}</td>
                      <td>₹{parseFloat(adv.requested_amount).toFixed(2)}</td>
                      <td className="fw-bold text-teal" style={{ color: 'var(--primary)' }}>
                        {adv.approved_amount ? `₹${parseFloat(adv.approved_amount).toFixed(2)}` : '—'}
                      </td>
                      <td>
                        <span className={`badge ${getStatusBadgeColor(adv.status)}`}>
                          {adv.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="text-end">
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => handleViewAdvance(adv)}
                        >
                          <Eye size={14} /> Track
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {renderPagination(filteredAdvances.length)}
        </div>
      )}

      {/* Pre-Approval Detail Modal */}
      {showPreModal && selectedPreApproval && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">Pre-Approval Status #PRE-{selectedPreApproval.id}</h5>
                <button type="button" className="btn-close" onClick={() => setShowPreModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                <div className="d-flex justify-content-between mb-4 border-bottom pb-2">
                  <div>
                    <span className="small text-muted">Status:</span>
                    <span className={`badge ms-2 ${getStatusBadgeColor(selectedPreApproval.status)}`}>{selectedPreApproval.status}</span>
                  </div>
                  <div>
                    <span className="small text-muted">Estimated:</span>
                    <span className="fw-bold ms-2 text-dark">₹{parseFloat(selectedPreApproval.estimated_amount).toFixed(2)}</span>
                  </div>
                </div>

                <div className="mb-3">
                  <span className="small text-muted d-block">Title:</span>
                  <div className="fw-semibold text-dark p-2 bg-light border rounded">{selectedPreApproval.title}</div>
                </div>

                <div className="mb-3">
                  <span className="small text-muted d-block">Purpose of Request:</span>
                  <p className="small text-dark p-2 bg-light border rounded mb-0">{selectedPreApproval.purpose}</p>
                </div>

                {selectedPreApproval.quotation_url && (
                  <div className="mb-3">
                    <span className="small text-muted d-block mb-1">Attached Quotation:</span>
                    <a 
                      href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${selectedPreApproval.quotation_url}`} 
                      target="_blank" 
                      rel="noreferrer"
                      className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-2"
                      style={{ borderRadius: '6px' }}
                    >
                      <FileText size={14} /> View Quotation Proof
                    </a>
                  </div>
                )}
                
                <hr />
                {renderCommentsSection('PRE_APPROVAL', selectedPreApproval)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Claim Detail & Timeline Modal */}
      {showClaimModal && selectedClaim && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">Reimbursement Audit Timeline #CLM-{selectedClaim.id}</h5>
                <button type="button" className="btn-close" onClick={() => setShowClaimModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                {/* Custom Timeline steps */}
                <h6 className="fw-bold text-muted small mb-3">Approval Workflow Steps</h6>
                <div className="d-flex justify-content-between align-items-center mb-4 p-3 bg-light rounded border">
                  {['PENDING', 'APPROVED', 'VERIFIED', 'PAID'].map((stepName, idx) => {
                    let active = false;
                    if (stepName === 'PENDING') active = true;
                    if (stepName === 'APPROVED' && ['APPROVED_BY_MANAGER', 'VERIFIED_BY_FINANCE', 'PAID'].includes(selectedClaim.status)) active = true;
                    if (stepName === 'VERIFIED' && ['VERIFIED_BY_FINANCE', 'PAID'].includes(selectedClaim.status)) active = true;
                    if (stepName === 'PAID' && selectedClaim.status === 'PAID') active = true;

                    return (
                      <React.Fragment key={idx}>
                        <div className="text-center">
                          <div className={`rounded-circle mx-auto d-flex align-items-center justify-content-center fw-bold ${active ? 'bg-success text-white' : 'bg-secondary text-white-50'}`} style={{ width: '32px', height: '32px', fontSize: '0.85rem' }}>
                            {idx + 1}
                          </div>
                          <span className="small d-block mt-1 fw-semibold text-dark" style={{ fontSize: '0.75rem' }}>{stepName}</span>
                        </div>
                        {idx < 3 && <ChevronRight size={18} className="text-muted" />}
                      </React.Fragment>
                    );
                  })}
                </div>

                <div className="row mb-3">
                  <div className="col-sm-6">
                    <span className="small text-muted d-block">Claim Value:</span>
                    <h5 className="fw-bold text-teal" style={{ color: 'var(--primary)' }}>₹{selectedClaim.total_amount}</h5>
                  </div>
                  {selectedClaim.status === 'PAID' && (
                    <div className="col-sm-6">
                      <span className="small text-muted d-block">Bank UTR reference:</span>
                      <span className="badge bg-success font-monospace py-1.5 px-3">{selectedClaim.utr_number || 'UTR-8239129'}</span>
                    </div>
                  )}
                </div>

                <h6 className="fw-bold text-dark mb-2">Claim Line Items</h6>
                <div className="list-group mb-4">
                  {selectedClaim.items && selectedClaim.items.map((item, idx) => (
                    <div key={idx} className="list-group-item d-flex justify-content-between align-items-center">
                      <div>
                        <div className="fw-semibold small">{item.vendor}</div>
                        <span className="text-muted extra-small">{item.category} • {item.date} {item.description && `(${item.description})`}</span>
                      </div>
                      <span className="fw-bold small">₹{item.amount}</span>
                    </div>
                  ))}
                </div>

                <h6 className="fw-bold text-dark mb-2">Audit Trails & Comments</h6>
                {approvalHistory.length === 0 ? (
                  <p className="small text-muted mb-0">No approval remarks registered yet.</p>
                ) : (
                  <div className="border rounded p-3 bg-light">
                    {approvalHistory.map((log, idx) => (
                      <div key={idx} className="mb-2 pb-2 border-bottom last-border-none">
                        <div className="d-flex justify-content-between">
                          <span className="small fw-bold">{log.approver_name}</span>
                          <span className="extra-small text-muted">{new Date(log.created_at).toLocaleString()}</span>
                        </div>
                        <p className="small text-muted mb-0">{log.remarks || 'Approved without comment.'}</p>
                      </div>
                    ))}
                  </div>
                )}
                
                <hr />
                {renderCommentsSection('EXPENSE', selectedClaim)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Advance Detail & Timeline Modal */}
      {showAdvanceModal && selectedAdvance && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">Advance Fund Details #ADV-{selectedAdvance.id}</h5>
                <button type="button" className="btn-close" onClick={() => setShowAdvanceModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                <div className="d-flex justify-content-between mb-4 border-bottom pb-2">
                  <div>
                    <span className="small text-muted">Status:</span>
                    <span className={`badge ms-2 ${getStatusBadgeColor(selectedAdvance.status)}`}>{selectedAdvance.status}</span>
                  </div>
                  <div>
                    <span className="small text-muted">Requested:</span>
                    <span className="fw-bold ms-2 text-dark">₹{selectedAdvance.requested_amount}</span>
                  </div>
                </div>

                {/* Advance Workflow Stages Timeline */}
                <h6 className="fw-bold text-muted small mb-3">Advance Workflow Stages</h6>
                <div className="d-flex justify-content-between align-items-center mb-4 p-3 bg-light rounded border">
                  {['SUBMITTED', 'APPROVED BY MANAGER', 'DISBURSED (PAID)', 'SETTLED'].map((stepName, idx) => {
                    let active = false;
                    const status = selectedAdvance.status;
                    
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

                <div className="mb-3">
                  <span className="small text-muted d-block">Purpose of Funds:</span>
                  <p className="small text-dark p-2 bg-light border rounded mb-0">{selectedAdvance.purpose}</p>
                </div>

                {selectedAdvance.approved_amount && (
                  <div className="mb-3">
                    <span className="small text-muted d-block">Approved Amount:</span>
                    <h5 className="fw-bold text-teal" style={{ color: 'var(--primary)' }}>₹{selectedAdvance.approved_amount}</h5>
                  </div>
                )}

                {/* Audit Comments log */}
                <h6 className="fw-bold text-dark mb-2">Remarks History</h6>
                {approvalHistory.length === 0 ? (
                  <p className="small text-muted mb-0">No approval remarks registered yet.</p>
                ) : (
                  <div className="border rounded p-3 bg-light">
                    {approvalHistory.map((log, idx) => (
                      <div key={idx} className="mb-2 pb-2 border-bottom last-border-none">
                        <div className="d-flex justify-content-between">
                          <span className="small fw-bold">{log.approver_name}</span>
                          <span className="extra-small text-muted">{new Date(log.created_at).toLocaleString()}</span>
                        </div>
                        <p className="small text-muted mb-0">{log.remarks || 'Approved without comment.'}</p>
                      </div>
                    ))}
                  </div>
                )}
                
                <hr />
                {renderCommentsSection('ADVANCE', selectedAdvance)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderCommentsSection = (refType, item) => {
    const isAwaitingClarification = item.status === 'AWAITING_CLARIFICATION';
    
    return (
      <div className="mt-3">
        <h6 className="fw-bold text-dark mb-2">Clarification & Comments</h6>
        
        {isAwaitingClarification && (
          <div className="alert alert-warning py-2.5 px-3 border-0 rounded-3 shadow-xs small mb-3">
            <div className="d-flex gap-2">
              <Hourglass size={16} className="text-warning flex-shrink-0 mt-0.5" />
              <div>
                <strong>Clarification Required:</strong> The manager has requested additional details about this expense. Please review their query below, write your response in the comment box, and click "Submit Clarification".
              </div>
            </div>
          </div>
        )}

        {commentsList.length === 0 ? (
          <p className="small text-muted mb-2">No clarification comments registered.</p>
        ) : (
          <div className="border rounded p-2.5 bg-light mb-3" style={{ maxHeight: '180px', overflowY: 'auto' }}>
            {commentsList.map((c, idx) => (
              <div key={idx} className={`mb-2 pb-2 ${idx < commentsList.length - 1 ? 'border-bottom' : ''} small`}>
                <div className="d-flex justify-content-between mb-0.5">
                  <span className="fw-bold text-dark">{c.user_name}</span>
                  <span className="extra-small text-muted">{new Date(c.created_at).toLocaleString()}</span>
                </div>
                <p className="mb-0 text-muted">{c.comment_text}</p>
              </div>
            ))}
          </div>
        )}

        {isAwaitingClarification && (
          <div className="bg-light p-3 rounded border">
            <label className="form-label small fw-bold text-dark mb-1.5">Your Clarification Response</label>
            <textarea
              className="form-control form-control-sm mb-2"
              rows="2.5"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Provide the requested details about the expense..."
              disabled={submittingComment}
            ></textarea>
            <button
              type="button"
              className="btn btn-sm btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-1.5"
              onClick={() => handleSendComment(refType, item.id)}
              disabled={submittingComment || !newComment.trim()}
              style={{ borderRadius: '6px' }}
            >
              Submit Clarification Details
            </button>
          </div>
        )}
      </div>
    );
  };
};

export default RequestTracker;
