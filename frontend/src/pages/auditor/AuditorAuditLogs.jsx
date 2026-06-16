import React, { useEffect, useState } from 'react';
import apiClient from '../../api/apiClient';
import { Search, ShieldCheck, RefreshCw, FileText, Download, Calendar, ArrowRight } from 'lucide-react';

const AuditorAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Filtering & Pagination
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [skip, setSkip] = useState(0);
  const limit = 50;

  const fetchLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/auditor/logs', {
        params: {
          search: search || undefined,
          module: moduleFilter || undefined,
          skip,
          limit
        }
      });
      setLogs(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch security audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [skip, moduleFilter]); // reload when offset or module filters change

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSkip(0);
    fetchLogs();
  };

  const handleNextPage = () => {
    setSkip(skip + limit);
  };

  const handlePrevPage = () => {
    setSkip(Math.max(0, skip - limit));
  };

  const handleExportCsv = () => {
    const headers = ['Log ID', 'Timestamp', 'User Name', 'User Email', 'User Role', 'Module', 'Action', 'IP Address'];
    const rows = logs.map(l => [
      l.id,
      new Date(l.timestamp).toLocaleString(),
      l.user_name || 'System',
      l.user_email || '',
      l.user_role || 'SYSTEM',
      l.module,
      `"${l.action.replace(/"/g, '""')}"`,
      l.ip_address || ''
    ]);
    
    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `security_audit_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getModuleBadge = (mod) => {
    switch (mod.toUpperCase()) {
      case 'AUTH': return 'bg-danger text-white';
      case 'USER': return 'bg-secondary text-white';
      case 'EXPENSE': return 'bg-primary text-white';
      case 'ADVANCE': return 'bg-info text-dark';
      case 'APPROVAL': return 'bg-warning text-dark';
      case 'PAYMENT': return 'bg-success text-white';
      default: return 'bg-secondary text-white';
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1 text-primary">Security Audit Trails</h4>
          <p className="text-muted small mb-0">Timeline logs mapping every workflow event and configuration update (Read-Only)</p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-success d-flex align-items-center gap-2" onClick={handleExportCsv} disabled={logs.length === 0}>
            <Download size={18} /> Export logs
          </button>
          <button className="btn btn-outline-secondary btn-sm p-2.5" onClick={fetchLogs}>
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2.5 px-3 rounded-3">{error}</div>}

      {/* Filter Options */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white">
        <form onSubmit={handleSearchSubmit} className="row g-3">
          <div className="col-12 col-md-5">
            <label className="form-label small text-muted">Search Audit Action Details</label>
            <div className="input-group">
              <input
                type="text"
                className="form-control"
                placeholder="Search action or user info..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button className="btn btn-primary" type="submit">Search</button>
            </div>
          </div>
          
          <div className="col-12 col-md-5">
            <label className="form-label small text-muted">Filter by System Module</label>
            <select
              className="form-select"
              value={moduleFilter}
              onChange={(e) => { setModuleFilter(e.target.value); setSkip(0); }}
            >
              <option value="">All System Modules</option>
              <option value="AUTH">AUTH (Authentication Logins)</option>
              <option value="USER">USER (Profile Updates)</option>
              <option value="EXPENSE">EXPENSE (Reimbursements Submit)</option>
              <option value="ADVANCE">ADVANCE (Advances & Settlements)</option>
              <option value="APPROVAL">APPROVAL (Manager Reviews)</option>
              <option value="PAYMENT">PAYMENT (Payout disbursements)</option>
              <option value="ADMIN">ADMIN (Config overrides)</option>
            </select>
          </div>
          
          <div className="col-12 col-md-2 d-flex align-items-end">
            <button 
              type="button" 
              className="btn btn-outline-secondary w-100" 
              onClick={() => { setSearch(''); setModuleFilter(''); setSkip(0); }}
            >
              Reset Filters
            </button>
          </div>
        </form>
      </div>

      {/* Log list (Timeline style) */}
      <div className="card border-0 shadow-sm rounded-4 p-4 bg-white mb-4">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-5 border border-dashed rounded-3">
            <ShieldCheck className="text-success mb-2" size={36} />
            <h6 className="fw-bold">No Audit Log Entries</h6>
            <p className="text-muted small">No logs matching active parameters.</p>
          </div>
        ) : (
          <div>
            <div className="timeline-container ps-3 border-start border-secondary position-relative ms-2" style={{ borderColor: 'rgba(99,107,47,0.2) !important' }}>
              {logs.map((log) => (
                <div key={log.id} className="timeline-item mb-4 position-relative">
                  {/* Circle decorator */}
                  <div className="position-absolute rounded-circle bg-white border border-primary d-flex align-items-center justify-content-center" 
                       style={{ width: '12px', height: '12px', left: '-22px', top: '5px', borderWidth: '2px !important' }}></div>
                  
                  <div className="row g-3">
                    <div className="col-12 col-md-3">
                      <div className="small text-muted d-flex align-items-center gap-1.5 mb-1">
                        <Calendar size={12} />
                        <span>{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                      <span className="fw-bold d-block text-dark small">{log.user_name}</span>
                      <span className="text-muted extra-small font-monospace">{log.user_role} (IP: {log.ip_address || 'System'})</span>
                    </div>
                    <div className="col-12 col-md-9">
                      <div className="d-flex align-items-center gap-2 mb-2">
                        <span className={`badge ${getModuleBadge(log.module)} px-2 py-0.5 rounded-3 text-uppercase`} style={{ fontSize: '0.7rem' }}>
                          {log.module}
                        </span>
                        <span className="text-muted extra-small">Action Log #{log.id}</span>
                      </div>
                      <p className="mb-0 text-dark font-monospace bg-light p-2.5 rounded border small" style={{ borderLeft: '3px solid var(--primary) !important' }}>
                        {log.action}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top">
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={handlePrevPage}
                disabled={skip === 0}
              >
                Previous Page
              </button>
              <span className="small text-muted">Page {Math.floor(skip / limit) + 1}</span>
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={handleNextPage}
                disabled={logs.length < limit}
              >
                Next Page
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditorAuditLogs;
