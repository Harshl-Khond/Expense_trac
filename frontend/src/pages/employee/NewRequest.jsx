import React, { useState, useEffect, useRef } from 'react';
import apiClient from '../../api/apiClient';
import { FileText, ArrowRight, ArrowLeft, Check, Save, Clock, Copy, Trash, Upload, Paperclip, MessageSquare, ChevronRight } from 'lucide-react';

const NewRequest = () => {
  const [step, setStep] = useState(1);
  
  // Form State
  const [requestType, setRequestType] = useState('REIMBURSEMENT');
  const [title, setTitle] = useState('');
  const [estimatedAmount, setEstimatedAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [travelDetails, setTravelDetails] = useState({ destination: '', dates: '' });
  const [eventDetails, setEventDetails] = useState({ eventName: '', eventDate: '' });
  
  // Quotation Upload state
  const [quotationUrl, setQuotationUrl] = useState('');
  const [uploadingQuotation, setUploadingQuotation] = useState(false);

  // Templates state
  const [templates, setTemplates] = useState([]);
  const [templateName, setTemplateName] = useState('');
  
  // Draft / Autosave State
  const [lastSaved, setLastSaved] = useState('');
  const [autosaveMsg, setAutosaveMsg] = useState('');
  const autosaveTimer = useRef(null);

  // Pre-Approvals List & Tracking state
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Details Modal State
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Clarification Modal State
  const [clarifyingRequest, setClarifyingRequest] = useState(null);
  const [clarificationText, setClarificationText] = useState('');
  const [showClarifyModal, setShowClarifyModal] = useState(false);
  const [clarificationComments, setClarificationComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [loadingClarification, setLoadingClarification] = useState(false);

  // Load drafts and requests on mount
  useEffect(() => {
    const savedDraft = localStorage.getItem('expense_flow_draft');
    if (savedDraft) {
      try {
        const draft = JSON.parse(savedDraft);
        setRequestType(draft.requestType || 'REIMBURSEMENT');
        setTitle(draft.title || '');
        setEstimatedAmount(draft.estimatedAmount || '');
        setPurpose(draft.purpose || '');
        setQuotationUrl(draft.quotationUrl || '');
        setTravelDetails(draft.travelDetails || { destination: '', dates: '' });
        setEventDetails(draft.eventDetails || { eventName: '', eventDate: '' });
        setAutosaveMsg('Draft restored from local storage.');
        setTimeout(() => setAutosaveMsg(''), 4000);
      } catch (e) {
        console.error("Failed to parse draft", e);
      }
    }
    fetchTemplates();
    fetchRequests();
  }, []);

  // Set up 30 seconds autosave timer
  useEffect(() => {
    autosaveTimer.current = setInterval(() => {
      const stateToSave = {
        requestType,
        title,
        estimatedAmount,
        purpose,
        travelDetails,
        eventDetails,
        quotationUrl
      };
      // Only save if there is content
      if (title || estimatedAmount || purpose) {
        localStorage.setItem('expense_flow_draft', JSON.stringify(stateToSave));
        const timeStr = new Date().toLocaleTimeString();
        setLastSaved(timeStr);
        setAutosaveMsg(`Autosaved draft at ${timeStr}`);
        setTimeout(() => setAutosaveMsg(''), 3000);
      }
    }, 30000); // 30 seconds

    return () => {
      if (autosaveTimer.current) clearInterval(autosaveTimer.current);
    };
  }, [requestType, title, estimatedAmount, purpose, travelDetails, eventDetails, quotationUrl]);

  const fetchRequests = async () => {
    setLoadingRequests(true);
    try {
      const res = await apiClient.get('/pre-approvals/my');
      setRequests(res.data || []);
    } catch (err) {
      console.error("Failed to fetch pre-approval requests", err);
    } finally {
      setLoadingRequests(false);
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await apiClient.get('/templates/my');
      setTemplates(res.data);
    } catch (err) {
      console.error("Failed to fetch templates", err);
    }
  };

  const handleCreateTemplate = async () => {
    if (!templateName.trim()) return;
    try {
      const formData = {
        requestType,
        title,
        estimatedAmount,
        purpose,
        travelDetails,
        eventDetails,
        quotationUrl
      };
      await apiClient.post('/templates/', {
        template_name: templateName,
        request_type: requestType,
        data: JSON.stringify(formData)
      });
      setTemplateName('');
      fetchTemplates();
      setAutosaveMsg('Template created successfully!');
      setTimeout(() => setAutosaveMsg(''), 3000);
    } catch (err) {
      console.error("Failed to create template", err);
    }
  };

  const handleApplyTemplate = (tpl) => {
    try {
      const parsed = JSON.parse(tpl.data);
      setRequestType(parsed.requestType || tpl.request_type);
      setTitle(parsed.title || '');
      setEstimatedAmount(parsed.estimatedAmount || '');
      setPurpose(parsed.purpose || '');
      setQuotationUrl(parsed.quotationUrl || '');
      setTravelDetails(parsed.travelDetails || { destination: '', dates: '' });
      setEventDetails(parsed.eventDetails || { eventName: '', eventDate: '' });
      setAutosaveMsg(`Applied template: ${tpl.template_name}`);
      setTimeout(() => setAutosaveMsg(''), 3000);
    } catch (e) {
      console.error("Failed to apply template data", e);
    }
  };

  const handleDeleteTemplate = async (id) => {
    try {
      await apiClient.delete(`/templates/${id}`);
      fetchTemplates();
    } catch (err) {
      console.error("Failed to delete template", err);
    }
  };

  const handleClearDraft = () => {
    localStorage.removeItem('expense_flow_draft');
    setTitle('');
    setEstimatedAmount('');
    setPurpose('');
    setQuotationUrl('');
    setTravelDetails({ destination: '', dates: '' });
    setEventDetails({ eventName: '', eventDate: '' });
    setAutosaveMsg('Draft cleared.');
    setTimeout(() => setAutosaveMsg(''), 3000);
  };

  const handleQuotationUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingQuotation(true);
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
      console.error("Quotation upload failed", err);
    } finally {
      setUploadingQuotation(false);
    }
  };

  const handleFinalSubmit = async () => {
    try {
      // Post to Backend pre-approvals
      await apiClient.post('/pre-approvals/', {
        title,
        estimated_amount: parseFloat(estimatedAmount),
        purpose,
        quotation_url: quotationUrl
      });
      
      // Clear draft on successful submission
      localStorage.removeItem('expense_flow_draft');
      setSuccessMsg("Pre-approval request submitted successfully!");
      setTimeout(() => setSuccessMsg(''), 4000);
      
      // Reset form
      setStep(1);
      setTitle('');
      setEstimatedAmount('');
      setPurpose('');
      setQuotationUrl('');
      setTravelDetails({ destination: '', dates: '' });
      setEventDetails({ eventName: '', eventDate: '' });
      
      fetchRequests();
    } catch (err) {
      console.error("Final submit failed", err);
      setErrorMsg("Failed to submit request.");
      setTimeout(() => setErrorMsg(''), 4000);
    }
  };

  const handleOpenRequest = (req) => {
    setSelectedRequest(req);
    setShowModal(true);
  };

  const handleOpenClarifyModal = async (req) => {
    setClarifyingRequest(req);
    setClarificationText('');
    setClarificationComments([]);
    setShowClarifyModal(true);
    setLoadingComments(true);
    try {
      const res = await apiClient.get(`/approvals/comments/PRE_APPROVAL/${req.id}`);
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

    setLoadingClarification(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await apiClient.post(`/approvals/comments/PRE_APPROVAL/${clarifyingRequest.id}?comment_text=${encodeURIComponent(clarificationText)}`);
      setSuccessMsg('Clarification response submitted successfully.');
      setShowClarifyModal(false);
      fetchRequests();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to submit clarification details.');
      setTimeout(() => setErrorMsg(''), 4000);
    } finally {
      setLoadingClarification(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'SUBMITTED':
      case 'UNDER_REVIEW':
        return 'bg-warning text-dark';
      case 'AWAITING_CLARIFICATION':
        return 'bg-info text-dark border border-info-subtle';
      case 'APPROVED':
        return 'bg-success text-white';
      case 'REJECTED':
        return 'bg-danger text-white';
      default:
        return 'bg-secondary text-white';
    }
  };

  return (
    <div className="container-fluid py-4">
      {successMsg && <div className="alert alert-success py-2.5 px-3 rounded-3 mb-4">{successMsg}</div>}
      {errorMsg && <div className="alert alert-danger py-2.5 px-3 rounded-3 mb-4">{errorMsg}</div>}

      <div className="row g-4">
        {/* Left Side: Stepper Form */}
        <div className="col-12 col-xl-5">
          <div className="card kpi-card p-4 mb-4">
            
            {/* Header / Autosave alert */}
            <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 gap-2">
              <h5 className="mb-0 fw-bold">Create Pre-Approval Request</h5>
              <div className="d-flex align-items-center gap-2">
                {autosaveMsg && (
                  <span className="badge bg-primary px-2.5 py-1.5 animate-pulse text-dark" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={12} /> {autosaveMsg}
                  </span>
                )}
                {lastSaved && !autosaveMsg && (
                  <span className="small text-muted text-sm d-flex align-items-center gap-1">
                    <Save size={14} /> Draft saved at {lastSaved}
                  </span>
                )}
                <button 
                  className="btn btn-sm btn-outline-danger" 
                  onClick={handleClearDraft}
                  style={{ borderRadius: '6px' }}
                >
                  <Trash size={14} /> Clear Draft
                </button>
              </div>
            </div>

            {/* Stepper Progress */}
            <div className="d-flex justify-content-between align-items-center mb-5 position-relative">
              <div className="position-absolute top-50 start-0 end-0 translate-middle-y bg-light" style={{ height: '3px', zIndex: 0 }}></div>
              <div className="position-absolute top-50 start-0 translate-middle-y bg-primary transition-all" style={{ height: '3px', width: `${((step - 1) / 2) * 100}%`, zIndex: 0 }}></div>
              
              {[1, 2, 3].map((s) => (
                <div 
                  key={s} 
                  className={`rounded-circle d-flex align-items-center justify-content-center fw-bold transition-all ${
                    step >= s ? 'bg-primary text-white' : 'bg-light text-muted border'
                  }`}
                  style={{ width: '40px', height: '40px', zIndex: 1, fontSize: '0.9rem' }}
                >
                  {step > s ? <Check size={16} /> : s}
                </div>
              ))}
            </div>

            {/* Step Content */}
            {step === 1 && (
              <div>
                <h6 className="fw-semibold mb-3">Step 1: Select Request Category</h6>
                <div className="row g-3 mb-4">
                  <div className="col-sm-6">
                    <div 
                      onClick={() => setRequestType('REIMBURSEMENT')}
                      className={`card p-4 text-center cursor-pointer border hover-bg-dark-card-hover transition-all ${
                        requestType === 'REIMBURSEMENT' ? 'border-primary bg-primary-subtle' : 'bg-white'
                      }`}
                      style={{ cursor: 'pointer', borderRadius: '12px' }}
                    >
                      <FileText size={32} className="mx-auto mb-2 text-teal" />
                      <h6 className="fw-bold mb-1">Pay Later (Reimburse)</h6>
                      <p className="extra-small text-muted mb-0">I will pay with my own money first and claim it back later.</p>
                    </div>
                  </div>
                  <div className="col-sm-6">
                    <div 
                      onClick={() => setRequestType('ADVANCE')}
                      className={`card p-4 text-center cursor-pointer border hover-bg-dark-card-hover transition-all ${
                        requestType === 'ADVANCE' ? 'border-primary bg-primary-subtle' : 'bg-white'
                      }`}
                      style={{ cursor: 'pointer', borderRadius: '12px' }}
                    >
                      <Save size={32} className="mx-auto mb-2 text-teal" />
                      <h6 className="fw-bold mb-1">Pay Now (Advance Cash)</h6>
                      <p className="extra-small text-muted mb-0">I need upfront cash from the company before I spend.</p>
                    </div>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-semibold text-muted">Request Title</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="e.g. Q3 Sales Meet, Customer Onboarding Trip"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                  {title && title.trim().length < 3 && (
                    <div className="text-danger small mt-1">Title must be at least 3 characters.</div>
                  )}
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h6 className="fw-semibold mb-3">Step 2: Financial Details & Purpose</h6>
                
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-muted">Estimated Amount (INR)</label>
                    <input 
                      type="number" 
                      className="form-control" 
                      placeholder="0.00"
                      value={estimatedAmount}
                      onChange={(e) => setEstimatedAmount(e.target.value)}
                      required
                    />
                    {estimatedAmount && (isNaN(parseFloat(estimatedAmount)) || parseFloat(estimatedAmount) <= 0) && (
                      <div className="text-danger small mt-1">Amount must be greater than 0.</div>
                    )}
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-muted">Business Purpose</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="Describe business outcome..."
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                      required
                    />
                    {purpose && purpose.trim().length < 5 && (
                      <div className="text-danger small mt-1">Business purpose must be at least 5 characters.</div>
                    )}
                  </div>
                </div>

                {/* Quotation upload block */}
                <div className="mb-4">
                  <label className="form-label small fw-semibold text-muted">Quotation Image / Proof (Optional)</label>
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
                      style={{ cursor: 'pointer' }}
                    >
                      <Upload size={24} className="text-muted" />
                      <span className="small">
                        {uploadingQuotation ? 'Uploading quotation image...' : 'Click to Upload Quotation Proof (PDF, PNG, JPG)'}
                      </span>
                    </label>
                  </div>
                  {quotationUrl && (
                    <div className="alert alert-success py-1.5 px-3 small d-flex align-items-center justify-content-between mb-0">
                      <span>Quotation proof uploaded successfully!</span>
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

                {requestType === 'ADVANCE' && (
                  <div className="mt-4 p-3 border rounded bg-light">
                    <h6 className="small fw-bold text-dark mb-2">Advance Event Info (Required for AUDIT)</h6>
                    <div className="row g-3">
                      <div className="col-sm-6">
                        <label className="form-label extra-small text-muted">Event/Travel Destination</label>
                        <input 
                          type="text" 
                          className="form-control form-control-sm"
                          value={travelDetails.destination}
                          onChange={(e) => setTravelDetails({...travelDetails, destination: e.target.value})}
                        />
                      </div>
                      <div className="col-sm-6">
                        <label className="form-label extra-small text-muted">Expected Dates</label>
                        <input 
                          type="text" 
                          className="form-control form-control-sm"
                          placeholder="e.g. June 15-20"
                          value={travelDetails.dates}
                          onChange={(e) => setTravelDetails({...travelDetails, dates: e.target.value})}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="text-center py-3">
                <Check size={48} className="text-success mx-auto mb-3" />
                <h5 className="fw-bold mb-2">Confirm Your Submission</h5>
                <p className="small text-muted mb-4">You are submitting a pre-approval request for manager evaluation.</p>
                
                <div className="mx-auto border rounded bg-light p-3 text-start" style={{ maxWidth: '450px' }}>
                  <div className="d-flex justify-content-between mb-2 pb-2 border-bottom">
                    <span className="small text-muted">Category:</span>
                    <span className="small fw-semibold">{requestType}</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2 pb-2 border-bottom">
                    <span className="small text-muted">Title:</span>
                    <span className="small fw-semibold">{title}</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2 pb-2 border-bottom">
                    <span className="small text-muted">Amount:</span>
                    <span className="small fw-bold text-teal" style={{ color: 'var(--primary)' }}>₹{estimatedAmount}</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2 pb-2 border-bottom">
                    <span className="small text-muted">Purpose:</span>
                    <span className="small fw-semibold text-truncate" style={{ maxWidth: '250px' }}>{purpose}</span>
                  </div>
                  {quotationUrl && (
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="small text-muted">Quotation:</span>
                      <span className="small text-success fw-semibold">Attached</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Stepper Actions */}
            <div className="d-flex justify-content-between mt-5 border-top pt-3">
              <button 
                className="btn btn-outline-secondary" 
                onClick={() => setStep(step - 1)}
                disabled={step === 1}
              >
                <ArrowLeft size={16} className="me-2" /> Back
              </button>
              {step < 3 ? (
                <button 
                  className="btn btn-primary" 
                  onClick={() => setStep(step + 1)}
                  disabled={
                    (step === 1 && title.trim().length < 3) ||
                    (step === 2 && (isNaN(parseFloat(estimatedAmount)) || parseFloat(estimatedAmount) <= 0 || purpose.trim().length < 5))
                  }
                >
                  Next <ArrowRight size={16} className="ms-2" />
                </button>
              ) : (
                <button 
                  className="btn btn-success" 
                  onClick={handleFinalSubmit}
                  disabled={
                    title.trim().length < 3 || 
                    isNaN(parseFloat(estimatedAmount)) || 
                    parseFloat(estimatedAmount) <= 0 || 
                    purpose.trim().length < 5
                  }
                >
                  Submit Request
                </button>
              )}
            </div>

          </div>

          {/* Templates List */}
          <div className="card kpi-card p-4">
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2 text-dark">
              <Copy size={18} className="text-teal" style={{ color: 'var(--primary)' }} /> Quick Templates
            </h6>
            
            {/* Save current form as template */}
            <div className="mb-4 pb-3 border-bottom">
              <label className="form-label small text-muted">Save Current State as Template</label>
              <div className="d-flex gap-2">
                <input 
                  type="text" 
                  className="form-control form-control-sm"
                  placeholder="Template Name (e.g. Weekly client Lunch)"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                />
                <button 
                  className="btn btn-sm btn-primary"
                  onClick={handleCreateTemplate}
                  disabled={!title || !templateName}
                >
                  Save
                </button>
              </div>
            </div>

            {templates.length === 0 ? (
              <p className="small text-muted mb-0">No templates saved yet.</p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {templates.map(tpl => (
                  <div key={tpl.id} className="p-2 border rounded bg-light d-flex justify-content-between align-items-center">
                    <div className="cursor-pointer" onClick={() => handleApplyTemplate(tpl)} style={{ cursor: 'pointer' }}>
                      <span className="small fw-semibold d-block text-dark text-truncate" style={{ maxWidth: '180px' }}>{tpl.template_name}</span>
                      <span className="extra-small text-muted text-uppercase">{tpl.request_type}</span>
                    </div>
                    <button 
                      className="btn btn-sm btn-link text-danger p-0"
                      onClick={() => handleDeleteTemplate(tpl.id)}
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Requests Tracking Table */}
        <div className="col-12 col-xl-7">
          <div className="card kpi-card p-4 shadow-sm">
            <h5 className="fw-bold mb-4">My Pre-Approval Requests</h5>

            {loadingRequests && requests.length === 0 ? (
              <div className="text-center py-4">
                <div className="spinner-border text-teal" role="status"></div>
              </div>
            ) : requests.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <FileText size={48} className="mb-3 d-block mx-auto text-secondary" />
                No pre-approval requests found.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Request Title</th>
                      <th>Estimated Amount</th>
                      <th>Quotation Proof</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((req) => (
                      <tr key={req.id} onClick={() => handleOpenRequest(req)} style={{ cursor: 'pointer' }}>
                        <td>#PRE-{req.id}</td>
                        <td className="fw-semibold text-dark text-truncate" style={{ maxWidth: '180px' }}>{req.title}</td>
                        <td className="fw-bold">₹{parseFloat(req.estimated_amount).toFixed(2)}</td>
                        <td onClick={(e) => e.stopPropagation()}>
                          {req.quotation_url ? (
                            <a 
                              href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${req.quotation_url}`} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1 py-1 px-2"
                              style={{ borderRadius: '6px', fontSize: '0.8rem' }}
                            >
                              <Paperclip size={12} /> View Proof
                            </a>
                          ) : (
                            <span className="text-muted small">No proof</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${getStatusColor(req.status)}`}>
                            {req.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="text-end" onClick={(e) => e.stopPropagation()}>
                          {req.status === 'AWAITING_CLARIFICATION' && (
                            <button
                              className="btn btn-sm btn-outline-warning d-inline-flex align-items-center gap-1.5"
                              onClick={() => handleOpenClarifyModal(req)}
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

      {/* Details Modal */}
      {showModal && selectedRequest && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">Pre-Approval Details #{selectedRequest.id}</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                {/* Visual Workflow Stages Timeline */}
                <div className="mb-4">
                  <h6 className="fw-bold text-muted small mb-3">Pre-Approval Workflow Stages</h6>
                  <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded border" style={{ borderColor: 'var(--border-color)' }}>
                    {['SUBMITTED', 'APPROVED'].map((stepName, idx) => {
                      let active = false;
                      const status = selectedRequest.status;
                      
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

                <div className="d-flex justify-content-between mb-4 border-bottom pb-2">
                  <div>
                    <span className="small text-muted">Status:</span>
                    <span className={`badge ms-2 ${getStatusColor(selectedRequest.status)}`}>{selectedRequest.status.replace(/_/g, ' ')}</span>
                  </div>
                  <div>
                    <span className="small text-muted">Estimated amount:</span>
                    <span className="fw-bold text-teal ms-2" style={{ color: 'var(--primary)' }}>₹{parseFloat(selectedRequest.estimated_amount).toFixed(2)}</span>
                  </div>
                </div>

                <div className="mb-3">
                  <span className="small text-muted d-block mb-1">Request Title:</span>
                  <div className="fw-semibold text-dark">{selectedRequest.title}</div>
                </div>

                <div className="mb-4">
                  <span className="small text-muted d-block mb-1">Purpose / Details:</span>
                  <div className="p-3 bg-light border rounded text-dark small" style={{ whiteSpace: 'pre-line' }}>{selectedRequest.purpose}</div>
                </div>

                {selectedRequest.quotation_url && (
                  <div>
                    <h6 className="fw-bold text-dark mb-2">Uploaded Quotation Proof</h6>
                    <a 
                      href={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}${selectedRequest.quotation_url}`} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1.5 py-2 px-3"
                      style={{ borderRadius: '8px' }}
                    >
                      <Paperclip size={14} /> View Quotation
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Provide Clarification Modal */}
      {showClarifyModal && clarifyingRequest && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', overflowY: 'auto' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-bottom p-4">
                <div>
                  <h5 className="modal-title fw-bold text-dark mb-0">Provide Clarification</h5>
                  <span className="text-muted small">Pre-Approval Request #PRE-{clarifyingRequest.id}</span>
                </div>
                <button type="button" className="btn-close" onClick={() => setShowClarifyModal(false)}></button>
              </div>
              <form onSubmit={handleClarifySubmit}>
                <div className="modal-body p-4">
                  
                  {/* Workflow stages timeline */}
                  <div className="mb-4">
                    <h6 className="fw-bold text-muted small mb-3">Pre-Approval Workflow Stages</h6>
                    <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded border" style={{ borderColor: 'var(--border-color)' }}>
                      {['SUBMITTED', 'APPROVED'].map((stepName, idx) => {
                        let active = false;
                        const status = clarifyingRequest.status;
                        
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

                  <div className="mb-4 p-3 bg-light border rounded">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="small text-muted">Estimated Amount:</span>
                      <span className="fw-bold">₹{parseFloat(clarifyingRequest.estimated_amount).toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="small text-muted d-block mb-1">Request Title:</span>
                      <span className="small text-dark">{clarifyingRequest.title}</span>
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
                  <button type="submit" className="btn btn-primary flex-grow-1 py-2.5" disabled={loadingClarification} style={{ borderRadius: '8px' }}>
                    {loadingClarification ? <span className="spinner-border spinner-border-sm me-1"></span> : null}
                    Submit Clarification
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

export default NewRequest;
