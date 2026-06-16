import React, { useState, useEffect } from 'react';
import managerApi from '../../api/managerApi';
import apiClient from '../../api/apiClient';
import { 
  Receipt, Search, Filter, Calendar, FileText, User, 
  DollarSign, Wallet, ClipboardList, Info, MessageSquare, X, Check, Eye, ExternalLink, Paperclip, ChevronLeft, ChevronRight 
} from 'lucide-react';

const ManagerReimbursements = () => {
  const [claims, setClaims] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modal State
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState('');
  const [remarks, setRemarks] = useState('');
  const [commentsList, setCommentsList] = useState([]);
  const [submittingAction, setSubmittingAction] = useState(false);

  useEffect(() => {
    setCurrentPage(1);
    fetchData();
  }, [filterEmployee, filterCategory, filterStatus]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch team members
      const teamRes = await managerApi.getTeamMembers();
      setTeamMembers(teamRes || []);

      // 2. Fetch claims with filters
      const params = {};
      if (filterEmployee) params.employee_id = parseInt(filterEmployee);
      if (filterCategory) params.category = filterCategory;
      if (filterStatus) params.status = filterStatus;

      const claimsRes = await managerApi.getTeamExpenses(params);
      setClaims(claimsRes || []);
    } catch (err) {
      console.error("Failed to load claims data", err);
      setError('Failed to fetch reimbursement claims.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetails = async (claim) => {
    setSelectedClaim(claim);
    setRemarks('');
    setModalError('');
    setShowModal(true);
    setModalLoading(true);
    setCommentsList([]);

    try {
      // Fetch comments for this claim
      const commentsRes = await apiClient.get(`/approvals/comments/EXPENSE/${claim.id}`);
      setCommentsList(commentsRes.data || []);
    } catch (err) {
      console.error("Failed to fetch comments for claim", err);
    } finally {
      setModalLoading(false);
    }
  };

  const handleSubmitAction = async (status) => {
    if (!selectedClaim) return;

    if (status === 'CLARIFICATION' && !remarks.trim()) {
      setModalError('Remarks are required to request clarification.');
      return;
    }

    setSubmittingAction(true);
    setModalError('');

    try {
      const actionData = {
        status,
        remarks: remarks || undefined
      };

      await managerApi.processApprovalAction('expense', selectedClaim.id, actionData);
      
      setSuccessMsg(`Successfully processed Claim #${selectedClaim.id} as ${status}`);
      setShowModal(false);
      setSelectedClaim(null);
      
      // Auto-dismiss success message
      setTimeout(() => setSuccessMsg(''), 5000);
      
      // Refresh list
      fetchData();
    } catch (err) {
      setModalError(err.response?.data?.detail || 'Failed to submit approval action.');
    } finally {
      setSubmittingAction(false);
    }
  };

  // Filter claims locally by search term (ID, employee name, description, vendor)
  const filteredClaims = claims.filter(claim => {
    const term = searchTerm.toLowerCase();
    const matchesBasic = (
      claim.employee_name?.toLowerCase().includes(term) ||
      claim.id.toString().includes(term)
    );
    
    const matchesItems = claim.items?.some(item => 
      item.vendor?.toLowerCase().includes(term) ||
      item.description?.toLowerCase().includes(term)
    );

    return matchesBasic || matchesItems;
  });

  // KPI calculations
  const totalRequested = filteredClaims.reduce((sum, c) => sum + c.total_amount, 0);
  const pendingCount = filteredClaims.filter(c => ['PENDING', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION'].includes(c.status)).length;
  const approvedCount = filteredClaims.filter(c => ['APPROVED_BY_MANAGER', 'VERIFIED_BY_FINANCE', 'PAID'].includes(c.status)).length;

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'PENDING':
      case 'UNDER_REVIEW':
        return 'bg-warning text-dark border border-warning-subtle';
      case 'AWAITING_CLARIFICATION':
        return 'bg-info text-dark border border-info-subtle';
      case 'APPROVED_BY_MANAGER':
        return 'bg-primary text-white border border-primary-subtle';
      case 'VERIFIED_BY_FINANCE':
        return 'bg-info text-white';
      case 'PAID':
        return 'bg-success text-white';
      case 'REJECTED_BY_MANAGER':
      case 'REJECTED_BY_FINANCE':
      case 'REJECTED':
        return 'bg-danger text-white border border-danger-subtle';
      default:
        return 'bg-secondary text-white';
    }
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      {/* Title Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Reimbursements Management</h4>
          <p className="text-muted small mb-0">Oversee, approve, reject, or request clarification on employee reimbursement claims</p>
        </div>
      </div>

      {/* Alert Messages */}
      {error && <div className="alert alert-danger shadow-sm border-0">{error}</div>}
      {successMsg && (
        <div className="alert alert-success shadow-sm d-flex align-items-center gap-2 border-0">
          <Check size={18} /> {successMsg}
        </div>
      )}

      {/* KPI Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm p-3 bg-white rounded-3 d-flex flex-row align-items-center justify-content-between" style={{ border: '1px solid var(--border-color)' }}>
            <div>
              <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider mb-1">Pending Review</span>
              <h3 className="fw-bold text-dark mb-0">{pendingCount}</h3>
            </div>
            <div className="p-3 rounded-circle text-warning" style={{ backgroundColor: 'rgba(255, 193, 7, 0.1)' }}>
              <ClipboardList size={24} />
            </div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm p-3 bg-white rounded-3 d-flex flex-row align-items-center justify-content-between" style={{ border: '1px solid var(--border-color)' }}>
            <div>
              <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider mb-1">Total Claimed Amount</span>
              <h3 className="fw-bold text-primary mb-0">₹{totalRequested.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</h3>
            </div>
            <div className="p-3 rounded-circle text-primary" style={{ backgroundColor: 'rgba(132, 94, 194, 0.1)' }}>
              <DollarSign size={24} />
            </div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm p-3 bg-white rounded-3 d-flex flex-row align-items-center justify-content-between" style={{ border: '1px solid var(--border-color)' }}>
            <div>
              <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider mb-1">Approved Claims</span>
              <h3 className="fw-bold text-success mb-0">{approvedCount}</h3>
            </div>
            <div className="p-3 rounded-circle text-success" style={{ backgroundColor: 'rgba(40, 167, 69, 0.1)' }}>
              <Wallet size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters panel */}
      <div className="card border-0 shadow-sm p-4 bg-white mb-4 rounded-3" style={{ border: '1px solid var(--border-color)' }}>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <div className="position-relative">
              <span className="position-absolute top-50 translate-middle-y start-0 ps-3 text-muted">
                <Search size={16} />
              </span>
              <input 
                type="text" 
                className="form-control ps-5" 
                placeholder="Search by Employee, ID, Vendor, or Details..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>
          </div>

          <div className="col-12 col-sm-6 col-md-2">
            <select 
              className="form-select"
              value={filterEmployee}
              onChange={(e) => { setFilterEmployee(e.target.value); setCurrentPage(1); }}
            >
              <option value="">All Employees</option>
              {teamMembers.map(m => (
                <option key={m.id} value={m.id}>{m.full_name}</option>
              ))}
            </select>
          </div>

          <div className="col-12 col-sm-6 col-md-2">
            <select 
              className="form-select"
              value={filterCategory}
              onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }}
            >
              <option value="">All Categories</option>
              <option value="Travel">Travel</option>
              <option value="Meals">Meals</option>
              <option value="Lodging">Lodging</option>
              <option value="Equipment">Equipment</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="col-12 col-sm-6 col-md-2">
            <select 
              className="form-select"
              value={filterStatus}
              onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending Manager</option>
              <option value="Awaiting_Clarification">Awaiting Clarification</option>
              <option value="Approved_by_Manager">Approved by Manager</option>
              <option value="Verified_by_Finance">Verified by Finance</option>
              <option value="Paid">Paid / Disbursed</option>
              <option value="Rejected_by_Manager">Rejected by Manager</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="card border-0 shadow-sm rounded-3 bg-white" style={{ border: '1px solid var(--border-color)', overflow: 'hidden' }}>
        {loading ? (
          <div className="d-flex justify-content-center align-items-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading Reimbursements...</span>
            </div>
          </div>
        ) : filteredClaims.length === 0 ? (
          <div className="text-center py-5">
            <Info size={40} className="text-muted mb-2" />
            <h5 className="fw-semibold text-muted mb-1">No Reimbursements Found</h5>
            <p className="text-muted small mb-0">No claims found matching the current filters.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="bg-light text-uppercase text-muted" style={{ fontSize: '0.75rem', letterSpacing: '0.5px' }}>
                  <tr>
                    <th className="py-3 px-4">Claim ID</th>
                    <th className="py-3">Employee</th>
                    <th className="py-3">Items Count</th>
                    <th className="py-3">Total Claim Amount</th>
                    <th className="py-3">Date Submitted</th>
                    <th className="py-3">Status</th>
                    <th className="py-3 text-end px-4">Action</th>
                  </tr>
                </thead>
                <tbody style={{ fontSize: '0.9rem' }}>
                  {(() => {
                    const paginatedClaims = filteredClaims.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
                    return paginatedClaims.map((claim) => (
                      <tr key={claim.id}>
                        <td className="py-3 px-4 fw-bold text-dark">#CLM-{claim.id}</td>
                        <td className="py-3">
                          <div className="fw-semibold text-dark">{claim.employee_name}</div>
                          <div className="text-muted extra-small" style={{ fontSize: '0.75rem' }}>ID #{claim.employee_id}</div>
                        </td>
                        <td className="py-3 text-muted">
                          {claim.items?.length || 0} items
                        </td>
                        <td className="py-3 fw-bold text-dark">₹{claim.total_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="py-3 text-muted small">
                          <span className="d-flex align-items-center gap-1">
                            <Calendar size={13} />
                            {claim.created_at?.split(' ')[0]}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className={`badge px-2.5 py-1.5 rounded-pill text-uppercase ${getStatusBadgeColor(claim.status)}`} style={{ fontSize: '0.75rem' }}>
                            {claim.status?.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 text-end px-4">
                          <button 
                            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1 py-1.5 px-3"
                            style={{ borderRadius: '8px' }}
                            onClick={() => handleOpenDetails(claim)}
                          >
                            <Eye size={14} /> View
                          </button>
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>

            {/* Pagination Toolbar */}
            {filteredClaims.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3 px-4 pb-3 bg-white">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredClaims.length)} of {filteredClaims.length} entries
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
                    disabled={currentPage === Math.ceil(filteredClaims.length / itemsPerPage)}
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

      {/* Details Modal */}
      {showModal && selectedClaim && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', overflowY: 'auto' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              
              {/* Modal Header */}
              <div className="modal-header border-bottom p-4">
                <div>
                  <h5 className="modal-title fw-bold text-dark mb-0">Reimbursement Claim Details</h5>
                  <span className="text-muted small">Submitted by {selectedClaim.employee_name} • Claim ID #CLM-{selectedClaim.id}</span>
                </div>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>

              {/* Modal Body */}
              <div className="modal-body p-4" style={{ maxHeight: '65vh', overflowY: 'auto' }}>
                {modalError && <div className="alert alert-danger py-2.5 small mb-3">{modalError}</div>}
                
                {modalLoading ? (
                  <div className="d-flex justify-content-center align-items-center py-5">
                    <div className="spinner-border text-primary" role="status"></div>
                  </div>
                ) : (
                  <>
                    {/* Workflow timeline */}
                    <div className="mb-4">
                      <h6 className="fw-bold text-muted small mb-3">Reimbursement Workflow Stages</h6>
                      <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded border" style={{ borderColor: 'var(--border-color)' }}>
                        {['SUBMITTED', 'APPROVED BY MANAGER', 'VERIFIED BY FINANCE', 'DISBURSED (PAID)'].map((stepName, idx) => {
                          let active = false;
                          const status = selectedClaim.status;
                          
                          if (stepName === 'SUBMITTED') {
                            active = true;
                          } else if (stepName === 'APPROVED BY MANAGER') {
                            active = ['APPROVED_BY_MANAGER', 'VERIFIED_BY_FINANCE', 'PAID'].includes(status);
                          } else if (stepName === 'VERIFIED BY FINANCE') {
                            active = ['VERIFIED_BY_FINANCE', 'PAID'].includes(status);
                          } else if (stepName === 'DISBURSED (PAID)') {
                            active = status === 'PAID';
                          }

                          let isRejected = ['REJECTED', 'REJECTED_BY_MANAGER', 'REJECTED_BY_FINANCE'].includes(status);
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

                    <div className="row g-4">
                      {/* Left Column: Details */}
                      <div className="col-12 col-md-6 border-end-md">
                        <div className="mb-4">
                          <span className="text-muted small d-block mb-1">Total Claim Amount</span>
                          <h3 className="fw-bold text-primary mb-0">₹{selectedClaim.total_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</h3>
                        </div>

                        <div className="row g-3 mb-4">
                          <div className="col-6">
                            <span className="text-muted small d-block">Submitted Date</span>
                            <span className="fw-semibold text-dark small d-flex align-items-center gap-1 mt-1">
                              <Calendar size={14} className="text-muted" />
                              {selectedClaim.created_at?.split('T')[0] || selectedClaim.created_at}
                            </span>
                          </div>
                          <div className="col-6">
                            <span className="text-muted small d-block">Current Status</span>
                            <span className={`badge px-2.5 py-1.5 rounded-pill text-uppercase mt-1.5 d-inline-block ${getStatusBadgeColor(selectedClaim.status)}`} style={{ fontSize: '0.7rem' }}>
                              {selectedClaim.status?.replace(/_/g, ' ')}
                            </span>
                          </div>
                        </div>

                        <span className="text-muted small d-block mb-2 fw-semibold">Claim Line Items ({selectedClaim.items?.length || 0})</span>
                        <div className="border rounded bg-light p-2 mb-3" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                          <div className="d-flex flex-column gap-2">
                            {selectedClaim.items && selectedClaim.items.map((item, idx) => (
                              <div key={idx} className="bg-white p-2.5 rounded border small">
                                <div className="d-flex justify-content-between align-items-start mb-1">
                                  <strong className="text-dark">{item.vendor || 'Unknown Vendor'}</strong>
                                  <span className="fw-bold text-dark">₹{item.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                                </div>
                                <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                  Category: <span className="badge bg-secondary-soft text-secondary rounded-pill py-0.5 px-2">{item.category}</span>
                                  {item.date && ` • Date: ${item.date}`}
                                </div>
                                {item.description && (
                                  <p className="mb-0 text-muted extra-small mt-1.5 border-top pt-1.5">
                                    {item.description}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {selectedClaim.receipts && selectedClaim.receipts.length > 0 && (
                          <div className="mb-3">
                            <span className="text-muted small d-block mb-1.5 fw-semibold">Receipt Attachments ({selectedClaim.receipts.length})</span>
                            <div className="d-flex flex-wrap gap-2">
                              {selectedClaim.receipts.map((rec, idx) => (
                                <a 
                                  key={rec.id}
                                  href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${rec.file_url}`} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="btn btn-outline-secondary btn-sm py-2 px-3 d-inline-flex align-items-center gap-1.5"
                                  style={{ borderRadius: '8px' }}
                                >
                                  <Paperclip size={14} /> Receipt Bill #{idx + 1}
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {selectedClaim.status === 'PAID' && (
                          <div className="p-3 bg-success-soft rounded-3 border border-success-subtle mt-4">
                            <span className="text-muted small d-block mb-1">Disbursement Reference</span>
                            <div className="fw-bold text-success font-monospace small">UTR: {selectedClaim.utr_number || 'N/A'}</div>
                          </div>
                        )}
                      </div>

                      {/* Right Column: Comments & Remarks */}
                      <div className="col-12 col-md-6 d-flex flex-column">
                        <h6 className="fw-bold text-dark mb-2 d-flex align-items-center gap-1.5">
                          <MessageSquare size={16} className="text-muted" /> Remarks & Clarification Thread
                        </h6>

                        <div className="flex-grow-1 border rounded bg-light p-3 mb-3" style={{ minHeight: '180px', maxHeight: '300px', overflowY: 'auto' }}>
                          {commentsList.length === 0 ? (
                            <div className="text-center py-4 text-muted small">
                              No remarks or clarification logs yet.
                            </div>
                          ) : (
                            <div className="d-flex flex-column gap-3">
                              {commentsList.map((c, idx) => (
                                <div key={idx} className="bg-white p-2.5 rounded shadow-sm border small">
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

                        {['PENDING', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION'].includes(selectedClaim.status) && (
                          <div className="mt-auto">
                            <label className="form-label small fw-bold text-dark mb-1">Audit Remarks / Clarification Query</label>
                            <textarea 
                              className="form-control shadow-none"
                              rows="3"
                              value={remarks}
                              onChange={(e) => setRemarks(e.target.value)}
                              placeholder="Enter review remarks, justification, or questions for clarification..."
                            ></textarea>
                            <span className="form-text small text-muted d-block mt-1">
                              Remarks are **required** if requesting clarification.
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div className="modal-footer border-top p-4 d-flex gap-2">
                {selectedClaim && ['PENDING', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION'].includes(selectedClaim.status) ? (
                  <>
                    <button 
                      type="button" 
                      className="btn btn-outline-danger flex-grow-1 py-2.5 d-flex align-items-center justify-content-center gap-1.5"
                      onClick={() => handleSubmitAction('REJECTED')}
                      disabled={submittingAction}
                      style={{ borderRadius: '8px' }}
                    >
                      <X size={16} /> Reject Claim
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-outline-info flex-grow-1 py-2.5 d-flex align-items-center justify-content-center gap-1.5 text-info-dark"
                      onClick={() => handleSubmitAction('CLARIFICATION')}
                      disabled={submittingAction}
                      style={{ borderRadius: '8px', border: '1px solid #0dcaf0' }}
                    >
                      <MessageSquare size={16} /> Clarification
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-success flex-grow-1 py-2.5 d-flex align-items-center justify-content-center gap-1.5"
                      onClick={() => handleSubmitAction('APPROVED')}
                      disabled={submittingAction}
                      style={{ borderRadius: '8px' }}
                    >
                      <Check size={16} /> Approve Claim
                    </button>
                  </>
                ) : (
                  <button 
                    type="button" 
                    className="btn btn-secondary w-100 py-2.5"
                    onClick={() => setShowModal(false)}
                    style={{ borderRadius: '8px' }}
                  >
                    Close Window
                  </button>
                )}
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerReimbursements;
