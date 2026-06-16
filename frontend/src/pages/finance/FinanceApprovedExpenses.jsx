import React, { useEffect, useState } from 'react';
import apiClient from '../../api/apiClient';
import { 
  CheckCircle2, RefreshCw, Search, SlidersHorizontal, ArrowLeftRight, 
  Receipt, Wallet, Landmark, TrendingUp, Filter
} from 'lucide-react';

const FinanceApprovedExpenses = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL'); // ALL, EXPENSE, ADVANCE
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL, VERIFIED_BY_FINANCE, PAID, SETTLED, SETTLEMENT_PENDING

  const fetchApprovedExpenses = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/finance/approved-expenses');
      setItems(res.data || []);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch approved expenses list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovedExpenses();
  }, []);

  // Filtered and searched list
  const filteredItems = items.filter(item => {
    const matchesSearch = 
      item.employee_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.purpose.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.id).includes(searchQuery);

    const matchesType = typeFilter === 'ALL' || item.type === typeFilter;
    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  // Calculate statistics
  const totalVerifiedUnpaid = items
    .filter(i => i.status === 'VERIFIED_BY_FINANCE')
    .reduce((sum, i) => sum + i.amount, 0);

  const totalPaidOrSettled = items
    .filter(i => ['PAID', 'SETTLED'].includes(i.status))
    .reduce((sum, i) => sum + i.amount, 0);

  const totalCombined = items.reduce((sum, i) => sum + i.amount, 0);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'VERIFIED_BY_FINANCE':
        return <span className="badge px-3 py-1.5 rounded-pill bg-info-subtle text-info border border-info-subtle fw-semibold">Verified</span>;
      case 'PAID':
        return <span className="badge px-3 py-1.5 rounded-pill bg-success-subtle text-success border border-success-subtle fw-semibold">Disbursed</span>;
      case 'SETTLED':
        return <span className="badge px-3 py-1.5 rounded-pill bg-success text-white border border-success fw-semibold">Settled</span>;
      case 'SETTLEMENT_PENDING':
        return <span className="badge px-3 py-1.5 rounded-pill bg-warning-subtle text-warning border border-warning-subtle fw-semibold">Settlement Pending</span>;
      default:
        return <span className="badge px-3 py-1.5 rounded-pill bg-secondary-subtle text-secondary border border-secondary-subtle fw-semibold">{status}</span>;
    }
  };

  return (
    <div className="container-fluid py-2">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Approved Expenses</h4>
          <p className="text-muted small mb-0">View, search, and analyze all verified and paid expense claims and advances.</p>
        </div>
        <button 
          className="btn btn-outline-success btn-sm d-flex align-items-center gap-2"
          onClick={fetchApprovedExpenses}
          style={{ borderColor: '#059669', color: '#059669', borderRadius: '8px' }}
        >
          <RefreshCw size={14} /> Refresh List
        </button>
      </div>

      {error && <div className="alert alert-danger shadow-sm border-0 py-2 px-3 mb-3">{error}</div>}

      {/* Analytics Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm p-3 rounded-4 bg-white">
            <div className="d-flex align-items-center gap-3">
              <div className="p-3 rounded-3 bg-info-subtle text-info">
                <Wallet size={24} />
              </div>
              <div>
                <span className="text-muted small d-block">Verified (Pending Payout)</span>
                <h4 className="fw-bold text-dark mb-0">₹{totalVerifiedUnpaid.toLocaleString('en-IN')}</h4>
              </div>
            </div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm p-3 rounded-4 bg-white">
            <div className="d-flex align-items-center gap-3">
              <div className="p-3 rounded-3 bg-success-subtle text-success">
                <Landmark size={24} />
              </div>
              <div>
                <span className="text-muted small d-block">Disbursed & Settled</span>
                <h4 className="fw-bold text-dark mb-0">₹{totalPaidOrSettled.toLocaleString('en-IN')}</h4>
              </div>
            </div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm p-3 rounded-4 bg-white">
            <div className="d-flex align-items-center gap-3">
              <div className="p-3 rounded-3 bg-primary-subtle text-primary" style={{ backgroundColor: 'rgba(5, 150, 105, 0.1)', color: '#059669' }}>
                <TrendingUp size={24} />
              </div>
              <div>
                <span className="text-muted small d-block">Total Approved Volume</span>
                <h4 className="fw-bold text-dark mb-0">₹{totalCombined.toLocaleString('en-IN')}</h4>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Table */}
      <div className="card border-0 shadow-sm p-4 rounded-4 bg-white">
        <div className="row g-3 mb-4 align-items-center">
          {/* Search bar */}
          <div className="col-12 col-md-4">
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0">
                <Search size={16} className="text-muted" />
              </span>
              <input
                type="text"
                className="form-control bg-light border-start-0"
                placeholder="Search employee or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ borderRadius: '0 8px 8px 0' }}
              />
            </div>
          </div>

          {/* Type Filter */}
          <div className="col-12 col-md-3">
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0">
                <Filter size={16} className="text-muted" />
              </span>
              <select
                className="form-select bg-light border-start-0"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                style={{ borderRadius: '0 8px 8px 0' }}
              >
                <option value="ALL">All Types</option>
                <option value="EXPENSE">Reimbursement Claims</option>
                <option value="ADVANCE">Cash Advances</option>
              </select>
            </div>
          </div>

          {/* Status Filter */}
          <div className="col-12 col-md-3">
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0">
                <SlidersHorizontal size={16} className="text-muted" />
              </span>
              <select
                className="form-select bg-light border-start-0"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ borderRadius: '0 8px 8px 0' }}
              >
                <option value="ALL">All Statuses</option>
                <option value="VERIFIED_BY_FINANCE">Verified</option>
                <option value="PAID">Disbursed / Paid</option>
                <option value="SETTLED">Settled</option>
                <option value="SETTLEMENT_PENDING">Settlement Pending</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status" style={{ color: '#059669' }}></div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <CheckCircle2 size={48} className="mb-3 d-block mx-auto text-muted" />
            No approved expense records found matching the filters.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle table-hover mb-0">
              <thead>
                <tr className="text-muted small">
                  <th width="80">ID</th>
                  <th>Employee</th>
                  <th>Type</th>
                  <th>Purpose / Description</th>
                  <th className="text-end">Amount</th>
                  <th>Verified Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={`${item.type}-${item.id}`}>
                    <td className="fw-bold text-dark">#{item.id}</td>
                    <td className="fw-semibold text-dark">{item.employee_name}</td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        {item.type === 'EXPENSE' ? (
                          <>
                            <Receipt size={16} className="text-info" />
                            <span className="small text-muted">Reimbursement</span>
                          </>
                        ) : (
                          <>
                            <ArrowLeftRight size={16} className="text-warning" />
                            <span className="small text-muted">Advance Request</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="text-muted small text-truncate" style={{ maxWidth: '280px' }}>
                      {item.purpose}
                    </td>
                    <td className="text-end fw-bold text-dark">
                      ₹{item.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="small text-muted">
                      {new Date(item.date).toLocaleDateString()}
                    </td>
                    <td>
                      {getStatusBadge(item.status)}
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

export default FinanceApprovedExpenses;
