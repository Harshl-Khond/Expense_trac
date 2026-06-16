import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import { GitBranch, Clock, Edit2, Check, X, AlertCircle } from 'lucide-react';

const AdminWorkflows = () => {
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Editing state
  const [selectedWorkflow, setSelectedWorkflow] = useState(null);
  const [sequenceStr, setSequenceStr] = useState(''); // e.g. "MANAGER, FINANCE"
  const [escalationDays, setEscalationDays] = useState(3);
  const [isActive, setIsActive] = useState(true);

  const fetchWorkflows = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listWorkflows();
      setWorkflows(data);
    } catch (err) {
      setError('Failed to fetch approval workflows.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkflows();
  }, []);

  const handleEditWorkflow = (wf) => {
    setSelectedWorkflow(wf);
    setSequenceStr(Array.isArray(wf.sequence) ? wf.sequence.join(', ') : '');
    setEscalationDays(wf.escalation_days);
    setIsActive(wf.is_active);
  };

  const handleSaveWorkflow = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    
    // Parse sequence array
    const seqArray = sequenceStr
      .split(',')
      .map(s => s.trim().toUpperCase())
      .filter(s => s.length > 0);

    if (seqArray.length === 0) {
      setError('Approvals sequence cannot be empty.');
      return;
    }

    // Verify roles match system expectation
    const validRoles = ['EMPLOYEE', 'MANAGER', 'FINANCE', 'ADMIN', 'AUDITOR'];
    const invalidRoles = seqArray.filter(role => !validRoles.includes(role));
    if (invalidRoles.length > 0) {
      setError(`Invalid roles specified: ${invalidRoles.join(', ')}. Must be a comma-separated list of: ${validRoles.join(', ')}`);
      return;
    }

    try {
      await adminApi.updateWorkflow(selectedWorkflow.id, {
        sequence: seqArray,
        escalation_days: parseInt(escalationDays),
        is_active: isActive
      });
      setInfo(`Approval workflow ${selectedWorkflow.name} updated successfully.`);
      setSelectedWorkflow(null);
      fetchWorkflows();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update workflow.');
    }
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">Workflow & Approval Hierarchy Config</h4>
          <p className="text-muted small mb-0">Manage routing nodes, escalation timers, and approval structures for reimbursements and advance claims</p>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}
      {info && <div className="alert alert-info py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#EBF5FF', color: '#1E429F' }}>{info}</div>}

      <div className="row g-4">
        {/* Workflows List */}
        {loading ? (
          <div className="text-center py-5 w-100"><div className="spinner-border text-primary spinner-border-sm"></div></div>
        ) : workflows.length > 0 ? (
          workflows.map(wf => (
            <div className="col-12 col-md-6 col-xl-4" key={wf.id}>
              <div className="card border-0 shadow-sm bg-white p-4 h-100 hover-shadow" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <div className="p-2 bg-light rounded text-primary"><GitBranch size={22} /></div>
                  <span className={`badge px-2.5 py-1 rounded-pill ${wf.is_active ? 'bg-success' : 'bg-danger text-white'}`} style={{ fontSize: '0.75rem' }}>
                    {wf.is_active ? 'Active Engine' : 'Disabled'}
                  </span>
                </div>
                
                <h5 className="fw-bold text-dark text-uppercase mb-2">{wf.name}</h5>
                <p className="text-muted small mb-3">Configure standard progression checks for this request category.</p>
                
                <div className="mb-3">
                  <span className="text-muted small d-block mb-1">Approval Sequence:</span>
                  <div className="d-flex flex-wrap gap-1.5 align-items-center">
                    {(wf.sequence || []).map((step, idx) => (
                      <React.Fragment key={idx}>
                        {idx > 0 && <span className="text-muted small">→</span>}
                        <span className="badge bg-primary px-2.5 py-1 text-uppercase" style={{ fontSize: '0.75rem' }}>{step}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-center border-top pt-3 mt-auto">
                  <span className="small text-muted d-flex align-items-center gap-1"><Clock size={14} /> SLA: {wf.escalation_days} days</span>
                  <button className="btn btn-outline-secondary btn-sm py-1.5 px-3 d-flex align-items-center gap-1" onClick={() => handleEditWorkflow(wf)}>
                    <Edit2 size={12} /> Edit Config
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-5 text-muted small w-100">
            <AlertCircle size={28} className="text-muted mb-2 d-block mx-auto" />
            No workflows loaded.
          </div>
        )}
      </div>

      {/* EDIT WORKFLOW CONFIG MODAL */}
      {selectedWorkflow && (
        <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0, 0, 0, 0.4)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2"><GitBranch size={20} className="text-primary" /> Edit Approval Sequence</h5>
                <button type="button" className="btn-close" onClick={() => setSelectedWorkflow(null)}></button>
              </div>
              <form onSubmit={handleSaveWorkflow}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small text-muted">Workflow Target Category</label>
                    <input type="text" className="form-control bg-light text-uppercase fw-bold" disabled value={selectedWorkflow.name} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Approval Sequence (Comma Separated)</label>
                    <input 
                      type="text" 
                      className="form-control text-uppercase font-monospace" 
                      required 
                      value={sequenceStr} 
                      onChange={(e) => setSequenceStr(e.target.value)} 
                      placeholder="e.g. MANAGER, FINANCE" 
                    />
                    <div className="form-text small text-muted">Specify roles sequence order. Allowed options: MANAGER, FINANCE, AUDITOR, ADMIN</div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Escalation Timer SLA (Days)</label>
                    <input 
                      type="number" 
                      className="form-control" 
                      required 
                      min="1"
                      value={escalationDays} 
                      onChange={(e) => setEscalationDays(e.target.value)} 
                    />
                    <div className="form-text small text-muted">SLA limit in days before request escalates or raises warnings</div>
                  </div>
                  <div className="form-check form-switch">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="workflowActiveSwitch" 
                      checked={isActive} 
                      onChange={(e) => setIsActive(e.target.checked)} 
                    />
                    <label className="form-check-label small text-muted" htmlFor="workflowActiveSwitch">Enable this approval workflow engine</label>
                  </div>
                </div>
                <div className="modal-footer border-0 p-3 bg-light">
                  <button type="button" className="btn btn-secondary py-2 border-0 bg-transparent text-dark" onClick={() => setSelectedWorkflow(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary py-2 px-4 border-0">Save Workflow Config</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminWorkflows;
