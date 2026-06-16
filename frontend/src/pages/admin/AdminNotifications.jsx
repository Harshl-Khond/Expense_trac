import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import { Mail, Edit2, Check, AlertCircle, Eye } from 'lucide-react';

const AdminNotifications = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Editing States
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [subject, setSubject] = useState('');
  const [bodyTemplate, setBodyTemplate] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);

  // Preview State
  const [previewTemplate, setPreviewTemplate] = useState(null);

  const fetchTemplates = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listTemplates();
      setTemplates(data);
    } catch (err) {
      setError('Failed to fetch notification email templates.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleEdit = (temp) => {
    setSelectedTemplate(temp);
    setSubject(temp.subject);
    setBodyTemplate(temp.body_template);
    setIsEnabled(temp.is_enabled);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    try {
      await adminApi.updateTemplate(selectedTemplate.id, {
        name: selectedTemplate.name,
        subject,
        body_template: bodyTemplate,
        is_enabled: isEnabled
      });
      setInfo(`Notification template ${selectedTemplate.name} updated successfully.`);
      setSelectedTemplate(null);
      fetchTemplates();
    } catch (err) {
      setError('Failed to save notification template details.');
    }
  };

  const getPreviewBody = (templateStr) => {
    return templateStr
      .replace('{employee_name}', 'John Doe')
      .replace('{approver_name}', 'Jane Smith')
      .replace('{claim_id}', '1042')
      .replace('{amount}', '₹4,500')
      .replace('{description}', 'Client Dinner & Commute expenses')
      .replace('{comments}', 'Reimbursement details match receipts.');
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">System Email & Notification Templates</h4>
          <p className="text-muted small mb-0">Design, customize, and edit the subject titles and email bodies dispatched automatically by system actions</p>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}
      {info && <div className="alert alert-info py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#EBF5FF', color: '#1E429F' }}>{info}</div>}

      <div className="row g-4">
        {/* Templates list */}
        {loading ? (
          <div className="text-center py-5 w-100"><div className="spinner-border text-primary spinner-border-sm"></div></div>
        ) : templates.length > 0 ? (
          templates.map(temp => (
            <div className="col-12 col-md-6 col-xl-4" key={temp.id}>
              <div className="card border-0 shadow-sm bg-white p-4 h-100 d-flex flex-column hover-shadow" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <div className="p-2 bg-light rounded text-primary"><Mail size={22} /></div>
                  <span className={`badge px-2.5 py-1 rounded-pill ${temp.is_enabled ? 'bg-success' : 'bg-danger text-white'}`} style={{ fontSize: '0.75rem' }}>
                    {temp.is_enabled ? 'Template Active' : 'Muted'}
                  </span>
                </div>
                
                <h6 className="fw-bold text-dark text-uppercase font-monospace mb-1"><code>{temp.name}</code></h6>
                <div className="text-dark fw-semibold small mb-3 text-truncate" title={temp.subject}>Subject: "{temp.subject}"</div>
                
                <div className="text-muted small mb-4 text-truncate" style={{ maxHeight: '60px' }}>
                  {temp.body_template}
                </div>

                <div className="d-flex gap-2 mt-auto border-top pt-3">
                  <button className="btn btn-outline-secondary btn-sm py-1.5 px-2.5 d-flex align-items-center gap-1.5" onClick={() => setPreviewTemplate(temp)}>
                    <Eye size={12} /> Preview
                  </button>
                  <button className="btn btn-primary btn-sm py-1.5 px-3 border-0 d-flex align-items-center gap-1.5" onClick={() => handleEdit(temp)}>
                    <Edit2 size={12} /> Edit Template
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-5 text-muted small w-100">
            <AlertCircle size={28} className="text-muted mb-2 d-block mx-auto" />
            No notification templates defined in the system.
          </div>
        )}
      </div>

      {/* EDIT TEMPLATE MODAL */}
      {selectedTemplate && (
        <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0, 0, 0, 0.4)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2"><Mail size={20} className="text-primary" /> Modify Notification Template</h5>
                <button type="button" className="btn-close" onClick={() => setSelectedTemplate(null)}></button>
              </div>
              <form onSubmit={handleSave}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small text-muted">Template Name Key</label>
                    <input type="text" className="form-control bg-light font-monospace text-uppercase" disabled value={selectedTemplate.name} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Email Subject Title</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required 
                      value={subject} 
                      onChange={(e) => setSubject(e.target.value)} 
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Body Template Content</label>
                    <textarea 
                      rows="6"
                      className="form-control font-monospace small" 
                      required 
                      value={bodyTemplate} 
                      onChange={(e) => setBodyTemplate(e.target.value)} 
                    />
                    <div className="form-text small text-muted">
                      You can include placeholders: <code>{`{employee_name}`}</code>, <code>{`{approver_name}`}</code>, <code>{`{claim_id}`}</code>, <code>{`{amount}`}</code>, <code>{`{description}`}</code>, <code>{`{comments}`}</code>
                    </div>
                  </div>
                  <div className="form-check form-switch">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="templateActiveSwitch" 
                      checked={isEnabled} 
                      onChange={(e) => setIsEnabled(e.target.checked)} 
                    />
                    <label className="form-check-label small text-muted" htmlFor="templateActiveSwitch">Notification template is active</label>
                  </div>
                </div>
                <div className="modal-footer border-0 p-3 bg-light">
                  <button type="button" className="btn btn-secondary py-2 border-0 bg-transparent text-dark" onClick={() => setSelectedTemplate(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary py-2 px-4 border-0">Save Template</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW TEMPLATE MODAL */}
      {previewTemplate && (
        <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0, 0, 0, 0.4)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2"><Eye size={20} className="text-primary" /> Template Preview Rendering</h5>
                <button type="button" className="btn-close" onClick={() => setPreviewTemplate(null)}></button>
              </div>
              <div className="modal-body p-4">
                <div className="border rounded-3 p-3 bg-light font-monospace small">
                  <div className="border-bottom pb-2 mb-2">
                    <strong>Subject:</strong> {previewTemplate.subject.replace('{claim_id}', '1042')}
                  </div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>
                    {getPreviewBody(previewTemplate.body_template)}
                  </div>
                </div>
              </div>
              <div className="modal-footer border-0 p-3 bg-light">
                <button type="button" className="btn btn-primary w-100 py-2 border-0" onClick={() => setPreviewTemplate(null)}>Close Preview</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminNotifications;
