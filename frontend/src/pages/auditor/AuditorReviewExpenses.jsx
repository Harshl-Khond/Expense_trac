import React, { useEffect, useState } from 'react';
import apiClient from '../../api/apiClient';
import { Search, Eye, Filter, RefreshCw, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';

const AuditorReviewExpenses = () => {
  const [claims, setClaims] = useState([]);
  const [filteredClaims, setFilteredClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedClaim, setSelectedClaim] = useState(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchClaims = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/auditor/audit-review/expenses');
      setClaims(res.data);
      setFilteredClaims(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch expense claims list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
  }, []);

  useEffect(() => {
    let result = claims;
    if (searchTerm) {
      result = result.filter(c => 
        c.employee_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.claim_number.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== 'ALL') {
      result = result.filter(c => c.status === statusFilter);
    }
    setFilteredClaims(result);
    setCurrentPage(1);
  }, [searchTerm, statusFilter, claims]);

  const viewClaimDetails = async (claimId) => {
    try {
      const res = await apiClient.get(`/expenses/${claimId}`);
      setSelectedClaim(res.data);
      // bootstrap modal will be triggered by react state
    } catch (err) {
      alert('Failed to retrieve full claim details.');
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'PENDING': return 'bg-warning text-dark';
      case 'APPROVED_BY_MANAGER': return 'bg-primary text-white';
      case 'VERIFIED_BY_FINANCE': return 'bg-info text-dark';
      case 'PAID': return 'bg-success text-white';
      case 'REJECTED_BY_MANAGER':
      case 'REJECTED_BY_FINANCE': return 'bg-danger text-white';
      default: return 'bg-secondary text-white';
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1 text-primary">Audit Review: Expense Claims</h4>
          <p className="text-muted small mb-0">Verify corporate claims submission compliance (Read-Only access)</p>
        </div>
        <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2" onClick={fetchClaims}>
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
                placeholder="Search by Employee or Claim Number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-6">
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0">
                <Filter size={18} className="text-muted" />
              </span>
              <select
                className="form-select bg-light border-start-0"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending Approval</option>
                <option value="APPROVED_BY_MANAGER">Approved by Manager</option>
                <option value="VERIFIED_BY_FINANCE">Verified by Finance</option>
                <option value="PAID">Disbursed (Paid)</option>
                <option value="REJECTED_BY_MANAGER">Rejected by Manager</option>
                <option value="REJECTED_BY_FINANCE">Rejected by Finance</option>
                <option value="AWAITING_CLARIFICATION">Awaiting Clarification</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : filteredClaims.length === 0 ? (
          <div className="text-center py-5 border border-dashed rounded-3">
            <AlertTriangle className="text-warning mb-2" size={36} />
            <h6 className="fw-bold">No Expense Claims Found</h6>
            <p className="text-muted small">No matches found for active query filters.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Claim Number</th>
                    <th>Employee</th>
                    <th>Primary Category</th>
                    <th className="text-end">Total Amount</th>
                    <th className="text-center">Workflow Status</th>
                    <th>Submitted Date</th>
                    <th className="text-center">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const paginatedClaims = filteredClaims.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
                    return paginatedClaims.map((claim) => (
                      <tr key={claim.id}>
                        <td><span className="fw-semibold text-primary">{claim.claim_number}</span></td>
                        <td>{claim.employee_name}</td>
                        <td>{claim.category}</td>
                        <td className="text-end fw-bold">₹{claim.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="text-center">
                          <span className={`badge ${getStatusBadgeClass(claim.status)} px-2.5 py-1.5 rounded-pill`}>
                            {claim.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td>{new Date(claim.created_at).toLocaleDateString()}</td>
                        <td className="text-center">
                          <button 
                            className="btn btn-sm btn-outline-primary p-2" 
                            onClick={() => viewClaimDetails(claim.id)}
                            style={{ borderRadius: '8px' }}
                          >
                            <Eye size={16} />
                          </button>
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>

            {/* Pagination Toolbar */}
            {filteredClaims.length > itemsPerPage && (
              <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3 bg-white">
                <span className="text-muted small">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredClaims.length)} of {filteredClaims.length} entries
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
                    disabled={currentPage === Math.ceil(filteredClaims.length / itemsPerPage)}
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

      {/* Claim details offcanvas or Modal overlay */}
      {selectedClaim && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 rounded-4 shadow-lg">
              <div className="modal-header border-bottom py-3" style={{ background: '#3D4127', color: 'white' }}>
                <h5 className="modal-title fw-bold text-white">Expense Claim Details: EXP-{String(selectedClaim.id).padStart(5, '0')}</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setSelectedClaim(null)}></button>
              </div>
              <div className="modal-body p-4">
                <div className="row g-4 mb-4">
                  <div className="col-12 col-md-6">
                    <p className="text-muted mb-0 small">Submitter</p>
                    <h6 className="fw-bold">{selectedClaim.employee_name}</h6>
                  </div>
                  <div className="col-12 col-md-6">
                    <p className="text-muted mb-0 small">Workflow Status</p>
                    <span className={`badge ${getStatusBadgeClass(selectedClaim.status)} px-2.5 py-1.5 rounded-pill`}>
                      {selectedClaim.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                <h6 className="fw-bold mb-3 border-bottom pb-2">Line Items (Audit Summary)</h6>
                <div className="table-responsive mb-4">
                  <table className="table table-sm align-middle">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Vendor</th>
                        <th>Category</th>
                        <th>Description</th>
                        <th className="text-end">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedClaim.items && selectedClaim.items.map((it, idx) => (
                        <tr key={idx}>
                          <td>{new Date(it.date).toLocaleDateString()}</td>
                          <td>{it.vendor}</td>
                          <td>{it.category}</td>
                          <td>{it.description || 'N/A'}</td>
                          <td className="text-end fw-semibold">₹{parseFloat(it.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {selectedClaim.receipts && selectedClaim.receipts.length > 0 && (
                  <div className="mb-4">
                    <h6 className="fw-bold mb-3 border-bottom pb-2">Receipt Invoices</h6>
                    <div className="d-flex flex-wrap gap-2">
                      {selectedClaim.receipts.map((rec, rIdx) => (
                        <a 
                          key={rIdx} 
                          href={`${apiClient.defaults.baseURL}${rec.file_url}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-2"
                        >
                          View Receipt Link {rIdx + 1}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer border-top py-3">
                <button type="button" className="btn btn-secondary px-4" onClick={() => setSelectedClaim(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditorReviewExpenses;
