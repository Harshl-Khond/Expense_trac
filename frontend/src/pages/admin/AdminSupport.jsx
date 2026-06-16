import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import { HelpCircle, User, Check, X, ShieldAlert, ArrowUpRight, Clock, AlertCircle } from 'lucide-react';

const AdminSupport = () => {
  const [tickets, setTickets] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const ticketsData = await adminApi.listTickets();
      // Load all potential assignees (Admins, Managers, Finance specialists)
      const usersData = await adminApi.listUsers();
      const staffMembers = usersData.filter(u => ['ADMIN', 'MANAGER', 'FINANCE'].includes(u.role) && u.is_active);
      
      setTickets(ticketsData);
      setStaff(staffMembers);
    } catch (err) {
      setError('Failed to fetch support tickets registry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAssign = async (ticketId, assigneeId) => {
    setError('');
    setInfo('');
    try {
      await adminApi.assignTicket(ticketId, assigneeId ? parseInt(assigneeId) : null);
      setInfo(`Ticket assigned successfully.`);
      fetchData();
    } catch (err) {
      setError('Failed to reassign support ticket.');
    }
  };

  const handleEscalate = async (ticketId, priority) => {
    setError('');
    setInfo('');
    try {
      await adminApi.escalateTicket(ticketId, priority);
      setInfo(`Ticket priority level escalated to ${priority}.`);
      fetchData();
    } catch (err) {
      setError('Failed to escalate ticket.');
    }
  };

  const handleClose = async (ticketId) => {
    setError('');
    setInfo('');
    try {
      await adminApi.closeTicket(ticketId);
      setInfo('Ticket closed successfully.');
      fetchData();
    } catch (err) {
      setError('Failed to close ticket.');
    }
  };

  const getPriorityBadgeColor = (prio) => {
    switch (prio) {
      case 'HIGH': return 'bg-danger text-white';
      case 'MEDIUM': return 'bg-warning text-dark';
      default: return 'bg-success text-white';
    }
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">Help Desk Support Tickets</h4>
          <p className="text-muted small mb-0">Resolve employee queries, assign troubleshooting agents, escalate priorities, and log closure records</p>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}
      {info && <div className="alert alert-info py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#EBF5FF', color: '#1E429F' }}>{info}</div>}

      <div className="card border-0 shadow-sm bg-white" style={{ borderRadius: '16px', overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table align-middle table-hover mb-0">
            <thead>
              <tr className="text-muted small bg-light" style={{ borderBottom: '1px solid var(--border-color)' }}>
                <th className="px-4 py-3">Ticket ID</th>
                <th className="py-3">Employee</th>
                <th className="py-3">Subject / Query</th>
                <th className="py-3 text-center">Status</th>
                <th className="py-3 text-center">Priority</th>
                <th className="py-3">Assigned To</th>
                <th className="px-4 py-3 text-end">Action controls</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-5">
                    <div className="spinner-border text-primary spinner-border-sm" role="status"></div>
                  </td>
                </tr>
              ) : tickets.length > 0 ? (
                tickets.map(t => (
                  <tr key={t.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td className="px-4 py-3.5 fw-bold text-dark font-monospace">
                      <div className="d-flex align-items-center gap-2">
                        <HelpCircle size={16} className="text-primary" />
                        <code>#{t.id}</code>
                      </div>
                    </td>
                    <td className="py-3.5">
                      <div className="fw-bold text-dark" style={{ fontSize: '0.85rem' }}>{t.employee_name}</div>
                      <span className="text-muted small" style={{ fontSize: '0.75rem' }}><Clock size={12} /> {new Date(t.created_at).toLocaleDateString()}</span>
                    </td>
                    <td className="py-3.5" style={{ maxWidth: '300px' }}>
                      <div className="fw-bold text-dark text-truncate" style={{ fontSize: '0.85rem' }}>{t.title}</div>
                      <div className="text-muted small text-truncate" style={{ fontSize: '0.75rem' }} title={t.description}>{t.description}</div>
                    </td>
                    <td className="py-3.5 text-center">
                      <span className={`badge px-2.5 py-1 rounded-pill ${
                        t.status === 'CLOSED' ? 'bg-success' : 'bg-warning'
                      }`} style={{ fontSize: '0.75rem' }}>{t.status}</span>
                    </td>
                    <td className="py-3.5 text-center">
                      <span className={`badge px-2.5 py-1 ${getPriorityBadgeColor(t.priority)}`} style={{ fontSize: '0.75rem' }}>
                        {t.priority || 'LOW'}
                      </span>
                    </td>
                    <td className="py-3.5">
                      {t.status === 'CLOSED' ? (
                        <span className="text-muted small">{t.assigned_to_name}</span>
                      ) : (
                        <select 
                          className="form-select form-select-sm border py-1"
                          style={{ maxWidth: '180px', fontSize: '0.8rem', borderRadius: '6px' }}
                          value={t.assigned_to_id || ''}
                          onChange={(e) => handleAssign(t.id, e.target.value)}
                        >
                          <option value="">Unassigned</option>
                          {staff.map(s => <option key={s.id} value={s.id}>{s.full_name} ({s.role})</option>)}
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-end">
                      <div className="d-flex justify-content-end gap-1.5">
                        {t.status !== 'CLOSED' && (
                          <>
                            <select 
                              className="form-select form-select-sm border py-1 me-1"
                              style={{ maxWidth: '110px', fontSize: '0.8rem', borderRadius: '6px' }}
                              value={t.priority || 'LOW'}
                              onChange={(e) => handleEscalate(t.id, e.target.value)}
                            >
                              <option value="LOW">Low</option>
                              <option value="MEDIUM">Medium</option>
                              <option value="HIGH">High</option>
                            </select>
                            <button 
                              className="btn btn-sm btn-outline-success py-1 px-2.5 d-flex align-items-center gap-1"
                              onClick={() => handleClose(t.id)}
                            >
                              <Check size={14} /> Close Ticket
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="text-center py-5 text-muted small">
                    <AlertCircle size={28} className="text-muted mb-2 d-block mx-auto" />
                    No employee support tickets registered.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminSupport;
