import React, { useEffect, useState } from 'react';
import financeApi from '../../api/financeApi';
import reportApi from '../../api/reportApi';
import apiClient from '../../api/apiClient';
import { 
  HelpCircle, RefreshCw, MessageSquare, Send, Calendar, Check, X
} from 'lucide-react';

const FinanceClarifications = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Comment Thread Modal
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchItems = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await financeApi.getClarifications();
      setItems(data || []);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch clarification requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleOpenThread = async (item) => {
    setSelectedItem(item);
    setNewComment('');
    setComments([]);
    setShowModal(true);
    setCommentsLoading(true);
    try {
      // Map frontend type to backend type
      const refType = item.type === 'EXPENSE' ? 'EXPENSE' : 'ADVANCE';
      const res = await apiClient.get(`/approvals/comments/${refType}/${item.id}`);
      setComments(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setCommentsLoading(false);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmitLoading(true);
    try {
      const refType = selectedItem.type === 'EXPENSE' ? 'EXPENSE' : 'ADVANCE';
      await apiClient.post(
        `/approvals/comments/${refType}/${selectedItem.id}?comment_text=${encodeURIComponent(newComment)}`
      );
      setNewComment('');
      // Reload comments
      const res = await apiClient.get(`/approvals/comments/${refType}/${selectedItem.id}`);
      setComments(res.data || []);
    } catch (err) {
      console.error(err);
      setError('Failed to post comment.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleResolveAction = async (decision) => {
    setError('');
    setSuccess('');
    try {
      const payload = {
        request_id: selectedItem.id,
        request_type: selectedItem.type,
        action: decision,
        remarks: 'Clarification resolved and request processed.'
      };
      
      const endpoint = selectedItem.type === 'EXPENSE' ? 'reimbursements' : 'advances';
      await financeApi.processVerificationAction(endpoint, selectedItem.id, payload);
      setSuccess(`Clarification resolved: Request #${selectedItem.id} has been ${decision.toLowerCase()}.`);
      setShowModal(false);
      fetchItems();
    } catch (err) {
      console.error(err);
      setError('Failed to resolve clarification.');
    }
  };

  return (
    <div className="container-fluid py-2">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Clarification Center</h4>
          <p className="text-muted small mb-0">Review requests marked for clarification and track conversations with employees.</p>
        </div>
        <button 
          className="btn btn-outline-success btn-sm d-flex align-items-center gap-2"
          onClick={fetchItems}
          style={{ borderColor: '#059669', color: '#059669', borderRadius: '8px' }}
        >
          <RefreshCw size={14} /> Refresh Threads
        </button>
      </div>

      {error && <div className="alert alert-danger shadow-sm border-0 py-2 px-3 mb-3">{error}</div>}
      {success && <div className="alert alert-success shadow-sm border-0 py-2 px-3 mb-3">{success}</div>}

      {/* Verification Ledger Table */}
      <div className="card border-0 shadow-sm p-4 rounded-4 bg-white">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status" style={{ color: '#059669' }}></div>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <MessageSquare size={48} className="mb-3 d-block mx-auto text-muted" />
            No active queries awaiting clarification.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle table-hover mb-0">
              <thead>
                <tr className="text-muted small">
                  <th>ID</th>
                  <th>Employee</th>
                  <th>Request Type</th>
                  <th>Date Raised</th>
                  <th className="text-end">Amount</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={`${item.type}-${item.id}`}>
                    <td className="fw-bold">#{item.id}</td>
                    <td className="fw-semibold text-dark">{item.employee_name}</td>
                    <td>{item.type}</td>
                    <td>{new Date(item.date).toLocaleDateString()}</td>
                    <td className="text-end fw-bold text-dark">₹{parseFloat(item.amount).toLocaleString('en-IN')}</td>
                    <td>
                      <span className="badge bg-warning text-dark px-2.5 py-1">
                        Awaiting Response
                      </span>
                    </td>
                    <td className="text-end">
                      <button
                        className="btn btn-sm btn-outline-success d-flex align-items-center gap-1.5 ms-auto"
                        onClick={() => handleOpenThread(item)}
                      >
                        <MessageSquare size={14} /> View Thread
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Discussion Thread Modal */}
      {showModal && selectedItem && (
        <div className="modal show d-block animate-fade-in" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2">
                  <HelpCircle size={20} className="text-success" style={{ color: '#059669' }} />
                  Clarification Query Thread - #{selectedItem.id}
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>

              <div className="modal-body p-4 overflow-auto" style={{ maxHeight: '450px' }}>
                <div className="p-3 bg-light border rounded-3 mb-4">
                  <div className="row">
                    <div className="col-4"><strong>Type:</strong> {selectedItem.type}</div>
                    <div className="col-4"><strong>Employee:</strong> {selectedItem.employee_name}</div>
                    <div className="col-4"><strong>Amount:</strong> ₹{selectedItem.amount.toLocaleString('en-IN')}</div>
                  </div>
                </div>

                {/* Comments Thread */}
                <h6 className="fw-bold text-dark mb-3">Conversation Log</h6>
                {commentsLoading ? (
                  <div className="text-muted small py-3">Loading comments...</div>
                ) : (
                  <div className="d-flex flex-column gap-3 mb-4">
                    {comments.map((c) => {
                      const isFinance = c.comment_text.startsWith("CLARIFICATION REQUEST:");
                      const isEmployee = c.comment_text.startsWith("CLARIFICATION RESPONSE:");
                      
                      return (
                        <div 
                          key={c.id} 
                          className={`p-3 rounded-3 border ${
                            isFinance ? 'bg-success-soft border-success align-self-end w-75' : 
                            isEmployee ? 'bg-light border-secondary align-self-start w-75' : 'bg-light align-self-start w-100'
                          }`}
                          style={isFinance ? { backgroundColor: 'rgba(5,150,105,0.05)', borderColor: '#059669' } : {}}
                        >
                          <div className="d-flex justify-content-between align-items-center mb-1.5">
                            <span className="fw-bold small text-dark">{c.user_name}</span>
                            <span className="text-muted small" style={{ fontSize: '0.7rem' }}>
                              {new Date(c.created_at).toLocaleString()}
                            </span>
                          </div>
                          <div className="text-dark small">{c.comment_text}</div>
                        </div>
                      );
                    })}
                    {comments.length === 0 && (
                      <div className="text-center text-muted py-3 small">No conversation records logged.</div>
                    )}
                  </div>
                )}

                {/* Reply Form */}
                <form onSubmit={handlePostComment} className="d-flex gap-2">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Type follow-up query..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-success border-0 shadow-sm" style={{ backgroundColor: '#059669' }} disabled={submitLoading}>
                    <Send size={16} />
                  </button>
                </form>
              </div>

              {/* Actions footer */}
              <div className="modal-footer border-0 bg-light d-flex justify-content-between">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Close Thread</button>
                <div className="d-flex gap-2">
                  <button 
                    type="button" 
                    className="btn btn-success border-0 shadow-sm d-flex align-items-center gap-1"
                    style={{ backgroundColor: '#059669' }}
                    onClick={() => handleResolveAction('APPROVED')}
                  >
                    <Check size={14} /> Clear & Approve
                  </button>
                  <button 
                    type="button" 
                    className="btn btn-danger border-0 shadow-sm d-flex align-items-center gap-1"
                    onClick={() => handleResolveAction('REJECTED')}
                  >
                    <X size={14} /> Reject Claim
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default FinanceClarifications;
