import React, { useEffect, useState } from 'react';
import financeApi from '../../api/financeApi';
import { 
  Clock, RefreshCw, CheckCircle2, XCircle, ArrowUpRight, ShieldCheck, Clipboard
} from 'lucide-react';

const FinanceActivityHistory = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await financeApi.getComplianceAudit();
      setLogs(data || []);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch activity logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const getIcon = (action) => {
    const act = action.toUpperCase();
    if (act.includes('PAYMENT_PROCESSED') || act.includes('BULK_PAYMENT')) {
      return <ArrowUpRight size={16} className="text-white" />;
    } else if (act.includes('APPROVE') || act.includes('VERIFY')) {
      return <CheckCircle2 size={16} className="text-white" />;
    } else if (act.includes('REJECT')) {
      return <XCircle size={16} className="text-white" />;
    } else {
      return <Clipboard size={16} className="text-white" />;
    }
  };

  const getBadgeColor = (action) => {
    const act = action.toUpperCase();
    if (act.includes('PAYMENT_PROCESSED') || act.includes('BULK_PAYMENT')) {
      return '#059669'; // Emerald Green
    } else if (act.includes('APPROVE') || act.includes('VERIFY')) {
      return '#3B82F6'; // Blue
    } else if (act.includes('REJECT')) {
      return '#EF4444'; // Red
    } else {
      return '#6B7280'; // Gray
    }
  };

  return (
    <div className="container-fluid py-2">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Activity History Timeline</h4>
          <p className="text-muted small mb-0">Chronological timeline of verifications, cash payouts, and recoveries.</p>
        </div>
        <button 
          className="btn btn-outline-success btn-sm d-flex align-items-center gap-2"
          onClick={fetchLogs}
          style={{ borderColor: '#059669', color: '#059669', borderRadius: '8px' }}
        >
          <RefreshCw size={14} /> Refresh Timeline
        </button>
      </div>

      {error && <div className="alert alert-danger shadow-sm border-0 py-2 px-3 mb-3">{error}</div>}

      <div className="card border-0 shadow-sm p-4 rounded-4 bg-white">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status" style={{ color: '#059669' }}></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <Clock size={48} className="mb-3 d-block mx-auto text-muted" />
            No history logs found.
          </div>
        ) : (
          <div className="position-relative ps-4" style={{ borderLeft: '2px solid #E2E8F0', marginLeft: '12px' }}>
            {logs.map((log, index) => {
              const color = getBadgeColor(log.action);
              return (
                <div key={log.id} className="position-relative mb-4 pb-2 animate-fade-in" style={{ animationDelay: `${index * 0.05}s` }}>
                  {/* Timeline bullet dot */}
                  <span 
                    className="position-absolute d-flex align-items-center justify-content-center rounded-circle"
                    style={{
                      left: '-34px',
                      top: '2px',
                      width: '28px',
                      height: '28px',
                      backgroundColor: color,
                      boxShadow: '0 0 0 4px #ffffff'
                    }}
                  >
                    {getIcon(log.action)}
                  </span>
                  
                  {/* Timeline block card */}
                  <div className="p-3 bg-light border rounded-3 ms-2 shadow-xs">
                    <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-1.5">
                      <strong className="text-dark small">{log.action}</strong>
                      <span className="text-muted small" style={{ fontSize: '0.75rem' }}>
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="d-flex align-items-center gap-3 text-muted small" style={{ fontSize: '0.75rem' }}>
                      <span>Authorized By: <strong>{log.username} ({log.role})</strong></span>
                      <span>•</span>
                      <span>IP Address: {log.ip_address || '127.0.0.1'}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};

export default FinanceActivityHistory;
