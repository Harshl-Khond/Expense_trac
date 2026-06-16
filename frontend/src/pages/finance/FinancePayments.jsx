import React, { useEffect, useState } from 'react';
import financeApi from '../../api/financeApi';
import reportApi from '../../api/reportApi';
import apiClient from '../../api/apiClient';
import { 
  Landmark, Check, X, FileText, Clipboard, CreditCard, 
  ArrowLeftRight, RefreshCw, Layers, CheckCircle2, User, Coins, AlertTriangle,
  ChevronLeft, ChevronRight
} from 'lucide-react';

const FinancePayments = () => {
  // Tabs: REIMBURSEMENTS, ADVANCES, TRACKER
  const [activeTab, setActiveTab] = useState('REIMBURSEMENTS');

  // Lists
  const [claims, setClaims] = useState([]);
  const [advances, setAdvances] = useState([]);
  const [trackerPayments, setTrackerPayments] = useState([]);
  const [batches, setBatches] = useState([]);

  // Checkboxes for bulk processing
  const [selectedClaimIds, setSelectedClaimIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Bulk Payment Modal
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [batchName, setBatchName] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  // Individual Payment Modal
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedPayItem, setSelectedPayItem] = useState(null); // { type: 'EXPENSE'|'ADVANCE', item: obj }
  const [transactionId, setTransactionId] = useState('');
  const [paymentMode, setPaymentMode] = useState('MANUAL'); // 'MANUAL' or 'RAZORPAY'
  const [payLoading, setPayLoading] = useState(false);

  // Status Change State (for payment tracker)
  const [updatingPaymentId, setUpdatingPaymentId] = useState(null);
  const [newStatus, setNewStatus] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'REIMBURSEMENTS') {
        const res = await apiClient.get('/finance/payments/pending/reimbursements');
        setClaims(res.data || []);
      } else if (activeTab === 'ADVANCES') {
        const res = await apiClient.get('/finance/payments/pending/advances');
        setAdvances(res.data || []);
      } else if (activeTab === 'TRACKER') {
        const pays = await financeApi.getComplianceAudit(); // Fetch audit / history
        // Wait, let's fetch payments history directly using the list_payments_history API prefix "/payments"
        const paymentsList = await apiClient.get('/payments/');
        setTrackerPayments(paymentsList.data || []);
        
        const batchesList = await financeApi.getPaymentBatches();
        setBatches(batchesList || []);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch finance payout records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchData();
    setSelectedClaimIds([]);
  }, [activeTab]);

  // Bulk checkboxes
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedClaimIds(claims.map(c => c.id));
    } else {
      setSelectedClaimIds([]);
    }
  };

  const handleSelectOne = (id) => {
    if (selectedClaimIds.includes(id)) {
      setSelectedClaimIds(selectedClaimIds.filter(cid => cid !== id));
    } else {
      setSelectedClaimIds([...selectedClaimIds, id]);
    }
  };

  // Bulk Payment Handler
  const handleOpenBulk = () => {
    if (selectedClaimIds.length === 0) return;
    setBatchName(`Bulk Batch - ${new Date().toLocaleDateString()}`);
    setShowBulkModal(true);
  };

  const handleProcessBulk = async (e) => {
    e.preventDefault();
    if (!batchName.trim() || selectedClaimIds.length === 0) return;

    setBulkLoading(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        batch_name: batchName,
        expense_ids: selectedClaimIds
      };
      await financeApi.processBulkPayment(payload);
      setSuccess(`Successfully processed bulk payment batch containing ${selectedClaimIds.length} claims.`);
      setSelectedClaimIds([]);
      setShowBulkModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Bulk processing failed.');
    } finally {
      setBulkLoading(false);
    }
  };

  // Individual Payment Process
  const handleOpenPay = (type, item) => {
    setSelectedPayItem({ type, item });
    setTransactionId('');
    setPaymentMode('MANUAL');
    setShowPayModal(true);
  };

  const handleProcessPay = async (e) => {
    e.preventDefault();
    if (paymentMode === 'MANUAL' && !transactionId) return;

    setPayLoading(true);
    setError('');
    setSuccess('');
    try {
      const amount = selectedPayItem.type === 'EXPENSE' 
        ? selectedPayItem.item.total_amount 
        : (selectedPayItem.item.approved_amount || selectedPayItem.item.requested_amount);
        
      const payload = {
        amount,
        payment_mode: paymentMode,
        transaction_id: paymentMode === 'MANUAL' ? transactionId : undefined
      };

      if (selectedPayItem.type === 'EXPENSE') {
        payload.expense_id = selectedPayItem.item.id;
        await apiClient.post('/payments/expense', payload);
        setSuccess(`Reimbursement claim #${selectedPayItem.item.id} payout processed successfully.`);
      } else {
        payload.advance_id = selectedPayItem.item.id;
        await apiClient.post('/payments/advance', payload);
        setSuccess(`Cash advance release for request #${selectedPayItem.item.id} completed.`);
      }
      setShowPayModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Payout processing failed.');
    } finally {
      setPayLoading(false);
    }
  };

  const handleUpdatePaymentStatus = async (paymentId, status) => {
    setError('');
    setSuccess('');
    try {
      // Dynamic payment status adjustment endpoint
      await apiClient.post(`/payments/${paymentId}/status`, { status });
      setSuccess(`Payment #${paymentId} status updated to ${status}.`);
      setUpdatingPaymentId(null);
      fetchData();
    } catch (err) {
      console.error(err);
      setError('Failed to update payment status.');
    }
  };

  const selectedClaimsSum = claims
    .filter(c => selectedClaimIds.includes(c.id))
    .reduce((sum, c) => sum + parseFloat(c.total_amount), 0);

  return (
    <div className="container-fluid py-2">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Payments Center</h4>
          <p className="text-muted small mb-0">Disburse approved reimbursements, release advance funds, and audit UTR histories.</p>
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
        <li className="nav-item">
          <button 
            className={`nav-link border-0 py-2 px-4 fw-semibold ${activeTab === 'REIMBURSEMENTS' ? 'bg-success text-white rounded shadow-sm' : 'text-muted bg-transparent'}`}
            onClick={() => setActiveTab('REIMBURSEMENTS')}
            style={activeTab === 'REIMBURSEMENTS' ? { backgroundColor: '#059669' } : {}}
          >
            Reimbursement Payments
          </button>
        </li>
        <li className="nav-item">
          <button 
            className={`nav-link border-0 py-2 px-4 fw-semibold ${activeTab === 'ADVANCES' ? 'bg-success text-white rounded shadow-sm' : 'text-muted bg-transparent'}`}
            onClick={() => setActiveTab('ADVANCES')}
            style={activeTab === 'ADVANCES' ? { backgroundColor: '#059669' } : {}}
          >
            Advance Releases
          </button>
        </li>
        <li className="nav-item">
          <button 
            className={`nav-link border-0 py-2 px-4 fw-semibold ${activeTab === 'TRACKER' ? 'bg-success text-white rounded shadow-sm' : 'text-muted bg-transparent'}`}
            onClick={() => setActiveTab('TRACKER')}
            style={activeTab === 'TRACKER' ? { backgroundColor: '#059669' } : {}}
          >
            Payment Tracker & Batches
          </button>
        </li>
      </ul>

      {/* Main List */}
      <div className="card border-0 shadow-sm p-4 rounded-4 bg-white">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status" style={{ color: '#059669' }}></div>
          </div>
        ) : activeTab === 'REIMBURSEMENTS' ? (
          <div>
            {/* Bulk Actions Header */}
            {selectedClaimIds.length > 0 && (
              <div className="p-3 mb-3 bg-light border rounded-3 d-flex justify-content-between align-items-center">
                <div>
                  <strong>{selectedClaimIds.length}</strong> claims selected | Total Value: <strong>₹{selectedClaimsSum.toLocaleString('en-IN')}</strong>
                </div>
                <button 
                  className="btn btn-success d-flex align-items-center gap-1.5"
                  style={{ backgroundColor: '#059669', borderColor: '#059669' }}
                  onClick={handleOpenBulk}
                >
                  <Layers size={16} /> Process Bulk Payout
                </button>
              </div>
            )}

            {claims.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <Coins size={48} className="mb-3 d-block mx-auto text-muted" />
                No verified reimbursement claims pending payment.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle table-hover mb-0">
                  <thead>
                    <tr className="text-muted small">
                      <th width="40">
                        <input 
                          type="checkbox" 
                          className="form-check-input"
                          onChange={handleSelectAll}
                          checked={selectedClaimIds.length === claims.length}
                        />
                      </th>
                      <th>ID</th>
                      <th>Employee</th>
                      <th>Submitted Date</th>
                      <th className="text-end">Amount</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const paginatedClaims = claims.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
                      return paginatedClaims.map((claim) => (
                        <tr key={claim.id}>
                          <td>
                            <input 
                              type="checkbox" 
                              className="form-check-input"
                              checked={selectedClaimIds.includes(claim.id)}
                              onChange={() => handleSelectOne(claim.id)}
                            />
                          </td>
                          <td className="fw-bold">#{claim.id}</td>
                          <td>{claim.employee?.full_name || 'System'}</td>
                          <td>{new Date(claim.created_at).toLocaleDateString()}</td>
                          <td className="text-end fw-bold text-dark">₹{parseFloat(claim.total_amount).toLocaleString('en-IN')}</td>
                          <td className="text-end">
                            <button
                              className="btn btn-sm btn-success px-3"
                              style={{ backgroundColor: '#059669', borderColor: '#059669' }}
                              onClick={() => handleOpenPay('EXPENSE', { ...claim, employee_name: claim.employee?.full_name })}
                            >
                              Disburse
                            </button>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            )}
            
            {/* Reimbursements Pagination */}
            {!loading && claims.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, claims.length)} of {claims.length} entries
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
                    disabled={currentPage === Math.ceil(claims.length / itemsPerPage)}
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    style={{ borderRadius: '8px' }}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : activeTab === 'ADVANCES' ? (
          <div>
            {advances.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <Coins size={48} className="mb-3 d-block mx-auto text-muted" />
                No verified cash advance requests pending release.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle table-hover mb-0">
                  <thead>
                    <tr className="text-muted small">
                      <th>ID</th>
                      <th>Employee</th>
                      <th>Purpose</th>
                      <th className="text-end">Requested</th>
                      <th className="text-end">Approved Release</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const paginatedAdvances = advances.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
                      return paginatedAdvances.map((adv) => (
                        <tr key={adv.id}>
                          <td className="fw-bold">#{adv.id}</td>
                          <td>{adv.employee?.full_name || 'System'}</td>
                          <td>{adv.purpose}</td>
                          <td className="text-end text-muted small">₹{parseFloat(adv.requested_amount).toLocaleString('en-IN')}</td>
                          <td className="text-end fw-bold text-dark">₹{parseFloat(adv.approved_amount || adv.requested_amount).toLocaleString('en-IN')}</td>
                          <td className="text-end">
                            <button
                              className="btn btn-sm btn-success px-3"
                              style={{ backgroundColor: '#059669', borderColor: '#059669' }}
                              onClick={() => handleOpenPay('ADVANCE', { ...adv, employee_name: adv.employee?.full_name, total_amount: adv.approved_amount || adv.requested_amount })}
                            >
                              Release Funds
                            </button>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            )}
            
            {/* Advances Pagination */}
            {!loading && advances.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, advances.length)} of {advances.length} entries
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
                    disabled={currentPage === Math.ceil(advances.length / itemsPerPage)}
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
          /* Tracker Tab */
          <div>
            <h6 className="fw-bold text-dark mb-3">Bulk Payment Batches</h6>
            <div className="table-responsive mb-5">
              <table className="table align-middle table-sm">
                <thead>
                  <tr className="text-muted small">
                    <th>Batch Name</th>
                    <th>Count</th>
                    <th className="text-end">Total Amount</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {batches.map((b) => (
                    <tr key={b.id}>
                      <td className="fw-bold text-dark">{b.batch_name}</td>
                      <td>{b.payment_count} claims</td>
                      <td className="text-end fw-bold">₹{parseFloat(b.total_amount).toLocaleString('en-IN')}</td>
                      <td>{new Date(b.created_at).toLocaleDateString()}</td>
                      <td><span className="badge bg-success">{b.status}</span></td>
                    </tr>
                  ))}
                  {batches.length === 0 && (
                    <tr>
                      <td colSpan="5" className="text-center py-4 text-muted small">No payment batches processed yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <h6 className="fw-bold text-dark mb-3">Individual Payout Ledger</h6>
            <div className="table-responsive">
              <table className="table align-middle table-hover">
                <thead>
                  <tr className="text-muted small">
                    <th>ID</th>
                    <th>Reference</th>
                    <th className="text-end">Amount</th>
                    <th>UTR / Transaction ID</th>
                    <th>Processed Date</th>
                    <th>Status</th>
                    <th className="text-end">Adjust Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const paginatedTrackerPayments = trackerPayments.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
                    return paginatedTrackerPayments.map((p) => (
                      <tr key={p.id}>
                        <td>#{p.id}</td>
                        <td>{p.expense_id ? `Claim #${p.expense_id}` : `Advance #${p.advance_id}`}</td>
                        <td className="text-end fw-bold text-dark">₹{parseFloat(p.amount).toLocaleString('en-IN')}</td>
                        <td className="small">{p.utr_number || p.transaction_id}</td>
                        <td>{new Date(p.processed_at).toLocaleDateString()}</td>
                        <td>
                          <span className={`badge ${
                            p.payment_status === 'PAID' ? 'bg-success' : 
                            p.payment_status === 'PROCESSING' ? 'bg-warning text-dark' : 
                            p.payment_status === 'FAILED' ? 'bg-danger' : 'bg-secondary'
                          }`}>
                            {p.payment_status}
                          </span>
                        </td>
                        <td className="text-end">
                          {updatingPaymentId === p.id ? (
                            <div className="d-flex justify-content-end gap-1.5">
                              <select 
                                className="form-select form-select-sm"
                                value={newStatus}
                                onChange={(e) => setNewStatus(e.target.value)}
                                style={{ maxWidth: '120px' }}
                              >
                                <option value="">Select Status</option>
                                <option value="PAID">PAID</option>
                                <option value="FAILED">FAILED</option>
                                <option value="PROCESSING">PROCESSING</option>
                                <option value="CANCELLED">CANCELLED</option>
                              </select>
                              <button 
                                className="btn btn-sm btn-success"
                                onClick={() => handleUpdatePaymentStatus(p.id, newStatus)}
                              >
                                Save
                              </button>
                              <button 
                                className="btn btn-sm btn-outline-secondary"
                                onClick={() => setUpdatingPaymentId(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button 
                              className="btn btn-xs btn-outline-secondary py-1 px-2"
                              onClick={() => { setUpdatingPaymentId(p.id); setNewStatus(p.payment_status); }}
                            >
                              Update
                            </button>
                          )}
                        </td>
                      </tr>
                    ));
                  })()}
                  {trackerPayments.length === 0 && (
                    <tr>
                      <td colSpan="7" className="text-center py-4 text-muted small">No payouts logged in ledger.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            {/* Tracker Payments Pagination */}
            {!loading && trackerPayments.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, trackerPayments.length)} of {trackerPayments.length} entries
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
                    disabled={currentPage === Math.ceil(trackerPayments.length / itemsPerPage)}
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

      {/* Bulk Payout Modal */}
      {showBulkModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2">
                  <Layers size={20} className="text-success" style={{ color: '#059669' }} />
                  Process Bulk Payout Batch
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowBulkModal(false)}></button>
              </div>
              <form onSubmit={handleProcessBulk}>
                <div className="modal-body p-4">
                  <div className="mb-3 p-3 bg-light border rounded-3">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted small">Claims Selected:</span>
                      <strong className="text-dark">{selectedClaimIds.length}</strong>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted small">Total Outflow Value:</span>
                      <strong className="text-success fs-5">₹{selectedClaimsSum.toLocaleString('en-IN')}</strong>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small text-muted">Batch Name / Reference Description</label>
                    <input 
                      type="text"
                      className="form-control"
                      value={batchName}
                      onChange={(e) => setBatchName(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer border-0 bg-light">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-success border-0 shadow-sm" style={{ backgroundColor: '#059669' }} disabled={bulkLoading}>
                    Confirm & Release Payout Batch
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Individual Disbursement Payout Modal */}
      {showPayModal && selectedPayItem && (
        <div className="modal show d-block animate-fade-in" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2">
                  <Coins size={20} className="text-success" style={{ color: '#059669' }} />
                  Disburse Payment Funds
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowPayModal(false)}></button>
              </div>
              <form onSubmit={handleProcessPay}>
                <div className="modal-body p-4">
                  {/* Recipient details */}
                  <div className="mb-3 p-3 bg-light border rounded-3">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted small">Reference:</span>
                      <strong className="text-dark">
                        {selectedPayItem.type === 'EXPENSE' ? `Expense Claim #${selectedPayItem.item.id}` : `Advance Request #${selectedPayItem.item.id}`}
                      </strong>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted small">Recipient:</span>
                      <strong className="text-dark">{selectedPayItem.item.employee_name}</strong>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted small">Payout Value:</span>
                      <strong className="text-success fs-5">₹{parseFloat(selectedPayItem.item.total_amount).toLocaleString('en-IN')}</strong>
                    </div>
                  </div>

                  {/* Recipient Bank Details */}
                  {selectedPayItem.item.bank_details ? (
                    <div className="mb-3 p-3 bg-light border border-success-subtle rounded-3">
                      <span className="fw-semibold text-success small mb-2 d-block">Verified Payout Target:</span>
                      <div className="d-flex justify-content-between mb-1">
                        <span className="text-muted extra-small">Bank Name:</span>
                        <span className="small text-dark fw-bold">{selectedPayItem.item.bank_details.bank_name || 'N/A'}</span>
                      </div>
                      <div className="d-flex justify-content-between mb-1">
                        <span className="text-muted extra-small">Account Number:</span>
                        <span className="small text-dark fw-bold font-monospace">{selectedPayItem.item.bank_details.account_number || 'N/A'}</span>
                      </div>
                      <div className="d-flex justify-content-between mb-1">
                        <span className="text-muted extra-small">IFSC Code:</span>
                        <span className="small text-dark fw-bold font-monospace">{selectedPayItem.item.bank_details.ifsc_code || 'N/A'}</span>
                      </div>
                      <div className="d-flex justify-content-between">
                        <span className="text-muted extra-small">UPI ID:</span>
                        <span className="small text-dark fw-bold font-monospace">{selectedPayItem.item.bank_details.upi_id || 'N/A'}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mb-3 p-3 bg-light border border-danger-subtle rounded-3">
                      <span className="text-danger fw-bold small">Warning: No verified bank details found for this employee.</span>
                    </div>
                  )}

                  {/* Payment Method Toggle */}
                  <div className="mb-4">
                    <label className="form-label small text-muted d-block mb-2">Disbursement Method</label>
                    <div className="btn-group w-100" role="group">
                      <button
                        type="button"
                        className={`btn btn-sm py-2 d-flex align-items-center justify-content-center gap-2 ${paymentMode === 'MANUAL' ? 'btn-success text-white' : 'btn-outline-secondary'}`}
                        style={paymentMode === 'MANUAL' ? { backgroundColor: '#059669', borderColor: '#059669' } : {}}
                        onClick={() => setPaymentMode('MANUAL')}
                      >
                        <CreditCard size={15} /> Manual Transfer
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm py-2 d-flex align-items-center justify-content-center gap-2 ${paymentMode === 'RAZORPAY' ? 'btn-success text-white' : 'btn-outline-secondary'}`}
                        style={paymentMode === 'RAZORPAY' ? { backgroundColor: '#059669', borderColor: '#059669' } : {}}
                        onClick={() => setPaymentMode('RAZORPAY')}
                      >
                        <ArrowLeftRight size={15} /> RazorpayX Instant
                      </button>
                    </div>
                  </div>

                  {/* Payout Input Section */}
                  {paymentMode === 'MANUAL' ? (
                    <div className="mb-3 animate-fade-in">
                      <label className="form-label small text-muted">Bank Reference / UTR Number / Transaction ID</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. UTR1029384721"
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value)}
                        required
                        style={{ borderRadius: '8px' }}
                      />
                      <span className="text-muted small d-block mt-1">Enter the bank reference transaction identifier.</span>
                    </div>
                  ) : (
                    <div className="mb-3 p-3 border border-success-subtle rounded-3 animate-fade-in text-start" style={{ backgroundColor: 'rgba(5,150,105,0.03)' }}>
                      <div className="d-flex align-items-start gap-2.5">
                        <CheckCircle2 size={16} className="text-success mt-0.5" style={{ color: '#059669' }} />
                        <div>
                          <span className="fw-semibold text-dark small d-block">Instant Disbursement via RazorpayX</span>
                          <span className="text-muted extra-small d-block mt-1">
                            Funds will be instantly transferred to the employee's verified target details. Razorpay will automatically resolve the payout contact, release the funds, and capture the payment reference.
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentMode === 'RAZORPAY' && !selectedPayItem.item.bank_details && (
                    <div className="alert alert-danger py-2 px-3 mb-3 border-0 rounded-3 small animate-fade-in text-start">
                      Cannot disburse via Razorpay: Employee has no bank details or UPI ID linked. Please use Manual Transfer.
                    </div>
                  )}
                </div>
                <div className="modal-footer border-0 bg-light">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowPayModal(false)}>Close</button>
                  <button 
                    type="submit" 
                    className="btn btn-success border-0 shadow-sm" 
                    style={{ backgroundColor: '#059669' }} 
                    disabled={payLoading || (paymentMode === 'RAZORPAY' && !selectedPayItem.item.bank_details)}
                  >
                    {payLoading ? (
                      <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                    ) : null}
                    {paymentMode === 'MANUAL' ? 'Confirm Disbursed' : 'Disburse via RazorpayX'}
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

export default FinancePayments;
