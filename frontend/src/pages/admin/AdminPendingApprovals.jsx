import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import { UserCheck, UserX, Clock, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';

const AdminPendingApprovals = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchPending = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getPendingUsers();
      setUsers(data);
    } catch (err) {
      setError('Failed to fetch pending registration queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleApprove = async (userId, email) => {
    setError('');
    setInfo('');
    try {
      await adminApi.approveUser(userId);
      setInfo(`User ${email} has been approved successfully.`);
      fetchPending();
    } catch (err) {
      setError(`Failed to approve user: ${err.response?.data?.detail || err.message}`);
    }
  };

  const handleReject = async (userId, email) => {
    setError('');
    setInfo('');
    try {
      await adminApi.rejectUser(userId);
      setInfo(`User ${email} has been rejected.`);
      fetchPending();
    } catch (err) {
      setError(`Failed to reject user: ${err.response?.data?.detail || err.message}`);
    }
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">Employee Registration Approvals</h4>
          <p className="text-muted small mb-0">Verify employee signups and assign active access tokens to log into the application</p>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}
      {info && <div className="alert alert-info py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#EBF5FF', color: '#1E429F' }}>{info}</div>}

      <div className="card border-0 shadow-sm bg-white" style={{ borderRadius: '16px', overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table align-middle table-hover mb-0">
            <thead>
              <tr className="text-muted small bg-light" style={{ borderBottom: '1px solid var(--border-color)' }}>
                <th className="px-4 py-3">Full Name</th>
                <th className="py-3">Email Address</th>
                <th className="py-3">Role Default</th>
                <th className="py-3">Signup Timestamp</th>
                <th className="px-4 py-3 text-center">Approvals Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td className="px-4 py-3.5"><div className="skeleton skeleton-text" style={{ width: '80%', height: '14px' }}></div></td>
                    <td className="py-3.5"><div className="skeleton skeleton-text" style={{ width: '90%', height: '12px' }}></div></td>
                    <td className="py-3.5"><div className="skeleton skeleton-text" style={{ width: '50%', height: '14px', borderRadius: '10px' }}></div></td>
                    <td className="py-3.5 text-muted small"><div className="skeleton skeleton-text" style={{ width: '60%', height: '12px' }}></div></td>
                    <td className="px-4 py-3.5 text-center"><div className="skeleton skeleton-text" style={{ width: '70%', height: '16px', margin: '0 auto' }}></div></td>
                  </tr>
                ))
              ) : users.length > 0 ? (
                (() => {
                  const totalPages = Math.ceil(users.length / itemsPerPage);
                  const paginatedUsers = users.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
                  return paginatedUsers.map(u => (
                    <tr key={u.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td className="px-4 py-3.5 fw-bold text-dark">{u.full_name}</td>
                      <td className="py-3.5 text-muted small">{u.email}</td>
                      <td className="py-3.5">
                        <span className="badge bg-primary px-2.5 py-1 text-uppercase" style={{ fontSize: '0.75rem' }}>{u.role}</span>
                      </td>
                      <td className="py-3.5 text-muted small">
                        <span className="d-flex align-items-center gap-1"><Clock size={14} /> {new Date(u.created_at).toLocaleString()}</span>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <div className="d-flex justify-content-center gap-2">
                          <button 
                            className="btn btn-sm btn-success py-1.5 px-3 d-flex align-items-center gap-1 border-0" 
                            onClick={() => handleApprove(u.id, u.email)}
                          >
                            <UserCheck size={14} /> Approve Access
                          </button>
                          <button 
                            className="btn btn-sm btn-outline-danger py-1.5 px-3 d-flex align-items-center gap-1"
                            onClick={() => handleReject(u.id, u.email)}
                          >
                            <UserX size={14} /> Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ));
                })()
              ) : (
                <tr>
                  <td colSpan="5" className="text-center py-5 text-muted small">
                    <AlertCircle size={28} className="text-muted mb-2 d-block mx-auto" />
                    No pending registration approvals in queue.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Footer */}
        {!loading && users.length > itemsPerPage && (
          <div className="d-flex justify-content-between align-items-center px-4 py-3 border-top bg-light" style={{ borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px' }}>
            <span className="text-muted small">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, users.length)} of {users.length} entries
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
                disabled={currentPage === Math.ceil(users.length / itemsPerPage)}
                onClick={() => setCurrentPage(prev => prev + 1)}
                style={{ borderRadius: '8px' }}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPendingApprovals;
