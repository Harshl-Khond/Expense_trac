import React, { useState, useEffect } from 'react';
import managerApi from '../../api/managerApi';
import apiClient from '../../api/apiClient';
import { 
  ArrowLeftRight, Search, Filter, Calendar, FileText, User, 
  DollarSign, Wallet, ClipboardList, Info, MessageSquare, X, Check, Eye, ExternalLink, Paperclip,
  ChevronLeft, ChevronRight
} from 'lucide-react';

const ManagerAdvances = () => {
  const [advances, setAdvances] = useState([]);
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
  const [selectedAdvance, setSelectedAdvance] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState('');
  const [remarks, setRemarks] = useState('');
  const [approvedAmount, setApprovedAmount] = useState('');
  const [commentsList, setCommentsList] = useState([]);
  const [submittingAction, setSubmittingAction] = useState(false);

  useEffect(() => {
    setCurrentPage(1);
    fetchData();
  }, [filterEmployee, filterStatus]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch team members
      const teamRes = await managerApi.getTeamMembers();
      setTeamMembers(teamRes || []);

      // 2. Fetch advances with filters
      const params = {};
      if (filterEmployee) params.employee_id = parseInt(filterEmployee);
      if (filterStatus) params.status = filterStatus;

      const advancesRes = await managerApi.getTeamAdvances(params);
      setAdvances(advancesRes || []);
    } catch (err) {
      console.error("Failed to load advances data", err);
      setError('Failed to fetch cash advance requests.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetails = async (adv) => {
    setSelectedAdvance(adv);
    setRemarks('');
    setApprovedAmount(adv.requested_amount || '');
    setModalError('');
    setShowModal(true);
    setModalLoading(true);
    setCommentsList([]);

    try {
      // Fetch comments for this advance request
      const commentsRes = await apiClient.get(`/approvals/comments/ADVANCE/${adv.id}`);
      setCommentsList(commentsRes.data || []);
    } catch (err) {
      console.error("Failed to fetch comments for advance request", err);
    } finally {
      setModalLoading(false);
    }
  };

  const handleSubmitAction = async (status) => {
    if (!selectedAdvance) return;

    if (status === 'CLARIFICATION' && !remarks.trim()) {
      setModalError('Remarks are required to request clarification.');
      return;
    }

    setSubmittingAction(true);
    setModalError('');

    try {
      const actionData = {
        status,
        remarks: remarks || undefined,
        approved_amount: status === 'APPROVED' ? parseFloat(approvedAmount) : undefined
      };

      await managerApi.processApprovalAction('advance', selectedAdvance.id, actionData);
      
      setSuccessMsg(`Successfully set Request #${selectedAdvance.id} to ${status}`);
      setShowModal(false);
      setSelectedAdvance(null);
      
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

  // Filter advances locally by search term (ID, employee name, purpose)
  const filteredAdvances = advances.filter(adv => {
    const term = searchTerm.toLowerCase();
    return (
      adv.employee_name?.toLowerCase().includes(term) ||
      adv.purpose?.toLowerCase().includes(term) ||
      adv.id.toString().includes(term)
    );
  });

  // KPI calculations
  const totalRequested = filteredAdvances.reduce((sum, a) => sum + a.requested_amount, 0);
  const totalApproved = filteredAdvances.reduce((sum, a) => sum + (a.approved_amount || 0), 0);
  const pendingCount = filteredAdvances.filter(a => ['PENDING', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION'].includes(a.status)).length;

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'PENDING':
      case 'UNDER_REVIEW':
        return 'bg-warning text-dark border border-warning-subtle';
      case 'AWAITING_CLARIFICATION':
        return 'bg-info text-dark border border-info-subtle';
      case 'APPROVED_BY_MANAGER':
      case 'APPROVED':
        return 'bg-success text-white border border-success-subtle';
      case 'REJECTED_BY_MANAGER':
      case 'REJECTED':
        return 'bg-danger text-white border border-danger-subtle';
      case 'PAID':
        return 'bg-secondary text-white';
      default:
        return 'bg-secondary text-white';
    }
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      {/* Title Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Cash Advances Management</h4>
          <p className="text-muted small mb-0">Oversee, approve, reject, or request clarification on employee cash advance requests</p>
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
              <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider mb-1">Pending Actions</span>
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
              <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider mb-1">Total Requested Amount</span>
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
              <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider mb-1">Total Approved Amount</span>
              <h3 className="fw-bold text-success mb-0">₹{totalApproved.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</h3>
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
                placeholder="Search by Employee name, Purpose or Request ID..."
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
              <option value="Pending">Pending Manager</option>
              <option value="Awaiting_Clarification">Awaiting Clarification</option>
              <option value="Approved_by_Manager">Approved by Manager</option>
              <option value="Rejected_by_Manager">Rejected by Manager</option>
              <option value="Paid">Paid / Disbursed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="card border-0 shadow-sm rounded-3 bg-white" style={{ border: '1px solid var(--border-color)', overflow: 'hidden' }}>
        {loading ? (
          <div className="d-flex justify-content-center align-items-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading Cash Advances...</span>
            </div>
          </div>
        ) : filteredAdvances.length === 0 ? (
          <div className="text-center py-5">
            <Info size={40} className="text-muted mb-2" />
            <h5 className="fw-semibold text-muted mb-1">No Cash Advances Found</h5>
            <p className="text-muted small mb-0">No advance requests found matching the current filters.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="bg-light text-uppercase text-muted" style={{ fontSize: '0.75rem', letterSpacing: '0.5px' }}>
                  <tr>
                    <th className="py-3 px-4">Request ID</th>
                    <th className="py-3">Employee</th>
                    <th className="py-3">Purpose</th>
                    <th className="py-3">Requested Amount</th>
                    <th className="py-3">Approved Amount</th>
                    <th className="py-3">Request Date</th>
                    <th className="py-3">Status</th>
                    <th className="py-3 text-end px-4">Action</th>
                  </tr>
                </thead>
                <tbody style={{ fontSize: '0.9rem' }}>
                  {(() => {
                    const paginatedAdvances = filteredAdvances.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
                    return paginatedAdvances.map((adv) => (
                      <tr key={adv.id}>
                        <td className="py-3 px-4 fw-bold text-dark">#ADV-{adv.id}</td>
                        <td className="py-3">
                          <div className="fw-semibold text-dark">{adv.employee_name}</div>
                          <div className="text-muted extra-small" style={{ fontSize: '0.75rem' }}>ID #{adv.employee_id}</div>
                        </td>
                        <td className="py-3 text-muted text-truncate" style={{ maxWidth: '200px' }} title={adv.purpose}>
                          {adv.purpose}
                        </td>
                        <td className="py-3 fw-semibold text-dark">₹{adv.requested_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="py-3 fw-bold text-success">
                          {adv.approved_amount !== null ? `₹${adv.approved_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '—'}
                        </td>
                        <td className="py-3 text-muted small">
                          <span className="d-flex align-items-center gap-1">
                            <Calendar size={13} />
                            {adv.created_at?.split(' ')[0]}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className={`badge px-2.5 py-1.5 rounded-pill text-uppercase ${getStatusBadgeColor(adv.status)}`} style={{ fontSize: '0.75rem' }}>
                            {adv.status?.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 text-end px-4">
                          <button 
                            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1 py-1.5 px-3"
                            style={{ borderRadius: '8px' }}
                            onClick={() => handleOpenDetails(adv)}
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
            {filteredAdvances.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3 px-4 pb-3 bg-white">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredAdvances.length)} of {filteredAdvances.length} entries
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
                    disabled={currentPage === Math.ceil(filteredAdvances.length / itemsPerPage)}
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
      {showModal && selectedAdvance && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', overflowY: 'auto' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              
              {/* Modal Header */}
              <div className="modal-header border-bottom p-4">
                <div>
                  <h5 className="modal-title fw-bold text-dark mb-0">Advance Request Details</h5>
                  <span className="text-muted small">Submitted by {selectedAdvance.employee_name} • Request ID #ADV-{selectedAdvance.id}</span>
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
                    {/* Advance Workflow Stages Timeline */}
                    <div className="mb-4">
                      <h6 className="fw-bold text-muted small mb-3">Advance Workflow Stages</h6>
                      <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded border" style={{ borderColor: 'var(--border-color)' }}>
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
                    </div>

                    <div className="row g-4">
                      {/* Left Column: Details */}
                    <div className="col-12 col-md-6 border-end-md">
                      <div className="mb-4">
                        <span className="text-muted small d-block mb-1">Requested Cash</span>
                        <h3 className="fw-bold text-primary mb-0">₹{selectedAdvance.requested_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</h3>
                      </div>

                      <div className="row g-3 mb-3">
                        <div className="col-6">
                          <span className="text-muted small d-block">Submitted Date</span>
                          <span className="fw-semibold text-dark small d-flex align-items-center gap-1 mt-1">
                            <Calendar size={14} className="text-muted" />
                            {selectedAdvance.created_at}
                          </span>
                        </div>
                        <div className="col-6">
                          <span className="text-muted small d-block">Current Status</span>
                          <span className={`badge px-2.5 py-1.5 rounded-pill text-uppercase mt-1.5 d-inline-block ${getStatusBadgeColor(selectedAdvance.status)}`} style={{ fontSize: '0.7rem' }}>
                            {selectedAdvance.status?.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>

                      <div className="mb-3">
                        <span className="text-muted small d-block mb-1">Purpose of Advance</span>
                        <p className="text-dark p-3 rounded bg-light border small mb-0" style={{ whiteSpace: 'pre-line' }}>{selectedAdvance.purpose}</p>
                      </div>

                      {selectedAdvance.quotation_url && (
                        <div className="mb-3">
                          <span className="text-muted small d-block mb-1.5">Attached Quotation</span>
                          <a 
                            href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${selectedAdvance.quotation_url}`} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="btn btn-outline-secondary btn-sm py-2 px-3 d-inline-flex align-items-center gap-1.5"
                            style={{ borderRadius: '8px' }}
                          >
                            <ExternalLink size={14} /> View Quotation Document
                          </a>
                        </div>
                      )}

                      {/* If PENDING or CLARIFICATION, show approved amount adjustment */}
                      {['PENDING', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION'].includes(selectedAdvance.status) && (
                        <div className="mt-4 p-3 bg-light rounded-3 border" style={{ borderStyle: 'dashed' }}>
                          <label className="form-label small fw-bold text-dark mb-1">Approved Release Amount (₹)</label>
                          <input 
                            type="number" 
                            className="form-control fw-bold fs-5 shadow-none"
                            value={approvedAmount}
                            onChange={(e) => setApprovedAmount(e.target.value)}
                            placeholder="Enter approved amount"
                            style={{ color: 'var(--primary)' }}
                          />
                          <span className="form-text small text-muted d-block mt-1">Prefilled with the requested amount. Adjust if needed.</span>
                        </div>
                      )}

                      {selectedAdvance.approved_amount !== null && !['PENDING', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION'].includes(selectedAdvance.status) && (
                        <div className="mt-4 p-3 bg-success-soft rounded-3 border border-success-subtle">
                          <span className="text-muted small d-block">Approved Amount</span>
                          <h4 className="fw-bold text-success mb-0">₹{selectedAdvance.approved_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</h4>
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

                      {['PENDING', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION'].includes(selectedAdvance.status) && (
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
                {selectedAdvance && ['PENDING', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION'].includes(selectedAdvance.status) ? (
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

export default ManagerAdvances;
