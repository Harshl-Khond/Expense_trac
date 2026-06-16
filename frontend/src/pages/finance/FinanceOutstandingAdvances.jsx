import React, { useEffect, useState } from 'react';
import financeApi from '../../api/financeApi';
import { 
  Calendar, AlertCircle, RefreshCw, Send, AlertOctagon, CheckCircle2, DollarSign
} from 'lucide-react';

const FinanceOutstandingAdvances = () => {
  const [advances, setAdvances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchAdvances = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await financeApi.getOutstandingAdvances();
      setAdvances(data || []);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch outstanding advances ledger.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdvances();
  }, []);

  const handleAction = async (id, actionType) => {
    setError('');
    setSuccess('');
    try {
      await financeApi.processRecoveryAction(id, { action: actionType });
      setSuccess(`Outstanding advance action '${actionType.toLowerCase()}' processed successfully.`);
      fetchAdvances();
    } catch (err) {
      console.error(err);
      setError('Failed to complete recovery action.');
    }
  };

  const totalOwed = advances.reduce((sum, a) => sum + parseFloat(a.outstanding_amount), 0);

  return (
    <div className="container-fluid py-2">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Outstanding Advances Ledger</h4>
          <p className="text-muted small mb-0">Track unsettled cash advances, send payment reminders, and escalate overdue balances.</p>
        </div>
        <button 
          className="btn btn-outline-success btn-sm d-flex align-items-center gap-2"
          onClick={fetchAdvances}
          style={{ borderColor: '#059669', color: '#059669', borderRadius: '8px' }}
        >
          <RefreshCw size={14} /> Sync Balances
        </button>
      </div>

      {error && <div className="alert alert-danger shadow-sm border-0 py-2 px-3 mb-3">{error}</div>}
      {success && <div className="alert alert-success shadow-sm border-0 py-2 px-3 mb-3">{success}</div>}

      <div className="row g-4 mb-4">
        {/* Total Owed Metric Card */}
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ borderRadius: '16px' }}>
            <span className="text-muted small fw-semibold d-block mb-1">Total Outstanding Balance</span>
            <h3 className="fw-bold text-dark mb-0">₹{totalOwed.toLocaleString('en-IN')}</h3>
            <span className="text-muted small mt-2 d-block">Unsettled cash across active employees</span>
          </div>
        </div>
        
        {/* Total Overdue count */}
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm p-4 bg-white" style={{ borderRadius: '16px' }}>
            <span className="text-muted small fw-semibold d-block mb-1">Overdue / Escalated Claims</span>
            <h3 className="fw-bold text-danger mb-0">
              {advances.filter(a => a.recovery_status === 'ESCALATED' || new Date(a.due_date) < new Date()).length} Active
            </h3>
            <span className="text-danger small mt-2 d-block">Requires immediate recovery action</span>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="card border-0 shadow-sm p-4 rounded-4 bg-white">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status" style={{ color: '#059669' }}></div>
          </div>
        ) : advances.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <CheckCircle2 size={48} className="mb-3 d-block mx-auto text-success" />
            No outstanding employee advances active. All balances settled!
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle table-hover mb-0">
              <thead>
                <tr className="text-muted small">
                  <th>Employee</th>
                  <th>Advance ID</th>
                  <th>Purpose</th>
                  <th className="text-end">Owed Amount</th>
                  <th>Due Date</th>
                  <th>Recovery Status</th>
                  <th className="text-end">Auditor Recoveries Actions</th>
                </tr>
              </thead>
              <tbody>
                {advances.map((adv) => {
                  const isOverdue = new Date(adv.due_date) < new Date();
                  return (
                    <tr key={adv.id}>
                      <td>
                        <div className="fw-semibold text-dark">{adv.employee_name}</div>
                        <div className="text-muted small" style={{ fontSize: '0.75rem' }}>{adv.employee_email}</div>
                      </td>
                      <td className="fw-bold">#{adv.advance_id}</td>
                      <td>{adv.purpose}</td>
                      <td className="text-end fw-bold text-dark">₹{parseFloat(adv.outstanding_amount).toLocaleString('en-IN')}</td>
                      <td>
                        <span className={isOverdue ? 'text-danger fw-bold' : 'text-muted'}>
                          {new Date(adv.due_date).toLocaleDateString()}
                          {isOverdue && <span className="small d-block text-danger">(Overdue)</span>}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${
                          adv.recovery_status === 'ESCALATED' ? 'bg-danger' : 
                          adv.recovery_status === 'REMINDER_SENT' ? 'bg-info' : 'bg-warning text-dark'
                        }`}>
                          {adv.recovery_status}
                        </span>
                      </td>
                      <td className="text-end">
                        <div className="d-flex justify-content-end gap-2">
                          <button
                            className="btn btn-xs btn-outline-info d-flex align-items-center gap-1 py-1 px-2.5"
                            onClick={() => handleAction(adv.id, 'REMIND')}
                            title="Send email & system notification reminder"
                          >
                            <Send size={12} /> Remind
                          </button>
                          <button
                            className="btn btn-xs btn-outline-danger d-flex align-items-center gap-1 py-1 px-2.5"
                            onClick={() => handleAction(adv.id, 'ESCALATE')}
                            title="Escalate overdue balance to manager"
                          >
                            <AlertOctagon size={12} /> Escalate
                          </button>
                          <button
                            className="btn btn-xs btn-success d-flex align-items-center gap-1 py-1 px-2.5 border-0 shadow-sm"
                            style={{ backgroundColor: '#059669' }}
                            onClick={() => handleAction(adv.id, 'RECOVER')}
                            title="Confirm cash return / recovered amount"
                          >
                            <DollarSign size={12} /> Mark Settled
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default FinanceOutstandingAdvances;
