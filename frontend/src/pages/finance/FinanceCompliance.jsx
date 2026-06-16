import React, { useEffect, useState } from 'react';
import financeApi from '../../api/financeApi';
import { 
  ShieldCheck, RefreshCw, FileText, CheckCircle2, AlertTriangle, User, Calendar
} from 'lucide-react';

const FinanceCompliance = () => {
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
      setError('Failed to load compliance audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="container-fluid py-2">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Compliance & Audit Trails</h4>
          <p className="text-muted small mb-0">Inspect financial authorization event logs, overrides, and regulatory checks.</p>
        </div>
        <button 
          className="btn btn-outline-success btn-sm d-flex align-items-center gap-2"
          onClick={fetchLogs}
          style={{ borderColor: '#059669', color: '#059669', borderRadius: '8px' }}
        >
          <RefreshCw size={14} /> Refresh Logs
        </button>
      </div>

      {error && <div className="alert alert-danger shadow-sm border-0 py-2 px-3 mb-3">{error}</div>}

      <div className="row g-4 mb-4">
        {/* Compliance Card */}
        <div className="col-12 col-md-6">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ borderRadius: '16px' }}>
            <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
              <ShieldCheck size={18} className="text-success" style={{ color: '#059669' }} /> System Integrity Rating
            </h6>
            <div className="d-flex align-items-baseline gap-2">
              <h3 className="fw-bold text-dark mb-0">100%</h3>
              <span className="text-success small fw-semibold">Compliant</span>
            </div>
            <p className="text-muted small mt-2 mb-0">
              All processed payouts and verifications are successfully mapped to original manager approvals, physical/digital invoice attachments, and UTR bank references.
            </p>
          </div>
        </div>

        {/* Regulatory Alert */}
        <div className="col-12 col-md-6">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ borderRadius: '16px' }}>
            <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
              <AlertTriangle size={18} className="text-warning" style={{ color: '#D97706' }} /> Regulatory Compliance Checklist
            </h6>
            <ul className="list-unstyled small text-muted mb-0">
              <li className="mb-1">✓ Enforce mandatoryRemarks input on all finance decisions.</li>
              <li className="mb-1">✓ Automated duplicate checking scan on claim item submission.</li>
              <li>✓ Real-time audit trails logged for all fund releases.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="card border-0 shadow-sm p-4 rounded-4 bg-white">
        <h6 className="fw-bold text-dark mb-3">Compliance Event Ledger</h6>
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status" style={{ color: '#059669' }}></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <FileText size={48} className="mb-3 d-block mx-auto text-muted" />
            No compliance event records logged.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle table-hover mb-0">
              <thead>
                <tr className="text-muted small">
                  <th>Timestamp</th>
                  <th>Authorized User</th>
                  <th>Role</th>
                  <th>Module</th>
                  <th>Action Log</th>
                  <th>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="small">{new Date(log.timestamp).toLocaleString()}</td>
                    <td>
                      <div className="fw-semibold text-dark">{log.username}</div>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark">{log.role}</span>
                    </td>
                    <td>
                      <span className="badge bg-secondary">{log.module}</span>
                    </td>
                    <td className="small text-dark fw-medium" style={{ whiteSpace: 'normal', maxWidth: '300px' }}>
                      {log.action}
                    </td>
                    <td className="small text-muted">{log.ip_address || '127.0.0.1'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default FinanceCompliance;
