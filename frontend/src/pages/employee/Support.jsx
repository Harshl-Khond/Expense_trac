import React, { useState, useEffect } from 'react';
import apiClient from '../../api/apiClient';
import { HelpCircle, MessageSquare, Send, Plus, CheckCircle, Clock, X, ChevronDown, ChevronUp } from 'lucide-react';

const Support = () => {
  const [activeTab, setActiveTab] = useState('tickets');
  const [tickets, setTickets] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  
  // Modal / Thread State
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');

  // Statuses
  const [ticketSuccess, setTicketSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // FAQ accordion state
  const [openFaq, setOpenFaq] = useState(null);

  const faqs = [
    {
      q: "What is the policy for meal reimbursements?",
      a: "As per corporate policy, meals are reimbursed up to a maximum limit of ₹1000 per claim. Submissions exceeding this limit require manager approval and will trigger a warning banner on the form."
    },
    {
      q: "How long does it take for advance funds to be approved?",
      a: "Advance fund requests are usually processed and approved by your designated Manager within 24 to 48 hours. Once approved, the Finance team executes the disbursement within 1 business day."
    },
    {
      q: "Are passbook/identity scans allowed for profile verification?",
      a: "No. Under HRMS compliance guidelines, uploading files like Passbooks, PAN cards, or Aadhaar is strictly restricted. You must input your Bank credentials textually in the Profile tab."
    },
    {
      q: "How do I settle an outstanding cash advance?",
      a: "Once your travel or event is complete, select the respective advance request on the 'Advance Funds' page and click 'Settle'. You will be guided to link your expense line-items and submit a settlement claim."
    }
  ];

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const res = await apiClient.get('/tickets/my');
      setTickets(res.data);
    } catch (err) {
      console.error("Failed to fetch support tickets", err);
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setTicketSuccess(false);
    setErrorMsg('');
    try {
      await apiClient.post('/tickets/', { title, description });
      setTicketSuccess(true);
      setTitle('');
      setDescription('');
      fetchTickets();
      setTimeout(() => setTicketSuccess(false), 3000);
    } catch (err) {
      setErrorMsg("Failed to create support ticket. Please check inputs.");
    }
  };

  const handleOpenTicketThread = async (ticket) => {
    setSelectedTicket(ticket);
    try {
      const res = await apiClient.get(`/tickets/${ticket.id}/comments`);
      setComments(res.data);
    } catch (err) {
      console.error("Failed to load comments", err);
    }
  };

  const handleSendComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await apiClient.post(`/tickets/${selectedTicket.id}/comments?comment_text=${encodeURIComponent(newComment)}`);
      setComments([...comments, res.data]);
      setNewComment('');
    } catch (err) {
      console.error("Failed to post comment", err);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'OPEN': return <span className="badge bg-primary d-flex align-items-center gap-1"><Clock size={12} /> Open</span>;
      case 'RESOLVED': return <span className="badge bg-success d-flex align-items-center gap-1"><CheckCircle size={12} /> Resolved</span>;
      default: return <span className="badge bg-secondary d-flex align-items-center gap-1">Closed</span>;
    }
  };

  return (
    <div className="container-fluid py-4">
      <div className="row">
        <div className="col-12 col-lg-8">
          <div className="card kpi-card p-4">
            <div className="nav nav-pills mb-4 gap-2 border-bottom pb-3">
              <button 
                onClick={() => setActiveTab('tickets')}
                className={`btn btn-sm ${activeTab === 'tickets' ? 'btn-primary' : 'btn-outline-secondary'}`}
                style={{ borderRadius: '8px' }}
              >
                <MessageSquare size={16} className="me-2" />
                My Support Tickets
              </button>
              <button 
                onClick={() => setActiveTab('raise')}
                className={`btn btn-sm ${activeTab === 'raise' ? 'btn-primary' : 'btn-outline-secondary'}`}
                style={{ borderRadius: '8px' }}
              >
                <Plus size={16} className="me-2" />
                Raise a Ticket
              </button>
              <button 
                onClick={() => setActiveTab('faq')}
                className={`btn btn-sm ${activeTab === 'faq' ? 'btn-primary' : 'btn-outline-secondary'}`}
                style={{ borderRadius: '8px' }}
              >
                <HelpCircle size={16} className="me-2" />
                Corporate FAQs
              </button>
            </div>

            {ticketSuccess && (
              <div className="alert alert-success d-flex align-items-center gap-2 mb-4">
                <CheckCircle size={18} />
                <div>Support ticket raised successfully! Our support agents will contact you shortly.</div>
              </div>
            )}

            {errorMsg && (
              <div className="alert alert-danger mb-4">
                {errorMsg}
              </div>
            )}

            {activeTab === 'tickets' && (
              <div>
                <h5 className="mb-4">Ticket History</h5>
                {tickets.length === 0 ? (
                  <div className="text-center py-5 text-muted">
                    <MessageSquare size={40} className="mb-3 text-secondary" />
                    <p>No support tickets raised yet.</p>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover align-middle">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Subject</th>
                          <th>Status</th>
                          <th>Created At</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tickets.map(ticket => (
                          <tr key={ticket.id}>
                            <td>#{ticket.id}</td>
                            <td>
                              <div className="fw-semibold">{ticket.title}</div>
                              <div className="small text-muted text-truncate" style={{ maxWidth: '300px' }}>{ticket.description}</div>
                            </td>
                            <td>{getStatusBadge(ticket.status)}</td>
                            <td>{new Date(ticket.created_at).toLocaleDateString()}</td>
                            <td>
                              <button 
                                className="btn btn-sm btn-outline-secondary"
                                onClick={() => handleOpenTicketThread(ticket)}
                                style={{ borderRadius: '6px' }}
                              >
                                View Chat
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'raise' && (
              <form onSubmit={handleCreateTicket}>
                <h5 className="mb-4">Raise a Help Ticket</h5>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-muted">Ticket Subject</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Issue with Meal limit validation error"
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-muted">Describe your issue in detail</label>
                  <textarea 
                    className="form-control" 
                    rows="5"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Explain the technical issue or policy dispute..."
                    required
                  ></textarea>
                </div>
                <button type="submit" className="btn btn-primary">Submit Ticket</button>
              </form>
            )}

            {activeTab === 'faq' && (
              <div>
                <h5 className="mb-4">Corporate Expense Policies FAQ</h5>
                <div className="d-flex flex-column gap-3">
                  {faqs.map((faq, idx) => (
                    <div key={idx} className="border rounded p-3 bg-light transition-all">
                      <div 
                        className="d-flex align-items-center justify-content-between cursor-pointer fw-semibold text-dark"
                        onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                        style={{ cursor: 'pointer' }}
                      >
                        <span>{faq.q}</span>
                        {openFaq === idx ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                      {openFaq === idx && (
                        <div className="mt-3 text-muted small border-top pt-2">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Chat Drawer/Modal on right when ticket is clicked */}
        {selectedTicket && (
          <div className="col-12 col-lg-4">
            <div className="card kpi-card p-4 d-flex flex-column" style={{ height: '500px' }}>
              <div className="d-flex align-items-center justify-content-between border-bottom pb-2 mb-3">
                <div>
                  <h6 className="mb-1 fw-bold text-dark">Ticket #{selectedTicket.id} Chat</h6>
                  <p className="small text-muted mb-0 text-truncate" style={{ maxWidth: '180px' }}>{selectedTicket.title}</p>
                </div>
                <button 
                  className="btn btn-sm btn-link text-secondary p-0"
                  onClick={() => setSelectedTicket(null)}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Chat Thread */}
              <div className="flex-grow-1 overflow-auto mb-3 pe-1" style={{ maxHeight: '320px' }}>
                <div className="mb-3 p-2 rounded bg-light border">
                  <span className="small text-muted">Original Request:</span>
                  <p className="small mb-0 text-dark">{selectedTicket.description}</p>
                </div>
                
                {comments.map((comm, idx) => {
                  const isSystem = comm.user_name === "System";
                  return (
                    <div key={idx} className={`mb-3 ${isSystem ? 'text-center' : ''}`}>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="small fw-semibold text-dark" style={{ fontSize: '0.8rem' }}>{comm.user_name}</span>
                        <span className="small text-muted" style={{ fontSize: '0.7rem' }}>{new Date(comm.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      </div>
                      <div className={`p-2.5 rounded text-dark small ${isSystem ? 'bg-warning-soft border border-warning' : 'bg-light border'}`}>
                        {comm.comment_text}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Reply box */}
              {selectedTicket.status !== 'CLOSED' ? (
                <form onSubmit={handleSendComment} className="d-flex gap-2 border-top pt-3 mt-auto">
                  <input 
                    type="text" 
                    className="form-control form-control-sm flex-grow-1"
                    placeholder="Type reply..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />
                  <button type="submit" className="btn btn-sm btn-primary d-flex align-items-center justify-content-center p-2">
                    <Send size={16} />
                  </button>
                </form>
              ) : (
                <div className="text-center text-muted small py-2 bg-light rounded border">
                  This ticket is closed. Reply is locked.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Support;
