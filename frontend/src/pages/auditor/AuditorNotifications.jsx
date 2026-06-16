import React, { useEffect, useState } from 'react';
import apiClient from '../../api/apiClient';
import { Bell, BellOff, Check, Trash2, RefreshCw, Filter, AlertCircle } from 'lucide-react';

const AuditorNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterState, setFilterState] = useState('ALL'); // ALL, UNREAD, READ

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/notifications/my');
      setNotifications(res.data);
      setFiltered(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to load compliance notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    if (filterState === 'ALL') {
      setFiltered(notifications);
    } else if (filterState === 'UNREAD') {
      setFiltered(notifications.filter(n => !n.is_read));
    } else {
      setFiltered(notifications.filter(n => n.is_read));
    }
  }, [filterState, notifications]);

  const markRead = async (id) => {
    try {
      await apiClient.post(`/notifications/${id}/read`);
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const markAllRead = async () => {
    try {
      await apiClient.post('/notifications/read-all');
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const deleteNotif = async (id) => {
    try {
      await apiClient.delete(`/notifications/${id}`);
      setNotifications(notifications.filter(n => n.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1 text-primary">Compliance Alerts & Notifications</h4>
          <p className="text-muted small mb-0">System warnings regarding policy exceptions and settlement deadlines</p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button className="btn btn-sm btn-outline-primary d-flex align-items-center gap-2" onClick={markAllRead} disabled={notifications.every(n => n.is_read)}>
            <Check size={16} /> Mark All Read
          </button>
          <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2" onClick={fetchNotifications}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="row g-4">
        {/* Left Side: Filter state */}
        <div className="col-12 col-md-3">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2"><Filter size={16} /> Filter Alerts</h6>
            <div className="nav flex-column gap-2">
              <button 
                className={`btn text-start py-2.5 rounded-3 d-flex align-items-center justify-content-between ${filterState === 'ALL' ? 'btn-primary' : 'btn-outline-secondary border-0 bg-transparent text-muted'}`}
                onClick={() => setFilterState('ALL')}
              >
                <span>All Alerts</span>
                <span className="badge bg-secondary text-white rounded-pill px-2 py-0.5 small">{notifications.length}</span>
              </button>
              <button 
                className={`btn text-start py-2.5 rounded-3 d-flex align-items-center justify-content-between ${filterState === 'UNREAD' ? 'btn-primary' : 'btn-outline-secondary border-0 bg-transparent text-muted'}`}
                onClick={() => setFilterState('UNREAD')}
              >
                <span>Unread</span>
                <span className="badge bg-danger text-white rounded-pill px-2 py-0.5 small">{notifications.filter(n => !n.is_read).length}</span>
              </button>
              <button 
                className={`btn text-start py-2.5 rounded-3 d-flex align-items-center justify-content-between ${filterState === 'READ' ? 'btn-primary' : 'btn-outline-secondary border-0 bg-transparent text-muted'}`}
                onClick={() => setFilterState('READ')}
              >
                <span>Read Logs</span>
                <span className="badge bg-secondary text-white rounded-pill px-2 py-0.5 small">{notifications.filter(n => n.is_read).length}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Alerts list */}
        <div className="col-12 col-md-9">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status"></div>
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-5 border border-dashed rounded-3">
                <BellOff className="text-muted mb-2" size={36} />
                <h6 className="fw-bold">No Alerts Logged</h6>
                <p className="text-muted small">All compliance alerts are read or clear.</p>
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {filtered.map((item) => (
                  <div 
                    key={item.id} 
                    className={`p-3 rounded-4 border transition-all hover-shadow d-flex align-items-start justify-content-between gap-3 ${
                      !item.is_read ? 'bg-light border-primary border-2' : 'bg-white border-secondary'
                    }`}
                  >
                    <div className="d-flex align-items-start gap-3">
                      <div className={`p-2 rounded-circle mt-1 d-flex align-items-center justify-content-center ${!item.is_read ? 'bg-danger text-white' : 'bg-light text-muted'}`} style={{ width: '40px', height: '40px' }}>
                        <Bell size={18} />
                      </div>
                      <div>
                        <div className="d-flex align-items-center gap-2 mb-1">
                          <span className="small text-muted">{new Date(item.created_at).toLocaleString()}</span>
                          {!item.is_read && <span className="badge bg-danger rounded-pill px-2 py-0.5" style={{ fontSize: '0.6rem' }}>NEW</span>}
                        </div>
                        <p className={`mb-0 ${!item.is_read ? 'fw-semibold text-dark' : 'text-muted'}`}>{item.message}</p>
                      </div>
                    </div>
                    
                    <div className="d-flex align-items-center gap-1">
                      {!item.is_read && (
                        <button 
                          className="btn btn-sm btn-outline-success p-2 border-0" 
                          onClick={() => markRead(item.id)}
                          title="Mark read"
                        >
                          <Check size={16} />
                        </button>
                      )}
                      <button 
                        className="btn btn-sm btn-outline-danger p-2 border-0" 
                        onClick={() => deleteNotif(item.id)}
                        title="Delete notification"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditorNotifications;
