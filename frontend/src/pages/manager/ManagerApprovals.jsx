import React, { useEffect, useState } from 'react';
import managerApi from '../../api/managerApi';
import { 
  Check, 
  X, 
  FileText, 
  AlertCircle, 
  Calendar, 
  DollarSign, 
  MessageSquare, 
  Info, 
  ExternalLink, 
  Clock, 
  User, 
  Paperclip,
  Search,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

const ManagerApprovals = () => {
  const [activeTab, setActiveTab] = useState('PRE_APPROVAL'); // PRE_APPROVAL, EXPENSE, ADVANCE
  const [preApprovals, setPreApprovals] = useState([]);
  const [expenseClaims, setExpenseClaims] = useState([]);
  const [advanceRequests, setAdvanceRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Approval action form state
  const [selectedItem, setSelectedItem] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [approvedAmount, setApprovedAmount] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    setCurrentPage(1);
    fetchPending();
  }, []);

  const fetchPending = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await managerApi.getPendingApprovals();
      setPreApprovals(data.pre_approvals || []);
      setExpenseClaims(data.expense_claims || []);
      setAdvanceRequests(data.advance_requests || []);
    } catch (err) {
      setError('Failed to fetch pending approval requests.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAction = (item, type) => {
    setSelectedItem({ ...item, type });
    setRemarks('');
    setApprovedAmount(type === 'ADVANCE' ? (item.requested_amount || '') : '');
    setShowModal(true);
    setModalError('');
  };

  const handleSubmitAction = async (status) => {
    if (!selectedItem) return;

    if (status === 'CLARIFICATION' && !remarks.trim()) {
      setModalError('Remarks/questions are required to request clarification.');
      return;
    }

    setSubmitting(true);
    setModalError('');

    try {
      const actionData = {
        status,
        remarks: remarks || undefined,
        approved_amount: approvedAmount ? parseFloat(approvedAmount) : undefined
      };

      // Map matching API type
      const requestType = selectedItem.type.toLowerCase();
      await managerApi.processApprovalAction(requestType, selectedItem.id, actionData);
      
      setSuccessMsg(`Successfully processed Request #${selectedItem.id} as ${status}`);
      setShowModal(false);
      setSelectedItem(null);
      
      // Auto dismiss success message
      setTimeout(() => setSuccessMsg(''), 5000);
      
      // Reload pending lists
      fetchPending();
    } catch (err) {
      setModalError(err.response?.data?.detail || 'Failed to submit approval action.');
    } finally {
      setSubmitting(false);
    }
  };

  const getActiveList = () => {
    switch (activeTab) {
      case 'PRE_APPROVAL': return preApprovals;
      case 'EXPENSE': return expenseClaims;
      case 'ADVANCE': return advanceRequests;
      default: return [];
    }
  };

  const filteredItems = getActiveList().filter(item => 
    item.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.title && item.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (item.purpose && item.purpose.toLowerCase().includes(searchTerm.toLowerCase())) ||
    item.id.toString().includes(searchTerm)
  );

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'SUBMITTED':
      case 'PENDING':
        return 'bg-warning text-warning-dark';
      case 'UNDER_REVIEW':
        return 'bg-primary text-primary-dark';
      case 'AWAITING_CLARIFICATION':
        return 'bg-info text-info-dark';
      default:
        return 'bg-secondary text-white';
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="spinner-border text-primary" role="status" style={{ color: 'var(--primary)' }}>
          <span className="visually-hidden">Loading Pending Approvals...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid py-2 animate-fade-in">
      {/* Title Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Approvals Center</h4>
          <p className="text-muted small mb-0">Review, approve, reject, or request clarification on employee requests</p>
        </div>
      </div>

      {/* Alert Messages */}
      {error && <div className="alert alert-danger shadow-sm">{error}</div>}
      {successMsg && <div className="alert alert-success shadow-sm d-flex align-items-center gap-2"><Check size={18} /> {successMsg}</div>}

      {/* Tabs Menu */}
      <div className="card border-0 shadow-sm mb-4 rounded-3 bg-white" style={{ border: '1px solid var(--border-color)' }}>
        <div className="card-body p-2 d-flex flex-wrap gap-2">
          <button 
            className={`btn px-4 py-2.5 flex-grow-1 flex-md-grow-0 d-flex align-items-center justify-content-center gap-2 border-0 fw-semibold`}
            onClick={() => { setActiveTab('PRE_APPROVAL'); setSearchTerm(''); setCurrentPage(1); }}
            style={{
              borderRadius: '8px',
              backgroundColor: activeTab === 'PRE_APPROVAL' ? 'var(--primary)' : 'transparent',
              color: activeTab === 'PRE_APPROVAL' ? '#ffffff' : 'var(--text-main)',
              transition: 'var(--transition)'
            }}
          >
            <Clock size={16} /> Pre-Approvals
            <span className="badge rounded-pill bg-light text-dark ms-1" style={{ fontSize: '0.75rem' }}>{preApprovals.length}</span>
          </button>
          <button 
            className={`btn px-4 py-2.5 flex-grow-1 flex-md-grow-0 d-flex align-items-center justify-content-center gap-2 border-0 fw-semibold`}
            onClick={() => { setActiveTab('EXPENSE'); setSearchTerm(''); setCurrentPage(1); }}
            style={{
              borderRadius: '8px',
              backgroundColor: activeTab === 'EXPENSE' ? 'var(--primary)' : 'transparent',
              color: activeTab === 'EXPENSE' ? '#ffffff' : 'var(--text-main)',
              transition: 'var(--transition)'
            }}
          >
            <FileText size={16} /> Expense Claims
            <span className="badge rounded-pill bg-light text-dark ms-1" style={{ fontSize: '0.75rem' }}>{expenseClaims.length}</span>
          </button>
          <button 
            className={`btn px-4 py-2.5 flex-grow-1 flex-md-grow-0 d-flex align-items-center justify-content-center gap-2 border-0 fw-semibold`}
            onClick={() => { setActiveTab('ADVANCE'); setSearchTerm(''); setCurrentPage(1); }}
            style={{
              borderRadius: '8px',
              backgroundColor: activeTab === 'ADVANCE' ? 'var(--primary)' : 'transparent',
              color: activeTab === 'ADVANCE' ? '#ffffff' : 'var(--text-main)',
              transition: 'var(--transition)'
            }}
          >
            <DollarSign size={16} /> Cash Advances
            <span className="badge rounded-pill bg-light text-dark ms-1" style={{ fontSize: '0.75rem' }}>{advanceRequests.length}</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="card border-0 shadow-sm p-3 bg-white mb-4 rounded-3" style={{ border: '1px solid var(--border-color)' }}>
        <div className="input-group">
          <span className="input-group-text bg-transparent border-0 pe-0">
            <Search size={18} className="text-muted" />
          </span>
          <input 
            type="text" 
            className="form-control border-0 bg-transparent ps-2 shadow-none" 
            placeholder={`Search by employee name, details, or ID...`} 
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
          />
        </div>
      </div>

      {/* Grid of Pending items */}
      <div className="row g-4">
        {filteredItems.length > 0 ? (
          (() => {
            const paginatedItems = filteredItems.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
            return paginatedItems.map(item => (
              <div key={item.id} className="col-12 col-md-6 col-xxl-4">
                <div className="card border-0 shadow-sm bg-white hover-shadow transition-all d-flex flex-column h-100" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
                  
                  {/* Card Header */}
                  <div className="card-header border-bottom-0 bg-transparent p-4 pb-0 d-flex justify-content-between align-items-start gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <div className="p-2 rounded-3 text-primary" style={{ backgroundColor: 'rgba(132, 94, 194, 0.1)', color: '#845EC2' }}>
                        <User size={18} />
                      </div>
                      <div>
                        <h6 className="fw-bold text-dark mb-0 text-truncate" style={{ maxWidth: '160px' }}>{item.employee_name}</h6>
                        <span className="text-muted" style={{ fontSize: '0.75rem' }}>ID #{item.id}</span>
                      </div>
                    </div>
                    <span className={`badge px-2.5 py-1.5 rounded-pill text-uppercase`} style={{ fontSize: '0.7rem', fontWeight: '600' }} className={`badge ${getStatusBadgeClass(item.status)}`}>
                      {item.status?.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="card-body p-4 flex-grow-1">
                    <div className="mb-3">
                      <span className="text-muted small d-block">Request Date</span>
                      <span className="fw-semibold text-dark d-flex align-items-center gap-1.5 mt-1 small">
                        <Calendar size={14} className="text-muted" />
                        {item.created_at}
                      </span>
                    </div>

                    {activeTab === 'PRE_APPROVAL' && (
                      <>
                        <div className="mb-3">
                          <span className="text-muted small d-block">Estimated Budget</span>
                          <h4 className="fw-bold mb-0 mt-1" style={{ color: 'var(--primary)' }}>₹{item.estimated_amount?.toLocaleString('en-IN')}</h4>
                        </div>
                        <div className="mb-0">
                          <span className="text-muted small d-block">Title & Purpose</span>
                          <p className="text-dark fw-medium mb-0 text-truncate mt-1" style={{ fontSize: '0.9rem' }}>{item.title}</p>
                          <p className="text-muted small mb-0 text-truncate mt-0.5" style={{ fontSize: '0.8rem' }}>{item.purpose}</p>
                        </div>
                      </>
                    )}

                    {activeTab === 'EXPENSE' && (
                      <>
                        <div className="mb-3">
                          <span className="text-muted small d-block">Total Claim Amount</span>
                          <h4 className="fw-bold mb-0 mt-1" style={{ color: 'var(--primary)' }}>₹{item.total_amount?.toLocaleString('en-IN')}</h4>
                        </div>
                        <div className="d-flex justify-content-between align-items-center bg-light p-2 rounded-3 mb-0" style={{ backgroundColor: '#F8FAFC' }}>
                          <span className="small text-muted d-flex align-items-center gap-1"><FileText size={14} /> {item.items?.length || 0} Claim Items</span>
                          <span className="small text-muted d-flex align-items-center gap-1"><Paperclip size={14} /> {item.receipts?.length || 0} Attachments</span>
                        </div>
                      </>
                    )}

                    {activeTab === 'ADVANCE' && (
                      <>
                        <div className="mb-3">
                          <span className="text-muted small d-block">Requested Cash</span>
                          <h4 className="fw-bold mb-0 mt-1" style={{ color: 'var(--primary)' }}>₹{item.requested_amount?.toLocaleString('en-IN')}</h4>
                        </div>
                        <div className="mb-0">
                          <span className="text-muted small d-block">Advance Purpose</span>
                          <p className="text-dark fw-medium mb-0 text-truncate mt-1" style={{ fontSize: '0.9rem' }}>{item.purpose}</p>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div className="card-footer border-top-0 bg-transparent p-4 pt-0">
                    <button 
                      className="btn w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-1.5"
                      onClick={() => handleOpenAction(item, activeTab)}
                      style={{
                        borderRadius: '10px',
                        backgroundColor: 'rgba(132, 94, 194, 0.1)',
                        color: 'var(--primary)',
                        border: 'none'
                      }}
                    >
                      Review Request
                    </button>
                  </div>
                </div>
              </div>
            ));
          })()
        ) : (
          <div className="col-12 text-center py-5 bg-white rounded-3 shadow-sm border" style={{ borderColor: 'var(--border-color)' }}>
            <AlertCircle size={40} className="text-muted mb-2" />
            <h5 className="fw-semibold text-muted mb-1">No Pending Approvals</h5>
            <p className="text-muted small mb-0">No records found matching your filters.</p>
          </div>
        )}
      </div>

      {/* Pagination Toolbar */}
      {filteredItems.length > itemsPerPage && (
        <div className="d-flex justify-content-between align-items-center mt-4 border-top pt-3 bg-white p-3 rounded shadow-sm">
          <span className="text-muted small">
            Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredItems.length)} of {filteredItems.length} entries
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
              disabled={currentPage === Math.ceil(filteredItems.length / itemsPerPage)}
              onClick={() => setCurrentPage(prev => prev + 1)}
              style={{ borderRadius: '8px' }}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {showModal && selectedItem && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', overflowY: 'auto' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              
              {/* Modal Header */}
              <div className="modal-header border-bottom p-4">
                <div>
                  <h5 className="modal-title fw-bold text-dark mb-0">Review Request Details</h5>
                  <span className="text-muted small">Submitted by {selectedItem.employee_name} • Request ID #{selectedItem.id}</span>
                </div>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>

              {/* Modal Body */}
              <div className="modal-body p-4" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                
                {modalError && <div className="alert alert-danger py-2.5 small mb-3">{modalError}</div>}

                {/* Pre-Approval Details */}
                {selectedItem.type === 'PRE_APPROVAL' && (
                  <div className="mb-4">
                    <div className="row g-3">
                      <div className="col-12 col-sm-6">
                        <span className="text-muted small d-block">Estimated Budget</span>
                        <h4 className="fw-bold text-dark mb-0 mt-1">₹{selectedItem.estimated_amount?.toLocaleString('en-IN')}</h4>
                      </div>
                      <div className="col-12 col-sm-6">
                        <span className="text-muted small d-block">Request Status</span>
                        <span className={`badge px-2.5 py-1.5 rounded-pill text-uppercase mt-1.5 ${getStatusBadgeClass(selectedItem.status)}`}>
                          {selectedItem.status?.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="col-12 border-top pt-3">
                        <span className="text-muted small d-block">Request Title</span>
                        <p className="fw-semibold text-dark mt-1 mb-2">{selectedItem.title}</p>
                        
                        <span className="text-muted small d-block mt-2">Detailed Purpose</span>
                        <p className="text-muted small mt-1 mb-2" style={{ whiteSpace: 'pre-line' }}>{selectedItem.purpose}</p>

                        {selectedItem.quotation_url && (
                          <div className="mt-3">
                            <a 
                              href={selectedItem.quotation_url} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="btn btn-outline-secondary btn-sm py-2 px-3 d-inline-flex align-items-center gap-1.5"
                              style={{ borderRadius: '8px' }}
                            >
                              <ExternalLink size={14} /> View Quotation Document
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Expense Claim Details */}
                {selectedItem.type === 'EXPENSE' && (
                  <div className="mb-4">
                    <div className="row g-3 mb-3">
                      <div className="col-12 col-sm-6">
                        <span className="text-muted small d-block">Total Claim Amount</span>
                        <h4 className="fw-bold text-dark mb-0 mt-1">₹{selectedItem.total_amount?.toLocaleString('en-IN')}</h4>
                      </div>
                      <div className="col-12 col-sm-6">
                        <span className="text-muted small d-block">Claim Status</span>
                        <span className={`badge px-2.5 py-1.5 rounded-pill text-uppercase mt-1.5 ${getStatusBadgeClass(selectedItem.status)}`}>
                          {selectedItem.status?.replace('_', ' ')}
                        </span>
                      </div>
                    </div>

                    <span className="text-muted small d-block mb-2">Claim Items Summary</span>
                    <div className="table-responsive border rounded-3 mb-3" style={{ borderColor: 'var(--border-color)' }}>
                      <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.85rem' }}>
                        <thead className="bg-light">
                          <tr>
                            <th className="py-2.5 px-3">Date</th>
                            <th className="py-2.5">Category</th>
                            <th className="py-2.5">Vendor</th>
                            <th className="py-2.5">Description</th>
                            <th className="py-2.5 text-end px-3">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedItem.items && selectedItem.items.length > 0 ? (
                            selectedItem.items.map(item => (
                              <tr key={item.id}>
                                <td className="py-2.5 px-3 text-muted">{item.date}</td>
                                <td className="py-2.5"><span className="badge bg-primary rounded-pill text-capitalize">{item.category?.toLowerCase()}</span></td>
                                <td className="py-2.5 text-dark fw-medium">{item.vendor || 'N/A'}</td>
                                <td className="py-2.5 text-muted text-truncate" style={{ maxWidth: '150px' }}>{item.description || 'N/A'}</td>
                                <td className="py-2.5 text-end fw-bold px-3">₹{item.amount?.toLocaleString('en-IN')}</td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan="5" className="text-center py-3 text-muted">No items in this claim</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {selectedItem.receipts && selectedItem.receipts.length > 0 && (
                      <div className="mt-3">
                        <span className="text-muted small d-block mb-2">Receipt Attachments</span>
                        <div className="d-flex flex-wrap gap-2">
                          {selectedItem.receipts.map((rec, i) => (
                            <a 
                              key={rec.id}
                              href={rec.file_url} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="btn btn-outline-secondary btn-sm py-2 px-3 d-inline-flex align-items-center gap-1.5"
                              style={{ borderRadius: '8px' }}
                            >
                              <Paperclip size={14} /> Receipt #{i+1}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Cash Advance Details */}
                {selectedItem.type === 'ADVANCE' && (
                  <div className="mb-4">
                    <div className="row g-3 mb-3">
                      <div className="col-12 col-sm-6">
                        <span className="text-muted small d-block">Requested Cash Advance</span>
                        <h4 className="fw-bold text-dark mb-0 mt-1">₹{selectedItem.requested_amount?.toLocaleString('en-IN')}</h4>
                      </div>
                      <div className="col-12 col-sm-6">
                        <span className="text-muted small d-block">Request Status</span>
                        <span className={`badge px-2.5 py-1.5 rounded-pill text-uppercase mt-1.5 ${getStatusBadgeClass(selectedItem.status)}`}>
                          {selectedItem.status?.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="col-12 border-top pt-3">
                        <span className="text-muted small d-block">Advance Purpose</span>
                        <p className="text-muted small mt-1 mb-3">{selectedItem.purpose}</p>
                      </div>
                    </div>

                    <div className="mb-2 p-3 bg-light rounded-3" style={{ border: '1px dashed var(--border-color)', backgroundColor: '#F8FAFC' }}>
                      <label className="form-label small fw-bold text-dark mb-1">Approved Release Amount (₹)</label>
                      <input 
                        type="number" 
                        className="form-control fw-bold fs-5"
                        value={approvedAmount}
                        onChange={(e) => setApprovedAmount(e.target.value)}
                        placeholder="Enter approved amount"
                        style={{ color: 'var(--primary)' }}
                      />
                      <span className="form-text small text-muted d-block mt-1">Adjust the release cash if necessary before approving.</span>
                    </div>
                  </div>
                )}

                {/* Common Review Section */}
                <div className="border-top pt-3">
                  <div className="mb-2">
                    <label className="form-label small fw-bold text-dark">Audit Remarks / Feedback</label>
                    <textarea 
                      className="form-control"
                      rows="3"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Enter review remarks, justification, or clarification queries..."
                    ></textarea>
                    <span className="form-text small text-muted">
                      Remarks are required if you request clarification from the employee.
                    </span>
                  </div>
                </div>

              </div>

              {/* Modal Footer */}
              <div className="modal-footer border-top p-4 d-flex gap-2">
                <button 
                  type="button" 
                  className="btn btn-outline-danger flex-grow-1 py-2.5 d-flex align-items-center justify-content-center gap-1.5"
                  onClick={() => handleSubmitAction('REJECTED')}
                  disabled={submitting}
                  style={{ borderRadius: '8px' }}
                >
                  <X size={16} /> Reject Request
                </button>
                <button 
                  type="button" 
                  className="btn btn-outline-primary flex-grow-1 py-2.5 d-flex align-items-center justify-content-center gap-1.5"
                  onClick={() => handleSubmitAction('CLARIFICATION')}
                  disabled={submitting}
                  style={{ borderRadius: '8px', borderColor: 'var(--primary)', color: 'var(--primary)' }}
                >
                  <MessageSquare size={16} /> Request Clarification
                </button>
                <button 
                  type="button" 
                  className="btn btn-success flex-grow-1 py-2.5 d-flex align-items-center justify-content-center gap-1.5"
                  onClick={() => handleSubmitAction('APPROVED')}
                  disabled={submitting}
                  style={{ borderRadius: '8px' }}
                >
                  <Check size={16} /> Approve Request
                </button>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerApprovals;
