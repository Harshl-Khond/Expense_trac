import React, { useEffect, useState } from 'react';
import financeApi from '../../api/financeApi';
import expenseApi from '../../api/expenseApi';
import { 
  Check, X, HelpCircle, FileText, Clipboard, Landmark, 
  User, Calendar, ShieldAlert, CheckCircle2, AlertTriangle, RefreshCw,
  ChevronLeft, ChevronRight
} from 'lucide-react';

const FinanceVerification = () => {
  const [activeTab, setActiveTab] = useState('reimbursements');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [claimDetails, setClaimDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [checklist, setChecklist] = useState({
    billVerified: false,
    quotationVerified: false,
    bankVerified: false
  });

  const isVerifyDisabled = () => {
    if (!selectedItem) return false;
    if (activeTab === 'reimbursements') {
      const needBill = true;
      const needBank = !!selectedItem.bank_details;
      if (needBill && !checklist.billVerified) return true;
      if (needBank && !checklist.bankVerified) return true;
    }
    if (activeTab === 'advances') {
      const needQuotation = true;
      const needBank = !!selectedItem.bank_details;
      if (needQuotation && !checklist.quotationVerified) return true;
      if (needBank && !checklist.bankVerified) return true;
    }
    if (activeTab === 'settlements') {
      const needBill = true;
      const needQuotation = true;
      const needBank = !!selectedItem.bank_details;
      if (needBill && !checklist.billVerified) return true;
      if (needQuotation && !checklist.quotationVerified) return true;
      if (needBank && !checklist.bankVerified) return true;
    }
    return false;
  };

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await financeApi.getVerificationRequests(activeTab);
      setItems(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load verification requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchData();
  }, [activeTab]);

  const handleOpenVerify = async (item) => {
    setSelectedItem(item);
    setRemarks('');
    setChecklist({
      billVerified: false,
      quotationVerified: false,
      bankVerified: false
    });
    setShowModal(true);
    
    // If reimbursement or settlement, fetch claim items details
    if (activeTab === 'reimbursements') {
      setDetailsLoading(true);
      try {
        const details = await expenseApi.getClaimDetails(item.id);
        setClaimDetails(details);
      } catch (err) {
        console.error(err);
      } finally {
        setDetailsLoading(false);
      }
    } else if (activeTab === 'settlements') {
      setDetailsLoading(true);
      try {
        const details = await expenseApi.getClaimDetails(item.advance_id);
        setClaimDetails(details);
      } catch (err) {
        console.error(err);
      } finally {
        setDetailsLoading(false);
      }
    } else {
      setClaimDetails(null);
    }
  };

  const handleAction = async (actionType) => {
    if (!remarks.trim()) {
      setError('Remarks are mandatory for every finance action.');
      return;
    }

    setActionLoading(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        request_id: selectedItem.id,
        request_type: activeTab === 'reimbursements' ? 'EXPENSE' : activeTab === 'advances' ? 'ADVANCE' : 'SETTLEMENT',
        action: actionType,
        remarks: remarks
      };
      
      await financeApi.processVerificationAction(activeTab, selectedItem.id, payload);
      setSuccess(`Successfully processed request #${selectedItem.id} with action: ${actionType}`);
      setShowModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Action processing failed.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="container-fluid py-2">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Verification Center</h4>
          <p className="text-muted small mb-0">Verify receipts, invoice dates, vendor listings, and manager approval chains.</p>
        </div>
        <button 
          className="btn btn-outline-success btn-sm d-flex align-items-center gap-2"
          onClick={fetchData}
          style={{ borderColor: '#059669', color: '#059669', borderRadius: '8px' }}
        >
          <RefreshCw size={14} /> Refresh List
        </button>
      </div>

      {error && <div className="alert alert-danger shadow-sm border-0 py-2 px-3 mb-3">{error}</div>}
      {success && <div className="alert alert-success shadow-sm border-0 py-2 px-3 mb-3">{success}</div>}

      {/* Tabs */}
      <ul className="nav nav-tabs border-secondary mb-4">
        {['reimbursements', 'advances', 'settlements'].map((tab) => (
          <li className="nav-item" key={tab}>
            <button 
              className={`nav-link border-0 text-capitalize py-2 px-4 fw-semibold ${
                activeTab === tab 
                  ? 'bg-success text-white rounded shadow-sm' 
                  : 'text-muted bg-transparent'
              }`}
              onClick={() => setActiveTab(tab)}
              style={activeTab === tab ? { backgroundColor: '#059669' } : {}}
            >
              {tab}
            </button>
          </li>
        ))}
      </ul>

      {/* Verification Ledger Table */}
      <div className="card border-0 shadow-sm p-4 rounded-4 bg-white">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status" style={{ color: '#059669' }}></div>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <Landmark size={48} className="mb-3 d-block mx-auto text-muted" />
            No {activeTab} awaiting finance verification.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle table-hover mb-0">
              <thead>
                <tr className="text-muted small">
                  <th>ID</th>
                  <th>Employee</th>
                  <th>Date Requested</th>
                  <th className="text-end">Amount</th>
                  {activeTab === 'settlements' && <th className="text-end">Actual Spent</th>}
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const paginatedItems = items.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
                  return paginatedItems.map((item) => (
                    <tr key={item.id}>
                      <td className="fw-bold">#{item.id}</td>
                      <td>
                        <div className="fw-semibold text-dark">{item.employee_name}</div>
                        <div className="text-muted small" style={{ fontSize: '0.75rem' }}>{item.employee_email}</div>
                      </td>
                      <td>{new Date(item.created_at).toLocaleDateString()}</td>
                      <td className="text-end fw-bold text-dark">
                        ₹{parseFloat(item.total_amount || item.requested_amount || item.advance_amount).toLocaleString('en-IN')}
                      </td>
                      {activeTab === 'settlements' && (
                        <td className="text-end fw-bold text-success">
                          ₹{parseFloat(item.actual_spend).toLocaleString('en-IN')}
                        </td>
                      )}
                      <td>
                        <span className="badge bg-warning text-dark px-2.5 py-1">
                          {item.status}
                        </span>
                      </td>
                      <td className="text-end">
                        <button
                          className="btn btn-sm btn-success px-3 border-0 shadow-sm"
                          style={{ backgroundColor: '#059669' }}
                          onClick={() => handleOpenVerify(item)}
                        >
                          Verify Request
                        </button>
                      </td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        )}
        
        {/* Pagination Footer */}
        {!loading && items.length > itemsPerPage && (
          <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3">
            <span className="text-muted small">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, items.length)} of {items.length} entries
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
                disabled={currentPage === Math.ceil(items.length / itemsPerPage)}
                onClick={() => setCurrentPage(prev => prev + 1)}
                style={{ borderRadius: '8px' }}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Verification Audit Modal */}
      {showModal && selectedItem && (
        <div className="modal show d-block animate-fade-in" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2">
                  <ShieldAlert size={20} className="text-success" style={{ color: '#059669' }} />
                  Verifying {activeTab === 'reimbursements' ? `Reimbursement Claim #${selectedItem.id}` : activeTab === 'advances' ? `Advance Request #${selectedItem.id}` : `Settlement for Advance #${selectedItem.advance_id}`}
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>

              <div className="modal-body p-4">
                {/* Employee / Bank Details Summary */}
                <div className="mb-4">
                  <h6 className="fw-bold text-dark mb-2">Requester Info & Bank Details</h6>
                  <div className="row g-3 bg-light border rounded-3 p-3 m-0">
                    <div className="col-12 col-md-4">
                      <span className="text-muted small d-block">Employee Name</span>
                      <strong className="text-dark">{selectedItem.employee_name}</strong>
                    </div>
                    {selectedItem.bank_details ? (
                      <>
                        <div className="col-6 col-md-4">
                          <span className="text-muted small d-block">Bank Account / UPI</span>
                          <strong className="text-dark">
                            {selectedItem.bank_details.upi_id || `${selectedItem.bank_details.bank_name} (${selectedItem.bank_details.account_number})`}
                          </strong>
                        </div>
                        <div className="col-6 col-md-4">
                          <span className="text-muted small d-block">IFSC Code</span>
                          <strong className="text-dark">{selectedItem.bank_details.ifsc_code || 'UPI Direct'}</strong>
                        </div>
                      </>
                    ) : (
                      <div className="col-12 col-md-8">
                        <span className="text-danger small d-block">Warning</span>
                        <span className="text-danger fw-semibold">No bank account or UPI details linked to this profile.</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Claim details */}
                <div className="mb-4">
                  <h6 className="fw-bold text-dark mb-2">Claim Items & Document Verifications</h6>
                  {detailsLoading ? (
                    <div className="text-muted small">Loading attachments...</div>
                  ) : activeTab === 'advances' ? (
                    <div className="bg-light border rounded-3 p-3">
                      <div className="mb-2"><strong>Purpose:</strong> {selectedItem.purpose}</div>
                      {selectedItem.travel_details && <div className="mb-2"><strong>Travel Params:</strong> {selectedItem.travel_details}</div>}
                      {selectedItem.event_details && <div className="mb-2"><strong>Event Details:</strong> {selectedItem.event_details}</div>}
                      {selectedItem.quotation_url && (
                        <div className="mt-3">
                          <a 
                            href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${selectedItem.quotation_url}`}
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-outline-success"
                          >
                            <FileText size={14} className="me-1" /> View Attached Quotation Invoice
                          </a>
                        </div>
                      )}
                    </div>
                  ) : claimDetails ? (
                    <div>
                      <div className="list-group mb-3 border">
                        {claimDetails.items?.map((item) => (
                          <div key={item.id} className="list-group-item d-flex justify-content-between align-items-center">
                            <div>
                              <div className="fw-bold text-dark small">{item.vendor}</div>
                              <span className="text-muted small">{item.category} • {item.date}</span>
                            </div>
                            <span className="fw-bold text-dark">₹{parseFloat(item.amount).toLocaleString('en-IN')}</span>
                          </div>
                        ))}
                      </div>

                      {claimDetails.receipts?.length > 0 && (
                        <div className="d-flex flex-wrap gap-2">
                          {claimDetails.receipts.map((rec) => {
                            const fileUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${rec.file_url}`;
                            return (
                              <a
                                key={rec.id}
                                href={fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-outline-success d-flex align-items-center gap-1.5 py-1 px-3"
                              >
                                <FileText size={12} /> View Receipt Document
                              </a>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-muted small">No items or receipts available.</div>
                  )}
                </div>

                {/* Settlement specifics */}
                {activeTab === 'settlements' && (
                  <div className="mb-4 bg-light border rounded-3 p-3">
                    <h6 className="fw-bold text-dark mb-2">Reconciliation Summary</h6>
                    <div className="row g-3 mb-3">
                      <div className="col-4">
                        <span className="text-muted small d-block">Advance Released</span>
                        <strong className="text-dark">₹{selectedItem.advance_amount.toLocaleString('en-IN')}</strong>
                      </div>
                      <div className="col-4">
                        <span className="text-muted small d-block">Actual Spend</span>
                        <strong className="text-dark">₹{selectedItem.actual_spend.toLocaleString('en-IN')}</strong>
                      </div>
                      <div className="col-4">
                        <span className="text-muted small d-block">Reconciled Balance</span>
                        <strong className={selectedItem.remaining_amount >= 0 ? 'text-success' : 'text-danger'}>
                          {selectedItem.remaining_amount >= 0 ? `Return ₹${selectedItem.remaining_amount.toLocaleString('en-IN')}` : `Reimburse ₹${Math.abs(selectedItem.remaining_amount).toLocaleString('en-IN')}`}
                        </strong>
                      </div>
                    </div>
                    {selectedItem.receipt_url && (
                      <div className="border-top pt-2">
                        <span className="text-muted small d-block mb-1.5">Attached Settlement Bill Proof</span>
                        <a
                          href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${selectedItem.receipt_url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-1.5 py-1.5 px-3"
                          style={{ borderRadius: '6px' }}
                        >
                          <FileText size={14} /> View Settlement Bill Proof
                        </a>
                      </div>
                    )}
                  </div>
                )}

                 {/* Verification Checklist */}
                <div className="border-top pt-3 mb-3">
                  <h6 className="fw-bold text-dark mb-2">Finance Verification Checklist</h6>
                  <div className="bg-light border rounded-3 p-3">
                    <div className="d-flex flex-column gap-2.5">
                      {(activeTab === 'reimbursements' || activeTab === 'settlements') && (
                        <div className="form-check">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            id="bill-check"
                            checked={checklist.billVerified}
                            onChange={(e) => setChecklist({ ...checklist, billVerified: e.target.checked })}
                          />
                          <label className="form-check-label small text-dark fw-semibold" htmlFor="bill-check">
                            I have verified the attached Bill / Receipt proofs against the claim details.
                          </label>
                        </div>
                      )}
                      {(activeTab === 'advances' || activeTab === 'settlements') && (
                        <div className="form-check">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            id="quotation-check"
                            checked={checklist.quotationVerified}
                            onChange={(e) => setChecklist({ ...checklist, quotationVerified: e.target.checked })}
                          />
                          <label className="form-check-label small text-dark fw-semibold" htmlFor="quotation-check">
                            I have verified the Quotation details and estimated budget requirements.
                          </label>
                        </div>
                      )}
                      {selectedItem.bank_details && (
                        <div className="form-check">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            id="bank-check"
                            checked={checklist.bankVerified}
                            onChange={(e) => setChecklist({ ...checklist, bankVerified: e.target.checked })}
                          />
                          <label className="form-check-label small text-dark fw-semibold" htmlFor="bank-check">
                            I have verified the requester's Bank Account / UPI details for payout.
                          </label>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Audit Comments (Mandatory) */}
                <div className="border-top pt-3">
                  <h6 className="fw-bold text-dark mb-1">Auditor Remarks (Mandatory)</h6>
                  <p className="text-muted small mb-2">Please state the verification reason, invoice matching details, or clarification needs.</p>
                  
                  <textarea
                    className="form-control mb-3"
                    rows="3"
                    placeholder="Enter audit remarks here..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    required
                  ></textarea>
 
                  <div className="d-flex gap-3">
                    <button
                      type="button"
                      className="btn btn-success flex-grow-1 py-2 border-0 shadow-sm"
                      style={{ backgroundColor: '#059669' }}
                      onClick={() => handleAction('APPROVED')}
                      disabled={actionLoading || !remarks.trim() || isVerifyDisabled()}
                    >
                      <Check size={18} className="me-1" /> Verify & Send to Payments
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger flex-grow-1 py-2 border-0 shadow-sm"
                      onClick={() => handleAction('REJECTED')}
                      disabled={actionLoading || !remarks.trim()}
                    >
                      <X size={18} className="me-1" /> Reject Request
                    </button>
                    <button
                      type="button"
                      className="btn btn-warning flex-grow-1 py-2 border-0 shadow-sm text-dark"
                      onClick={() => handleAction('CLARIFICATION')}
                      disabled={actionLoading || !remarks.trim()}
                    >
                      <HelpCircle size={18} className="me-1" /> Request Clarification
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default FinanceVerification;
