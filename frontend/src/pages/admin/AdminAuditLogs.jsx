import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import { Search, Clock, Shield, User, Filter, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';

const AdminAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filtering states
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('ALL');
  
  // Pagination states
  const [page, setPage] = useState(1);
  const limit = 20;

  const fetchLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listAuditLogs({
        search: searchQuery,
        module: moduleFilter === 'ALL' ? null : moduleFilter,
        skip: (page - 1) * limit,
        limit
      });
      setLogs(data);
    } catch (err) {
      setError('Failed to fetch system audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [moduleFilter, page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const getModuleBadgeColor = (mod) => {
    switch (mod) {
      case 'AUTH': return 'bg-danger text-white';
      case 'USER': return 'bg-info text-dark';
      case 'CLAIM': return 'bg-primary text-white';
      case 'FINANCE': return 'bg-success text-white';
      case 'ADMIN': return 'bg-dark text-white';
      default: return 'bg-secondary text-white';
    }
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">System Audit Trail Logs</h4>
          <p className="text-muted small mb-0">Verify system actions, login activities, role assignments, and workflow adjustments chronologically</p>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}

      {/* Filter and Search Bar */}
      <div className="card border-0 shadow-sm p-3 bg-white mb-4" style={{ borderRadius: '12px' }}>
        <form onSubmit={handleSearch} className="row g-3 align-items-center">
          <div className="col-12 col-md-6">
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0"><Search size={18} className="text-muted" /></span>
              <input 
                type="text" 
                className="form-control border-start-0" 
                placeholder="Search logs by action, IP address..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <select className="form-select" value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }}>
              <option value="ALL">All Modules</option>
              <option value="AUTH">Authentication (AUTH)</option>
              <option value="USER">User profiles (USER)</option>
              <option value="CLAIM">Expense claims (CLAIM)</option>
              <option value="FINANCE">Finance operations (FINANCE)</option>
              <option value="ADMIN">Administration (ADMIN)</option>
            </select>
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <button type="submit" className="btn btn-outline-secondary w-100 py-2 d-flex align-items-center justify-content-center gap-1.5" style={{ height: '44px', borderRadius: '10px' }}>
              <Filter size={16} /> Filter Logs
            </button>
          </div>
        </form>
      </div>

      {/* Logs timeline layout */}
      <div className="card border-0 shadow-sm bg-white p-4 mb-4" style={{ borderRadius: '16px' }}>
        <h6 className="fw-bold mb-4 d-flex align-items-center gap-2"><Clock size={18} className="text-primary" /> Event Activity Log Timeline</h6>

        <div className="d-flex flex-column gap-3 mb-4" style={{ minHeight: '300px' }}>
          {loading ? (
            <div className="d-flex flex-column gap-3 w-100">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="skeleton skeleton-table-row"></div>
              ))}
            </div>
          ) : logs.length > 0 ? (
            logs.map(log => (
              <div className="d-flex align-items-start gap-3 border-bottom pb-3" key={log.id}>
                <div className={`p-2 rounded text-uppercase fw-bold small text-center ${getModuleBadgeColor(log.module)}`} style={{ minWidth: '80px', fontSize: '0.65rem' }}>
                  {log.module}
                </div>
                <div className="flex-grow-1">
                  <div className="d-flex justify-content-between align-items-start flex-wrap">
                    <span className="fw-bold text-dark small">{log.action}</span>
                    <span className="text-muted small" style={{ fontSize: '0.75rem' }}>IP: {log.ip_address || 'Internal'}</span>
                  </div>
                  <div className="d-flex align-items-center gap-2 mt-1">
                    <span className="text-muted small d-flex align-items-center gap-1"><User size={12} /> {log.user_name} ({log.user_email || 'System'})</span>
                    <span className="text-muted small">•</span>
                    <span className="text-muted small d-flex align-items-center gap-1"><Clock size={12} /> {new Date(log.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-5 text-muted small">
              <AlertCircle size={28} className="text-muted mb-2 d-block mx-auto" />
              No audit logs recorded matching this query.
            </div>
          )}
        </div>

        {/* Pagination Toolbar */}
        <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3">
          <span className="text-muted small">Page {page}</span>
          <div className="d-flex gap-2">
            <button 
              className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1 px-3 py-1.5"
              disabled={page === 1 || loading}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <button 
              className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1 px-3 py-1.5"
              disabled={logs.length < limit || loading}
              onClick={() => setPage(page + 1)}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAuditLogs;
