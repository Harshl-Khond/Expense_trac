import React, { useState, useEffect } from 'react';
import managerApi from '../../api/managerApi';
import { 
  CheckCircle2, Search, Filter, Calendar, FileText, ChevronDown, 
  ChevronUp, User, DollarSign, Wallet, ClipboardList, Info 
} from 'lucide-react';

const ManagerApprovedExpenses = () => {
  const [approvedList, setApprovedList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [expandedClaimId, setExpandedClaimId] = useState(null);

  useEffect(() => {
    fetchApprovedExpenses();
  }, []);

  const fetchApprovedExpenses = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await managerApi.getApprovedExpenses();
      setApprovedList(data || []);
    } catch (err) {
      console.error("Failed to fetch approved expenses", err);
      setError('Failed to fetch approved expenses history.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleExpand = (id) => {
    setExpandedClaimId(expandedClaimId === id ? null : id);
  };

  // Filter list
  const filteredClaims = approvedList.filter(claim => {
    const nameMatch = claim.employee_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      claim.id.toString().includes(searchTerm);
    
    // Check if any sub-item matches the category filter
    const categoryMatch = !categoryFilter || 
                         claim.items?.some(item => item.category.toUpperCase() === categoryFilter.toUpperCase());
    
    return nameMatch && categoryMatch;
  });

  // Calculate Stats
  const totalApprovedAmount = filteredClaims.reduce((sum, c) => sum + c.total_amount, 0);
  const totalClaimsCount = filteredClaims.length;
  const averageClaimValue = totalClaimsCount > 0 ? (totalApprovedAmount / totalClaimsCount) : 0;

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'APPROVED_BY_MANAGER': return 'bg-info text-dark';
      case 'VERIFIED_BY_FINANCE': return 'bg-primary text-white';
      case 'PAID': return 'bg-success text-white';
      default: return 'bg-secondary text-white';
    }
  };

  return (
    <div className="container-fluid py-2">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Approved Expenses History</h4>
          <p className="text-muted small mb-0">Track all employee expense claims you have approved and their status in the payment pipeline</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger border-0 shadow-sm mb-4" role="alert">
          <strong>Error!</strong> {error}
        </div>
      )}

      {/* Stats Cards Dashboard */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm p-3 bg-white rounded-3 d-flex flex-row align-items-center justify-content-between">
            <div>
              <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider mb-1">Approved Claims</span>
              <h3 className="fw-bold text-dark mb-0">{totalClaimsCount}</h3>
            </div>
            <div className="p-3 bg-primary-soft rounded-circle text-primary" style={{ backgroundColor: 'rgba(13, 110, 253, 0.1)' }}>
              <ClipboardList size={24} />
            </div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm p-3 bg-white rounded-3 d-flex flex-row align-items-center justify-content-between">
            <div>
              <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider mb-1">Total Funds Released</span>
              <h3 className="fw-bold text-success mb-0">₹{totalApprovedAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</h3>
            </div>
            <div className="p-3 bg-success-soft rounded-circle text-success" style={{ backgroundColor: 'rgba(25, 135, 84, 0.1)' }}>
              <Wallet size={24} />
            </div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm p-3 bg-white rounded-3 d-flex flex-row align-items-center justify-content-between">
            <div>
              <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider mb-1">Average Claim Size</span>
              <h3 className="fw-bold text-info mb-0">₹{averageClaimValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</h3>
            </div>
            <div className="p-3 bg-info-soft rounded-circle text-info" style={{ backgroundColor: 'rgba(13, 202, 240, 0.1)' }}>
              <DollarSign size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Filter panel */}
      <div className="card border-0 shadow-sm p-4 bg-white mb-4 rounded-3">
        <div className="row g-3">
          <div className="col-12 col-md-8">
            <div className="position-relative">
              <span className="position-absolute top-50 translate-middle-y start-0 ps-3 text-muted">
                <Search size={16} />
              </span>
              <input 
                type="text" 
                className="form-control ps-5" 
                placeholder="Search by Employee name or Claim ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="col-12 col-md-4">
            <select 
              className="form-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              <option value="Travel">Travel</option>
              <option value="Food">Food</option>
              <option value="Office">Office Supplies</option>
              <option value="Software">Software/SaaS</option>
              <option value="Lodging">Lodging/Hotel</option>
              <option value="Others">Others</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="d-flex justify-content-center align-items-center py-5">
          <div className="spinner-border text-teal" role="status">
            <span className="visually-hidden">Loading approved history...</span>
          </div>
        </div>
      ) : filteredClaims.length === 0 ? (
        <div className="text-center py-5 bg-white rounded-3 shadow-sm border">
          <Info size={40} className="text-muted mb-2" />
          <h5 className="fw-semibold text-muted mb-1">No Approved Expenses Found</h5>
          <p className="text-muted small mb-0">You have not approved any expense claims matching these criteria.</p>
        </div>
      ) : (
        <div className="row g-3">
          {filteredClaims.map((claim) => {
            const isExpanded = expandedClaimId === claim.id;
            return (
              <div key={claim.id} className="col-12">
                <div className="card border-0 shadow-sm bg-white p-4 rounded-3 hover-shadow transition-all">
                  <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
                    <div>
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <span className="badge bg-light text-dark border extra-small">Claim #{claim.id}</span>
                        <span className="text-muted small">Approved for <strong>{claim.employee_name}</strong></span>
                      </div>
                      
                      <div className="d-flex flex-wrap gap-3 mt-2 text-muted small">
                        <span className="d-flex align-items-center gap-1">
                          <Calendar size={14} /> Approved on {claim.approved_at?.split(' ')[0] || claim.created_at?.split(' ')[0]}
                        </span>
                        <span>Remarks: <em>{claim.remarks || 'No remarks provided'}</em></span>
                      </div>
                    </div>

                    <div className="d-flex align-items-center gap-4 ms-md-auto flex-wrap w-100 w-md-auto justify-content-between justify-content-md-end">
                      <div className="text-md-end">
                        <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider">Approved Amount</span>
                        <h4 className="fw-bold mb-0 text-success">
                          ₹{parseFloat(claim.total_amount).toLocaleString('en-IN')}
                        </h4>
                      </div>

                      <div className="d-flex align-items-center gap-2">
                        <span className={`badge py-2 px-3 rounded-pill fw-bold ${getStatusBadgeColor(claim.status)}`} style={{ fontSize: '0.8rem' }}>
                          {claim.status.replace(/_/g, ' ')}
                        </span>
                        
                        <button 
                          className="btn btn-sm btn-outline-secondary p-2 d-flex align-items-center justify-content-center"
                          onClick={() => handleToggleExpand(claim.id)}
                          style={{ borderRadius: '8px' }}
                          title={isExpanded ? "Hide Details" : "Show Details"}
                        >
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Items Breakdown table */}
                  {isExpanded && claim.items && claim.items.length > 0 && (
                    <div className="mt-4 p-3 bg-light rounded border-start border-3 border-success transition-all animate-fade-in">
                      <h6 className="fw-bold small text-muted mb-2">Claim Breakdown ({claim.items.length} items)</h6>
                      <div className="table-responsive">
                        <table className="table table-sm table-borderless align-middle mb-0 small text-dark">
                          <thead>
                            <tr className="border-bottom text-muted">
                              <th>Category</th>
                              <th>Vendor</th>
                              <th>Date</th>
                              <th>Description</th>
                              <th className="text-end">Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {claim.items.map((sub, i) => (
                              <tr key={i} className="border-bottom-dashed last-border-none">
                                <td className="fw-semibold">{sub.category}</td>
                                <td>{sub.vendor || '—'}</td>
                                <td>{sub.date}</td>
                                <td className="text-muted text-truncate" style={{ maxWidth: '200px' }}>{sub.description || '—'}</td>
                                <td className="fw-bold text-end">₹{sub.amount.toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ManagerApprovedExpenses;
