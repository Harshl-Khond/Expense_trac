import React, { useEffect, useState } from 'react';
import apiClient from '../../api/apiClient';
import { Search, RefreshCw, AlertTriangle, ArrowDownLeft, ChevronLeft, ChevronRight } from 'lucide-react';

const AuditorReviewSettlements = () => {
  const [settlements, setSettlements] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchSettlements = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/auditor/audit-review/settlements');
      setSettlements(res.data);
      setFiltered(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch settlements list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettlements();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      setFiltered(settlements.filter(s => 
        s.employee_name.toLowerCase().includes(searchTerm.toLowerCase())
      ));
    } else {
      setFiltered(settlements);
    }
    setCurrentPage(1);
  }, [searchTerm, settlements]);

  const getStatusBadge = (status) => {
    switch (status.toUpperCase()) {
      case 'VERIFIED': return 'bg-success text-white';
      case 'PENDING_VERIFICATION': return 'bg-warning text-dark';
      case 'REJECTED': return 'bg-danger text-white';
      default: return 'bg-secondary text-white';
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1 text-primary">Audit Review: Settlements</h4>
          <p className="text-muted small mb-0">Reconcile spent values against distributed advances (Read-Only access)</p>
        </div>
        <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2" onClick={fetchSettlements}>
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
                placeholder="Search by Employee..."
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
            <h6 className="fw-bold">No Settlements Found</h6>
            <p className="text-muted small">No matches found for settlement audits.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Settlement ID</th>
                    <th>Advance ID</th>
                    <th>Employee</th>
                    <th className="text-end">Advance Value</th>
                    <th className="text-end">Actual Spent Value</th>
                    <th className="text-end">Returned / Claimed Balance</th>
                    <th className="text-center">Settlement Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const paginatedSettlements = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
                    return paginatedSettlements.map((item) => (
                      <tr key={item.id}>
                        <td><span className="fw-semibold text-primary">SET-{String(item.id).padStart(5, '0')}</span></td>
                        <td><span className="fw-semibold text-muted">ADV-{String(item.advance_id).padStart(5, '0')}</span></td>
                        <td>{item.employee_name}</td>
                        <td className="text-end">₹{item.advance_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="text-end fw-semibold text-dark">₹{item.actual_spend.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className={`text-end fw-bold ${item.balance_amount >= 0 ? 'text-success' : 'text-danger'}`}>
                          <span className="d-inline-flex align-items-center gap-1">
                            <ArrowDownLeft size={14} />
                            {item.balance_amount >= 0 ? 'Returned: ' : 'Claimed: '} 
                            ₹{Math.abs(item.balance_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </span>
                        </td>
                        <td className="text-center">
                          <span className={`badge ${getStatusBadge(item.settlement_status)} px-2.5 py-1.5 rounded-pill`}>
                            {item.settlement_status.replace(/_/g, ' ')}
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

export default AuditorReviewSettlements;
