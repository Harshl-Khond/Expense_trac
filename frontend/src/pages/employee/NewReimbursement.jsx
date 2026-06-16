import React, { useState, useEffect } from 'react';
import expenseApi from '../../api/expenseApi';
import apiClient from '../../api/apiClient';
import { Receipt, Plus, Trash, CheckCircle, AlertTriangle, FileText, Search, CreditCard, Upload, Paperclip, MessageSquare, ChevronRight } from 'lucide-react';

const NewReimbursement = () => {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  // File Upload State
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  // Line items state
  const [items, setItems] = useState([]);
  const [vendor, setVendor] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');
  const [category, setCategory] = useState('TRAVEL');
  const [description, setDescription] = useState('');

  // Policy warning message (₹1000 meal policy check)
  const [policyWarning, setPolicyWarning] = useState('');

  // Receipt list
  const [receiptUrls, setReceiptUrls] = useState([]);

  // Detail Modal State
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Clarification Form State
  const [clarifyingClaim, setClarifyingClaim] = useState(null);
  const [clarificationText, setClarificationText] = useState('');
  const [showClarifyModal, setShowClarifyModal] = useState(false);
  const [clarificationComments, setClarificationComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);

  useEffect(() => {
    fetchClaims();
  }, []);

  const fetchClaims = async () => {
    try {
      const data = await expenseApi.getMyClaims();
      setClaims(data);
    } catch (err) {
      console.error("Failed to load claims", err);
    }
  };

  // Check policy rule (meal limit ₹1000) whenever amount or category changes
  useEffect(() => {
    if (category === 'MEALS' && parseFloat(amount) > 1000) {
      setPolicyWarning("Policy Warning: Meal expense exceeds the ₹1,000 daily threshold. This item will trigger an automated manager approval check.");
    } else {
      setPolicyWarning('');
    }
  }, [amount, category]);

  const handleAddItem = (e) => {
    e.preventDefault();
    if (!vendor || !amount || !date) return;
    if (category === 'OTHER' && !description.trim()) {
      setErrorMsg("A description is required when Category is set to 'Other'.");
      return;
    }

    const newItem = {
      vendor,
      amount: parseFloat(amount),
      date,
      category,
      description: category === 'OTHER' ? description : ''
    };

    setItems([...items, newItem]);
    setVendor('');
    setAmount('');
    setDate('');
    setDescription('');
    setErrorMsg('');
  };

  const handleRemoveItem = (index) => {
    setItems(items.filter((_, i) => i !== index));
  };

  // Real Receipt Upload Handler
  const handleReceiptUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingReceipt(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const res = await expenseApi.uploadReceipt(file);
      setReceiptUrls([...receiptUrls, res.file_url]);
      setSuccessMsg("Receipt uploaded successfully!");
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || "Receipt upload failed.");
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handleSubmitClaim = async () => {
    if (items.length === 0) {
      setErrorMsg("Please add at least one expense line item.");
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      await expenseApi.createClaim({ items }, receiptUrls);
      setItems([]);
      setReceiptUrls([]);
      setSuccessMsg("Claim submitted successfully!");
      fetchClaims();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg("Failed to submit claim. Make sure server is online.");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenClarifyModal = async (claim) => {
    setClarifyingClaim(claim);
    setClarificationText('');
    setClarificationComments([]);
    setShowClarifyModal(true);
    setLoadingComments(true);
    try {
      const res = await apiClient.get(`/approvals/comments/EXPENSE/${claim.id}`);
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
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await apiClient.post(`/approvals/comments/EXPENSE/${clarifyingClaim.id}?comment_text=${encodeURIComponent(clarificationText)}`);
      setSuccessMsg('Clarification details submitted successfully.');
      setShowClarifyModal(false);
      fetchClaims();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to submit clarification details.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'PENDING':
      case 'UNDER_REVIEW':
        return 'bg-warning text-dark';
      case 'AWAITING_CLARIFICATION':
        return 'bg-info text-dark border border-info-subtle';
      case 'APPROVED_BY_MANAGER':
        return 'bg-primary text-white';
      case 'VERIFIED_BY_FINANCE':
        return 'bg-info text-white';
      case 'PAID':
        return 'bg-success text-white';
      case 'REJECTED_BY_MANAGER':
      case 'REJECTED_BY_FINANCE':
      case 'REJECTED':
        return 'bg-danger text-white';
      default:
        return 'bg-secondary text-white';
    }
  };

  const handleOpenClaim = async (claim) => {
    try {
      const details = await expenseApi.getClaimDetails(claim.id);
      setSelectedClaim(details);
      setShowModal(true);
    } catch (err) {
      console.error("Failed to load claim details", err);
    }
  };

  return (
    <div className="container-fluid py-4">
      <div className="row g-4">
        {/* Workspace claim creator */}
        <div className="col-12 col-xl-5">
          <div className="card kpi-card p-4">
            <div className="d-flex align-items-center gap-2 mb-4">
              <Receipt size={24} className="text-teal" style={{ color: 'var(--primary)' }} />
              <h5 className="mb-0 fw-bold">Reimbursement Workspace</h5>
            </div>

             {/* Receipt File Upload container */}
             <div className="mb-4">
               <label className="form-label small fw-semibold text-muted">Bill Receipt / Proof (PDF, PNG, JPG, JPEG)</label>
               <div className="mb-2">
                 <input 
                   type="file" 
                   id="receipt-upload" 
                   className="form-control d-none" 
                   accept="image/*,application/pdf"
                   onChange={handleReceiptUpload} 
                 />
                 <label 
                   htmlFor="receipt-upload" 
                   className="btn btn-outline-secondary w-100 py-3 rounded border-dashed d-flex flex-column align-items-center justify-content-center gap-1 cursor-pointer"
                   style={{ cursor: 'pointer', borderStyle: 'dashed' }}
                 >
                   <Upload size={24} className="text-muted" />
                   <span className="small">
                     {uploadingReceipt ? 'Uploading receipt file...' : 'Click to Upload Receipt'}
                   </span>
                 </label>
               </div>
               
               {/* Show uploaded receipts list */}
               {receiptUrls.length > 0 && (
                 <div className="d-flex flex-wrap gap-2 mt-2">
                   {receiptUrls.map((url, index) => (
                     <div key={index} className="alert alert-success py-1.5 px-3 small d-flex align-items-center gap-2 mb-0" style={{ borderRadius: '8px' }}>
                       <Paperclip size={12} />
                       <span className="text-truncate" style={{ maxWidth: '140px' }}>Receipt #{index + 1}</span>
                       <button 
                         type="button" 
                         className="btn-close" 
                         style={{ fontSize: '0.65rem' }} 
                         onClick={() => setReceiptUrls(receiptUrls.filter((_, i) => i !== index))}
                       ></button>
                     </div>
                   ))}
                 </div>
               )}
             </div>

            {/* Item details */}
            <form onSubmit={handleAddItem} className="pb-4 border-bottom">
              <div className="mb-3">
                <label className="form-label small fw-semibold text-muted">Vendor Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  placeholder="e.g. Uber, Starbucks, AWS"
                  required={items.length === 0}
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-6">
                  <label className="form-label small fw-semibold text-muted">Amount (INR)</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    required={items.length === 0}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold text-muted">Expense Date</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required={items.length === 0}
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold text-muted">Category</label>
                <select 
                  className="form-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="TRAVEL">Travel</option>
                  <option value="MEALS">Meals</option>
                  <option value="LODGING">Lodging</option>
                  <option value="EQUIPMENT">Equipment</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              {category === 'OTHER' && (
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-muted">Description (Required for 'Other')</label>
                  <textarea 
                    className="form-control"
                    rows="3"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide a detailed description of this expense..."
                    required
                  ></textarea>
                </div>
              )}

              {policyWarning && (
                <div className="alert alert-warning py-2 px-3 small d-flex align-items-start gap-2 mb-3">
                  <AlertTriangle size={16} className="text-warning flex-shrink-0 mt-0.5" />
                  <div>{policyWarning}</div>
                </div>
              )}

              <button type="submit" className="btn btn-outline-secondary w-100 d-flex align-items-center justify-content-center gap-2">
                <Plus size={16} /> Add Line Item
              </button>
            </form>

            {/* List of items in current workspace */}
            {items.length > 0 && (
              <div className="mt-4 mb-4">
                <h6 className="fw-bold mb-3 text-dark">Added Expense Lines ({items.length})</h6>
                <div className="list-group border rounded mb-3">
                  {items.map((item, idx) => (
                    <div key={idx} className="list-group-item bg-light text-dark d-flex justify-content-between align-items-center">
                      <div>
                        <div className="fw-semibold small">{item.vendor}</div>
                        <span className="text-muted extra-small">
                          {item.category} • {item.date}
                          {item.description && ` (${item.description})`}
                        </span>
                      </div>
                      <div className="d-flex align-items-center gap-3">
                        <span className="fw-bold small">₹{parseFloat(item.amount).toFixed(2)}</span>
                        <button type="button" className="btn btn-sm btn-link text-danger p-0" onClick={() => handleRemoveItem(idx)}>
                          <Trash size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="small text-muted fw-bold">Total Claim:</span>
                  <h5 className="fw-bold text-teal mb-0" style={{ color: 'var(--primary)' }}>
                    ₹{items.reduce((sum, item) => sum + item.amount, 0).toFixed(2)}
                  </h5>
                </div>
              </div>
            )}

            <button 
              className="btn btn-primary w-100 mt-4 d-flex align-items-center justify-content-center gap-2"
              disabled={loading}
              onClick={handleSubmitClaim}
            >
              {loading ? <span className="spinner-border spinner-border-sm"></span> : <Receipt size={18} />}
              <span>Submit Reimbursement Claim</span>
            </button>
            
            {successMsg && <div className="alert alert-success mt-3 py-2 px-3 small">{successMsg}</div>}
            {errorMsg && <div className="alert alert-danger mt-3 py-2 px-3 small">{errorMsg}</div>}
          </div>
        </div>

        {/* Claim status tracking */}
        <div className="col-12 col-xl-7">
          <div className="card kpi-card p-4">
            <h5 className="fw-bold mb-4">Claim Disbursement Trackings</h5>
            
            {claims.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <FileText size={40} className="mb-3 text-secondary" />
                <p>No reimbursement history found.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Bill Proof</th>
                      <th>Status</th>
                      <th>UTR / Reference</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {claims.map(claim => (
                      <tr key={claim.id} onClick={() => handleOpenClaim(claim)} style={{ cursor: 'pointer' }}>
                        <td>#{claim.id}</td>
                        <td className="small">{new Date(claim.created_at).toLocaleDateString()}</td>
                        <td className="fw-bold text-dark">₹{parseFloat(claim.total_amount).toFixed(2)}</td>
                        <td onClick={(e) => e.stopPropagation()}>
                          {claim.receipts && claim.receipts.length > 0 ? (
                            <div className="d-flex flex-wrap gap-1">
                              {claim.receipts.map((rec, idx) => (
                                <a 
                                  key={rec.id}
                                  href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${rec.file_url}`} 
                                  target="_blank" 
                                  rel="noreferrer" 
                                  className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-0.5 py-0.5 px-1.5"
                                  style={{ borderRadius: '4px', fontSize: '0.72rem' }}
                                >
                                  <Paperclip size={10} /> Bill {idx + 1}
                                </a>
                              ))}
                            </div>
                          ) : (
                            <span className="text-muted small">No file</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${getStatusColor(claim.status)}`}>
                            {claim.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          {claim.status === 'PAID' ? (
                            <span className="small text-muted font-monospace">{claim.utr_number || 'UTR-98218329'}</span>
                          ) : (
                            <span className="small text-muted">--</span>
                          )}
                        </td>
                        <td className="text-end" onClick={(e) => e.stopPropagation()}>
                          {claim.status === 'AWAITING_CLARIFICATION' && (
                            <button
                              className="btn btn-sm btn-outline-warning d-inline-flex align-items-center gap-1.5"
                              onClick={() => handleOpenClarifyModal(claim)}
                              style={{ borderRadius: '6px' }}
                            >
                              <MessageSquare size={14} /> Clarify
                            </button>
                          )}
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

      {/* Claim Detail Modal */}
      {showModal && selectedClaim && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">Claim Details #{selectedClaim.id}</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                {/* Visual Workflow Timeline */}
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

                <div className="d-flex justify-content-between mb-4 border-bottom pb-2">
                  <div>
                    <span className="small text-muted">Status:</span>
                    <span className={`badge ms-2 ${getStatusColor(selectedClaim.status)}`}>{selectedClaim.status.replace(/_/g, ' ')}</span>
                  </div>
                  <div>
                    <span className="small text-muted">Total:</span>
                    <span className="fw-bold text-teal ms-2" style={{ color: 'var(--primary)' }}>₹{selectedClaim.total_amount}</span>
                  </div>
                </div>

                <h6 className="fw-bold text-dark mb-2">Claim Items</h6>
                <div className="list-group mb-4">
                  {selectedClaim.items && selectedClaim.items.map((item, idx) => (
                    <div key={idx} className="list-group-item d-flex justify-content-between align-items-center">
                      <div>
                        <div className="fw-semibold small">{item.vendor}</div>
                        <span className="text-muted extra-small">
                          {item.category} • {item.date}
                          {item.description && ` (${item.description})`}
                        </span>
                      </div>
                      <span className="fw-bold small">₹{item.amount}</span>
                    </div>
                  ))}
                </div>

                {selectedClaim.receipts && selectedClaim.receipts.length > 0 && (
                  <div className="mb-4">
                    <h6 className="fw-bold text-dark mb-2">Uploaded Receipts</h6>
                    <div className="d-flex flex-wrap gap-2">
                      {selectedClaim.receipts.map((rec, idx) => (
                        <a 
                          key={rec.id}
                          href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${rec.file_url}`} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1.5 py-2 px-3"
                          style={{ borderRadius: '8px' }}
                        >
                          <Paperclip size={14} /> Receipt Bill #{idx + 1}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {selectedClaim.status === 'PAID' && (
                  <div className="p-3 bg-light border rounded d-flex gap-2 align-items-center">
                    <CreditCard size={18} className="text-success" />
                    <div className="small">
                      <strong>UTR Number:</strong> <span className="font-monospace text-muted">{selectedClaim.utr_number || 'UTR-98218329'}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Provide Clarification Modal */}
      {showClarifyModal && clarifyingClaim && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', overflowY: 'auto' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-bottom p-4">
                <div>
                  <h5 className="modal-title fw-bold text-dark mb-0">Provide Clarification</h5>
                  <span className="text-muted small">Reimbursement Claim #CLM-{clarifyingClaim.id}</span>
                </div>
                <button type="button" className="btn-close" onClick={() => setShowClarifyModal(false)}></button>
              </div>
              <form onSubmit={handleClarifySubmit}>
                <div className="modal-body p-4">
                  
                  {/* Workflow stages timeline */}
                  <div className="mb-4">
                    <h6 className="fw-bold text-muted small mb-3">Reimbursement Workflow Stages</h6>
                    <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded border" style={{ borderColor: 'var(--border-color)' }}>
                      {['SUBMITTED', 'APPROVED BY MANAGER', 'VERIFIED BY FINANCE', 'DISBURSED (PAID)'].map((stepName, idx) => {
                        let active = false;
                        const status = clarifyingClaim.status;
                        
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

                  <div className="mb-4 p-3 bg-light border rounded">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="small text-muted">Total Claim Amount:</span>
                      <span className="fw-bold">₹{parseFloat(clarifyingClaim.total_amount).toFixed(2)}</span>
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

export default NewReimbursement;
