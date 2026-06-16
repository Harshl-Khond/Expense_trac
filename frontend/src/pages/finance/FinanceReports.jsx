import React, { useEffect, useState } from 'react';
import reportApi from '../../api/reportApi';
import { FileSpreadsheet, Download, ShieldCheck, CheckCircle2 } from 'lucide-react';

const FinanceReports = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const data = await reportApi.getPayments();
      setPayments(data);
    } catch (err) {
      setError('Failed to fetch payment ledger.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadCsv = async () => {
    setDownloading(true);
    setError('');
    try {
      await reportApi.downloadExpensesCsv();
    } catch (err) {
      setError('Failed to download CSV report.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div>
      <h4 className="fw-bold mb-4">Financial Reports & Ledger</h4>

      {error && <div className="alert alert-danger py-2.5 px-3 rounded-3">{error}</div>}

      <div className="row g-4 mb-4">
        {/* Export Card */}
        <div className="col-12 col-md-5">
          <div className="card bg-dark-card border-secondary p-4 rounded-4 shadow-sm">
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="icon-box icon-box-primary">
                <FileSpreadsheet size={24} />
              </div>
              <h5 className="fw-bold text-light mb-0">Export Reconciliation Data</h5>
            </div>
            
            <p className="text-muted small">
              Download complete claims datasets containing employee details, amounts, categories, and payment reference numbers for bank reconciliations.
            </p>

            <button
              onClick={handleDownloadCsv}
              className="btn btn-primary d-flex align-items-center justify-content-center gap-2 mt-2"
              disabled={downloading}
            >
              <Download size={18} /> {downloading ? 'Downloading...' : 'Export Expenses CSV'}
            </button>
          </div>
        </div>

        {/* Audit Instructions Card */}
        <div className="col-12 col-md-7">
          <div className="card bg-dark-card border-secondary p-4 rounded-4 shadow-sm h-100 d-flex flex-column justify-content-center">
            <div className="d-flex align-items-center gap-2 mb-2 text-success">
              <ShieldCheck size={20} />
              <h6 className="fw-bold mb-0">Auditable Ledger Standards</h6>
            </div>
            <p className="text-muted mb-0 small">
              Every payment processed through this application requires a unique transaction ID mapping to bank ledger entries. Disbursed advances and expense settlements are permanently logged under audit vaults to maintain strict compliance with corporate accounting policies.
            </p>
          </div>
        </div>
      </div>

      {/* Payment List Card */}
      <div className="card bg-dark-card border-secondary p-4 rounded-4 shadow-sm">
        <h5 className="fw-bold text-light mb-4">Disbursement Ledger</h5>

        {loading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : payments.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <CheckCircle2 size={48} className="mb-3 d-block mx-auto text-secondary" />
            No transaction records found in the current period ledger.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Reference</th>
                  <th>Disbursed Amount</th>
                  <th>Transaction ID</th>
                  <th>Processed Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((pay) => (
                  <tr key={pay.id}>
                    <td>#{pay.id}</td>
                    <td className="small">
                      {pay.expense_id ? `Expense claim #${pay.expense_id}` : `Advance request #${pay.advance_id}`}
                    </td>
                    <td className="fw-bold text-success">${parseFloat(pay.amount).toFixed(2)}</td>
                    <td className="small font-monospace">{pay.transaction_id}</td>
                    <td className="small">{new Date(pay.processed_at).toLocaleString()}</td>
                    <td>
                      <span className="badge bg-success">{pay.status}</span>
                    </td>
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

export default FinanceReports;
