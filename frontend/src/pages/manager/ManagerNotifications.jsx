import React, { useState, useEffect } from 'react';
import apiClient from '../../api/apiClient';
import { Bell, BellOff, Check, CheckCheck, Trash2, Clock } from 'lucide-react';

const ManagerNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all'); // all, unread
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, [filter]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const endpoint = filter === 'unread' ? '/notifications/unread' : '/notifications/my';
      const res = await apiClient.get(endpoint);
      setNotifications(res.data);
    } catch (err) {
      console.error("Failed to load notifications", err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await apiClient.post(`/notifications/${id}/read`);
      fetchNotifications();
    } catch (err) {
      console.error("Failed to mark notification as read", err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiClient.post('/notifications/read-all');
      fetchNotifications();
    } catch (err) {
      console.error("Failed to mark all as read", err);
    }
  };

  const handleDeleteNotification = async (id) => {
    try {
      await apiClient.delete(`/notifications/${id}`);
      fetchNotifications();
    } catch (err) {
      console.error("Failed to delete notification", err);
    }
  };

  return (
    <div className="container-fluid py-4 animate-fade-in">
      <div className="row justify-content-center">
        <div className="col-12 col-xl-8">
          <div className="card border-0 shadow-sm p-4 bg-white rounded-3" style={{ border: '1px solid var(--border-color)' }}>
            <div className="d-flex flex-wrap align-items-center justify-content-between border-bottom pb-3 mb-4 gap-3">
              <div className="d-flex align-items-center gap-2">
                <Bell size={24} className="text-warning" />
                <h5 className="mb-0 fw-bold text-dark">Manager Notification Center</h5>
              </div>
              <div className="d-flex gap-2">
                <button 
                  onClick={() => setFilter('all')}
                  className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-outline-secondary'}`}
                  style={{ borderRadius: '8px' }}
                >
                  All
                </button>
                <button 
                  onClick={() => setFilter('unread')}
                  className={`btn btn-sm ${filter === 'unread' ? 'btn-primary' : 'btn-outline-secondary'}`}
                  style={{ borderRadius: '8px' }}
                >
                  Unread
                </button>
                {notifications.some(n => !n.is_read) && (
                  <button 
                    onClick={handleMarkAllRead}
                    className="btn btn-sm btn-outline-success d-flex align-items-center gap-1"
                    style={{ borderRadius: '8px' }}
                  >
                    <CheckCheck size={16} /> Mark All Read
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading notifications...</span>
                </div>
              </div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <BellOff size={48} className="mb-3 text-secondary" />
                <p className="mb-0 small">No notifications found.</p>
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {notifications.map(notif => (
                  <div 
                    key={notif.id} 
                    className={`p-3 rounded border d-flex justify-content-between align-items-start gap-3 transition-all ${
                      notif.is_read ? 'bg-light border-light' : 'bg-white border-warning-subtle shadow-sm'
                    }`}
                    style={{
                      borderLeft: notif.is_read ? '3px solid #ccc' : '3px solid var(--bs-warning)'
                    }}
                  >
                    <div className="flex-grow-1">
                      <p className={`mb-1 small text-dark ${!notif.is_read ? 'fw-semibold' : ''}`}>
                        {notif.message}
                      </p>
                      <div className="d-flex align-items-center gap-1 text-muted small" style={{ fontSize: '0.75rem' }}>
                        <Clock size={12} />
                        <span>{new Date(notif.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="d-flex gap-1">
                      {!notif.is_read && (
                        <button 
                          className="btn btn-sm btn-outline-success p-1"
                          onClick={() => handleMarkAsRead(notif.id)}
                          title="Mark as Read"
                          style={{ borderRadius: '6px' }}
                        >
                          <Check size={16} />
                        </button>
                      )}
                      <button 
                        className="btn btn-sm btn-outline-danger p-1"
                        onClick={() => handleDeleteNotification(notif.id)}
                        title="Delete Notification"
                        style={{ borderRadius: '6px' }}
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

export default ManagerNotifications;
