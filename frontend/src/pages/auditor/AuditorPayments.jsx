import React, { useEffect, useState } from 'react';
import apiClient from '../../api/apiClient';
import { Search, RefreshCw, AlertTriangle, ArrowRight, DollarSign, ChevronLeft, ChevronRight } from 'lucide-react';

const AuditorPayments = () => {
  const [payments, setPayments] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/auditor/payments');
      setPayments(res.data);
      setFiltered(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch transaction histories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      setFiltered(payments.filter(p => 
        p.employee_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.utr_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.transaction_id.toLowerCase().includes(searchTerm.toLowerCase())
      ));
    } else {
      setFiltered(payments);
    }
    setCurrentPage(1);
  }, [searchTerm, payments]);

  const currentPayments = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1 text-primary">Payment Audit Center</h4>
          <p className="text-muted small mb-0">Reconcile transaction paths and bank ledger remarks (Read-Only auditing)</p>
        </div>
        <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2" onClick={fetchPayments}>
          <RefreshCw size={16} /> Refresh Payouts
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white">
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-6">
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0">
                <Search size={18} className="text-muted" />
              </span>
              <input
                type="text"
                className="form-control bg-light border-start-0"
                placeholder="Search by Employee, UTR, or Txn ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-5 border border-dashed rounded-3">
            <AlertTriangle className="text-warning mb-2" size={36} />
            <h6 className="fw-bold">No Payments Recorded</h6>
            <p className="text-muted small">No financial transaction entries exist in the payment journal.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Transaction ID</th>
                    <th>Employee</th>
                    <th>Payment Detail</th>
                    <th className="text-end">Amount Paid</th>
                    <th>UTR Reference</th>
                    <th>Date Processed</th>
                    <th>Remarks (Audit Trail)</th>
                    <th className="text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {currentPayments.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <span className="font-monospace text-muted small">{p.transaction_id}</span>
                      </td>
                      <td>
                        <div>
                          <span className="fw-bold d-block">{p.employee_name}</span>
                          <span className="text-muted small">{p.employee_email}</span>
                        </div>
                      </td>
                      <td>
                        <span className="small text-muted">{p.request_type}: #{p.request_id}</span>
                        <div className="text-truncate small" style={{ maxWidth: '180px' }}>{p.purpose}</div>
                      </td>
                      <td className="text-end fw-bold text-success">₹{p.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td><span className="font-monospace fw-semibold text-muted">{p.utr_number}</span></td>
                      <td>{new Date(p.payment_date).toLocaleDateString()}</td>
                      <td>
                        <div className="small text-muted mb-1 d-flex align-items-center gap-1">
                          <span className="badge bg-secondary px-1 text-white">{p.request_type}</span>
                          <ArrowRight size={10} />
                          <span>Disbursed</span>
                        </div>
                        <div className="small text-dark italic">{p.payment_remarks}</div>
                      </td>
                      <td className="text-center">
                        <span className={`badge bg-success text-white px-2 py-1 rounded-pill`}>
                          {p.payment_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filtered.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3 bg-white">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filtered.length)} of {filtered.length} entries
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
                    disabled={currentPage === Math.ceil(filtered.length / itemsPerPage)}
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    style={{ borderRadius: '8px' }}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AuditorPayments;
