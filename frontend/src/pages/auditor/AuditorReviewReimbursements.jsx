import React, { useEffect, useState } from 'react';
import apiClient from '../../api/apiClient';
import { Search, RefreshCw, AlertTriangle, CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react';

const AuditorReviewReimbursements = () => {
  const [reimbursements, setReimbursements] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchReimbursements = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/auditor/audit-review/reimbursements');
      setReimbursements(res.data);
      setFiltered(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch processed reimbursements list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReimbursements();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      setFiltered(reimbursements.filter(r => 
        r.employee_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.utr_number && r.utr_number.toLowerCase().includes(searchTerm.toLowerCase()))
      ));
    } else {
      setFiltered(reimbursements);
    }
    setCurrentPage(1);
  }, [searchTerm, reimbursements]);

  const getStatusBadge = (status) => {
    switch (status.toUpperCase()) {
      case 'PAID': return 'bg-success text-white';
      case 'PENDING_DISBURSEMENT': return 'bg-warning text-dark';
      default: return 'bg-info text-dark';
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1 text-primary">Audit Review: Reimbursements</h4>
          <p className="text-muted small mb-0">Monitor processed corporate payouts and bank reference logs (Read-Only access)</p>
        </div>
        <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2" onClick={fetchReimbursements}>
          <RefreshCw size={16} /> Refresh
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
                placeholder="Search by Employee name or UTR Number..."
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
            <h6 className="fw-bold">No Reimbursement Payouts Found</h6>
            <p className="text-muted small">No matches found for processed payments.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th className="text-end">Reimbursement Value</th>
                    <th>Payment Processed Date</th>
                    <th>UTR Number</th>
                    <th className="text-center">Disbursement Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const paginatedReimbursements = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
                    return paginatedReimbursements.map((item, idx) => (
                      <tr key={idx}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <CheckCircle size={16} className="text-success" />
                            <span className="fw-semibold">{item.employee_name}</span>
                          </div>
                        </td>
                        <td className="text-end fw-bold">₹{item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td>{new Date(item.payment_date).toLocaleDateString()} {new Date(item.payment_date).toLocaleTimeString()}</td>
                        <td><span className="font-monospace text-muted">{item.utr_number}</span></td>
                        <td className="text-center">
                          <span className={`badge ${getStatusBadge(item.payment_status)} px-2.5 py-1.5 rounded-pill`}>
                            {item.payment_status.replace(/_/g, ' ')}
                          </span>
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>

            {/* Pagination Toolbar */}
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

export default AuditorReviewReimbursements;
