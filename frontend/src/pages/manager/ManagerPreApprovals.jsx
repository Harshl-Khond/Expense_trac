import React, { useState, useEffect } from 'react';
import managerApi from '../../api/managerApi';
import apiClient from '../../api/apiClient';
import { 
  FileText, Search, Filter, Calendar, User, 
  DollarSign, ClipboardList, Info, MessageSquare, X, Check, Eye, ExternalLink, Paperclip,
  ChevronLeft, ChevronRight
} from 'lucide-react';

const ManagerPreApprovals = () => {
  const [preApprovals, setPreApprovals] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modal State
  const [selectedPre, setSelectedPre] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState('');
  const [remarks, setRemarks] = useState('');
  const [commentsList, setCommentsList] = useState([]);
  const [submittingAction, setSubmittingAction] = useState(false);

  useEffect(() => {
    fetchData();
  }, [filterEmployee, filterStatus]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch team members
      const teamRes = await managerApi.getTeamMembers();
      setTeamMembers(teamRes || []);

      // 2. Fetch pre-approvals with filters
      const params = {};
      if (filterEmployee) params.employee_id = parseInt(filterEmployee);
      if (filterStatus) params.status = filterStatus;

      const preRes = await managerApi.getTeamPreApprovals(params);
      setPreApprovals(preRes || []);
    } catch (err) {
      console.error("Failed to load pre-approvals data", err);
      setError('Failed to fetch pre-approval requests.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetails = async (pre) => {
    setSelectedPre(pre);
    setRemarks('');
    setModalError('');
    setShowModal(true);
    setModalLoading(true);
    setCommentsList([]);

    try {
      // Fetch comments for this pre-approval request (ref_type is PRE_APPROVAL)
      const commentsRes = await apiClient.get(`/approvals/comments/PRE_APPROVAL/${pre.id}`);
      setCommentsList(commentsRes.data || []);
    } catch (err) {
      console.error("Failed to fetch comments for pre-approval", err);
    } finally {
      setModalLoading(false);
    }
  };

  const handleSubmitAction = async (status) => {
    if (!selectedPre) return;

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

      await managerApi.processApprovalAction('pre-approval', selectedPre.id, actionData);
      
      setSuccessMsg(`Successfully set Request #${selectedPre.id} to ${status}`);
      setShowModal(false);
      setSelectedPre(null);
      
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

  // Filter pre-approvals locally by search term
  const filteredPreApprovals = preApprovals.filter(pre => {
    const term = searchTerm.toLowerCase();
    return (
      pre.employee_name?.toLowerCase().includes(term) ||
      pre.title?.toLowerCase().includes(term) ||
      pre.purpose?.toLowerCase().includes(term) ||
      pre.id.toString().includes(term)
    );
  });

  // KPI calculations
  const totalEstimated = filteredPreApprovals.reduce((sum, p) => sum + p.estimated_amount, 0);
  const pendingCount = filteredPreApprovals.filter(p => ['SUBMITTED', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION'].includes(p.status)).length;
  const approvedCount = filteredPreApprovals.filter(p => p.status === 'APPROVED').length;

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'SUBMITTED':
      case 'UNDER_REVIEW':
        return 'bg-warning text-dark border border-warning-subtle';
      case 'AWAITING_CLARIFICATION':
        return 'bg-info text-dark border border-info-subtle';
      case 'APPROVED':
        return 'bg-success text-white border border-success-subtle';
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
          <h4 className="fw-bold mb-0 text-dark">Pre-Approval Requests</h4>
          <p className="text-muted small mb-0">Review, approve, or reject employee pre-expense approvals before they spend</p>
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
              <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider mb-1">Pending Action</span>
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
              <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider mb-1">Total Estimated Amount</span>
              <h3 className="fw-bold text-primary mb-0">₹{totalEstimated.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</h3>
            </div>
            <div className="p-3 rounded-circle text-primary" style={{ backgroundColor: 'rgba(132, 94, 194, 0.1)' }}>
              <DollarSign size={24} />
            </div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm p-3 bg-white rounded-3 d-flex flex-row align-items-center justify-content-between" style={{ border: '1px solid var(--border-color)' }}>
            <div>
              <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider mb-1">Approved Pre-Approvals</span>
              <h3 className="fw-bold text-success mb-0">{approvedCount}</h3>
            </div>
            <div className="p-3 rounded-circle text-success" style={{ backgroundColor: 'rgba(40, 167, 69, 0.1)' }}>
              <Check size={24} />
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
                placeholder="Search by Employee name, Title, Purpose or ID..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>
          </div>

          <div className="col-12 col-sm-6 col-md-3">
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

          <div className="col-12 col-sm-6 col-md-3">
            <select 
              className="form-select"
              value={filterStatus}
              onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
            >
              <option value="">All Statuses</option>
              <option value="Submitted">Submitted / Pending</option>
              <option value="Awaiting_Clarification">Awaiting Clarification</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="card border-0 shadow-sm rounded-3 bg-white" style={{ border: '1px solid var(--border-color)', overflow: 'hidden' }}>
        {loading ? (
          <div className="d-flex justify-content-center align-items-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading Pre-Approvals...</span>
            </div>
          </div>
        ) : filteredPreApprovals.length === 0 ? (
          <div className="text-center py-5">
            <Info size={40} className="text-muted mb-2" />
            <h5 className="fw-semibold text-muted mb-1">No Pre-Approval Requests Found</h5>
            <p className="text-muted small mb-0">No requests match the current filters.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="bg-light text-uppercase text-muted" style={{ fontSize: '0.75rem', letterSpacing: '0.5px' }}>
                  <tr>
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3">Employee</th>
                    <th className="py-3">Request Title</th>
                    <th className="py-3">Estimated Amount</th>
                    <th className="py-3">Submission Date</th>
                    <th className="py-3">Status</th>
                    <th className="py-3 text-end px-4">Action</th>
                  </tr>
                </thead>
                <tbody style={{ fontSize: '0.9rem' }}>
                  {(() => {
                    const paginatedPreApprovals = filteredPreApprovals.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
                    return paginatedPreApprovals.map((pre) => (
                      <tr key={pre.id}>
                        <td className="py-3 px-4 fw-bold text-dark">#PRE-{pre.id}</td>
                        <td className="py-3">
                          <div className="fw-semibold text-dark">{pre.employee_name}</div>
                          <div className="text-muted extra-small" style={{ fontSize: '0.75rem' }}>ID #{pre.employee_id}</div>
                        </td>
                        <td className="py-3 text-dark fw-medium text-truncate" style={{ maxWidth: '200px' }} title={pre.title}>
                          {pre.title}
                        </td>
                        <td className="py-3 fw-bold text-dark">₹{pre.estimated_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="py-3 text-muted small">
                          <span className="d-flex align-items-center gap-1">
                            <Calendar size={13} />
                            {pre.created_at?.split(' ')[0]}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className={`badge px-2.5 py-1.5 rounded-pill text-uppercase ${getStatusBadgeColor(pre.status)}`} style={{ fontSize: '0.75rem' }}>
                            {pre.status?.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 text-end px-4">
                          <button 
                            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1 py-1.5 px-3"
                            style={{ borderRadius: '8px' }}
                            onClick={() => handleOpenDetails(pre)}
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
            {filteredPreApprovals.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3 px-4 pb-3 bg-white">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredPreApprovals.length)} of {filteredPreApprovals.length} entries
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
                    disabled={currentPage === Math.ceil(filteredPreApprovals.length / itemsPerPage)}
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
      {showModal && selectedPre && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', overflowY: 'auto' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              
              {/* Modal Header */}
              <div className="modal-header border-bottom p-4">
                <div>
                  <h5 className="modal-title fw-bold text-dark mb-0">Pre-Approval Details</h5>
                  <span className="text-muted small">Submitted by {selectedPre.employee_name} • Request ID #PRE-{selectedPre.id}</span>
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
                    {/* Visual Workflow Stages Timeline */}
                    <div className="mb-4">
                      <h6 className="fw-bold text-muted small mb-3">Pre-Approval Workflow Stages</h6>
                      <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded border" style={{ borderColor: 'var(--border-color)' }}>
                        {['SUBMITTED', 'APPROVED'].map((stepName, idx) => {
                          let active = false;
                          const status = selectedPre.status;
                          
                          if (stepName === 'SUBMITTED') {
                            active = true;
                          } else if (stepName === 'APPROVED') {
                            active = status === 'APPROVED';
                          }

                          let isRejected = status === 'REJECTED';
                          let circleClass = 'bg-secondary text-white-50';
                          let displayName = stepName;
                          
                          if (active) {
                            circleClass = 'bg-success text-white';
                          } else if (isRejected && stepName === 'APPROVED') {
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
                              {idx < 1 && <ChevronRight size={18} className="text-muted flex-shrink-0 mx-2" />}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>

                    <div className="row g-4">
                      {/* Left Column: Details */}
                      <div className="col-12 col-md-6 border-end-md">
                        <div className="mb-3">
                          <span className="text-muted small d-block mb-1">Request Title</span>
                          <h6 className="fw-bold text-dark mb-0">{selectedPre.title}</h6>
                        </div>

                        <div className="mb-4">
                          <span className="text-muted small d-block mb-1">Estimated Budget</span>
                          <h3 className="fw-bold text-primary mb-0">₹{selectedPre.estimated_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</h3>
                        </div>

                        <div className="row g-3 mb-3">
                          <div className="col-6">
                            <span className="text-muted small d-block">Submitted Date</span>
                            <span className="fw-semibold text-dark small d-flex align-items-center gap-1 mt-1">
                              <Calendar size={14} className="text-muted" />
                              {selectedPre.created_at}
                            </span>
                          </div>
                          <div className="col-6">
                            <span className="text-muted small d-block">Current Status</span>
                            <span className={`badge px-2.5 py-1.5 rounded-pill text-uppercase mt-1.5 d-inline-block ${getStatusBadgeColor(selectedPre.status)}`} style={{ fontSize: '0.7rem' }}>
                              {selectedPre.status?.replace(/_/g, ' ')}
                            </span>
                          </div>
                        </div>

                        <div className="mb-3">
                          <span className="text-muted small d-block mb-1">Business Purpose</span>
                          <p className="text-dark p-3 rounded bg-light border small mb-0" style={{ whiteSpace: 'pre-line' }}>{selectedPre.purpose}</p>
                        </div>

                        {selectedPre.quotation_url && (
                          <div className="mb-3">
                            <span className="text-muted small d-block mb-1.5">Attached Quotation / Proof</span>
                            <a 
                              href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${selectedPre.quotation_url}`} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="btn btn-outline-secondary btn-sm py-2 px-3 d-inline-flex align-items-center gap-1.5"
                              style={{ borderRadius: '8px' }}
                            >
                              <ExternalLink size={14} /> View Quotation Proof
                            </a>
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

                        {['SUBMITTED', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION'].includes(selectedPre.status) && (
                          <div className="mt-auto">
                            <label className="form-label small fw-bold text-dark mb-1">Audit Remarks / Clarification Query</label>
                            <textarea 
                              className="form-control shadow-none"
                              rows="3"
                              value={remarks}
                              onChange={(e) => setRemarks(e.target.value)}
                              placeholder="Enter review remarks, questions, or clarification instructions..."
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
                {selectedPre && ['SUBMITTED', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION'].includes(selectedPre.status) ? (
                  <>
                    <button 
                      type="button" 
                      className="btn btn-outline-danger flex-grow-1 py-2.5 d-flex align-items-center justify-content-center gap-1.5"
                      onClick={() => handleSubmitAction('REJECTED')}
                      disabled={submittingAction}
                      style={{ borderRadius: '8px' }}
                    >
                      <X size={16} /> Reject Request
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
                      <Check size={16} /> Approve Request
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

export default ManagerPreApprovals;
