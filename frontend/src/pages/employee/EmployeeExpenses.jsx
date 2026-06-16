import React, { useState, useEffect } from 'react';
import expenseApi from '../../api/expenseApi';
import { Calendar as CalendarIcon, List, AlertTriangle, ChevronLeft, ChevronRight, Filter, Search } from 'lucide-react';

const EmployeeExpenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('calendar'); // calendar, list
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const expensesPerPage = 10;
  
  // Date states for Calendar
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    fetchExpenses();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterCategory, searchQuery, viewMode]);

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      // Fetch user's claims and extract individual expense items
      const claims = await expenseApi.getMyClaims();
      const extracted = [];
      claims.forEach(claim => {
        if (claim.items) {
          claim.items.forEach(item => {
            extracted.push({
              ...item,
              claim_id: claim.id,
              status: claim.status
            });
          });
        }
      });
      setExpenses(extracted);
    } catch (err) {
      console.error("Failed to fetch expenses for calendar", err);
    } finally {
      setLoading(false);
    }
  };

  // Duplicate detection logic: checks if there are items with matching date, vendor (merchant), and amount
  const detectDuplicates = () => {
    const counts = {};
    expenses.forEach(exp => {
      const key = `${exp.date}_${String(exp.vendor).toLowerCase().trim()}_${parseFloat(exp.amount).toFixed(2)}`;
      counts[key] = (counts[key] || 0) + 1;
    });

    return expenses.filter(exp => {
      const key = `${exp.date}_${String(exp.vendor).toLowerCase().trim()}_${parseFloat(exp.amount).toFixed(2)}`;
      return counts[key] > 1;
    });
  };

  const duplicates = detectDuplicates();

  // Filter & Search
  const filteredExpenses = expenses.filter(exp => {
    const categoryMatch = filterCategory === 'ALL' || exp.category.toUpperCase() === filterCategory;
    const searchMatch = 
      String(exp.vendor).toLowerCase().includes(searchQuery.toLowerCase()) || 
      String(exp.category).toLowerCase().includes(searchQuery.toLowerCase());
    return categoryMatch && searchMatch;
  });

  // Calendar calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const getDaysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y, m) => new Date(y, m, 1).getDay();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month);

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
  ];

  // Map expenses to specific days
  const getExpensesForDay = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return filteredExpenses.filter(exp => exp.date === dateStr);
  };

  return (
    <div className="container-fluid py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 gap-3">
        <h4 className="fw-bold mb-0">Expense & Spend History</h4>
        
        <div className="d-flex gap-2">
          <button 
            className={`btn btn-sm ${viewMode === 'calendar' ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setViewMode('calendar')}
            style={{ borderRadius: '8px' }}
          >
            <CalendarIcon size={16} className="me-2" />
            Calendar
          </button>
          <button 
            className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setViewMode('list')}
            style={{ borderRadius: '8px' }}
          >
            <List size={16} className="me-2" />
            List View
          </button>
        </div>
      </div>

      {/* Duplicate warning block */}
      {duplicates.length > 0 && (
        <div className="alert alert-warning border-warning d-flex align-items-start gap-3 p-3 mb-4 rounded-3 shadow-sm" role="alert">
          <AlertTriangle className="text-warning flex-shrink-0 mt-1" size={24} />
          <div>
            <h6 className="fw-bold text-dark mb-1">Potential Duplicate Bills Detected!</h6>
            <p className="small mb-2 text-muted">
              We identified identical expense entries (matching date, vendor, and amount). Please review your claims to prevent compliance delays.
            </p>
            <div className="d-flex flex-wrap gap-2">
              {duplicates.slice(0, 3).map((dup, i) => (
                <span key={i} className="badge bg-warning text-dark small py-1 px-2.5">
                  ₹{parseFloat(dup.amount).toFixed(2)} at {dup.vendor} ({dup.date})
                </span>
              ))}
              {duplicates.length > 3 && <span className="small text-muted font-medium pt-1">+{duplicates.length - 3} more</span>}
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="card kpi-card p-3 mb-4">
        <div className="row g-3">
          <div className="col-md-5">
            <div className="position-relative">
              <span className="position-absolute top-50 translate-middle-y start-0 ps-3 text-muted">
                <Search size={16} />
              </span>
              <input 
                type="text" 
                className="form-control ps-5" 
                placeholder="Search vendor or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-4">
            <div className="d-flex align-items-center gap-2">
              <Filter size={16} className="text-muted" />
              <select 
                className="form-select"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="ALL">All Categories</option>
                <option value="TRAVEL">Travel</option>
                <option value="MEALS">Meals</option>
                <option value="LODGING">Lodging</option>
                <option value="EQUIPMENT">Equipment</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-teal" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : viewMode === 'calendar' ? (
        /* Calendar Render */
        <div className="card kpi-card p-4">
          <div className="d-flex align-items-center justify-content-between mb-4">
            <h5 className="mb-0 fw-bold">{monthNames[month]} {year}</h5>
            <div className="d-flex gap-2">
              <button className="btn btn-sm btn-outline-secondary" onClick={prevMonth} style={{ borderRadius: '6px' }}>
                <ChevronLeft size={16} />
              </button>
              <button className="btn btn-sm btn-outline-secondary" onClick={nextMonth} style={{ borderRadius: '6px' }}>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="row g-1 text-center fw-semibold text-muted mb-2" style={{ fontSize: '0.85rem' }}>
            <div className="col">Sun</div>
            <div className="col">Mon</div>
            <div className="col">Tue</div>
            <div className="col">Wed</div>
            <div className="col">Thu</div>
            <div className="col">Fri</div>
            <div className="col">Sat</div>
          </div>

          <div className="row g-1">
            {/* Pad blank days */}
            {Array.from({ length: firstDayIndex }).map((_, idx) => (
              <div key={`blank-${idx}`} className="col border rounded bg-light" style={{ minHeight: '100px', opacity: 0.3 }}></div>
            ))}
            
            {/* Days in month */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dayExpenses = getExpensesForDay(day);
              const dayTotal = dayExpenses.reduce((sum, item) => sum + parseFloat(item.amount), 0);
              
              return (
                <div 
                  key={`day-${day}`} 
                  className={`col border rounded p-2 d-flex flex-column justify-content-between transition-all hover-bg-dark-card-hover ${
                    dayExpenses.length > 0 ? 'bg-primary-subtle border-primary' : 'bg-white'
                  }`}
                  style={{ minHeight: '110px', width: '14.28%' }}
                >
                  <span className="small fw-bold text-dark">{day}</span>
                  {dayExpenses.length > 0 && (
                    <div className="text-start mt-2">
                      <div className="fw-bold text-teal small" style={{ color: 'var(--primary)', fontSize: '0.8rem' }}>
                        ₹{dayTotal.toFixed(2)}
                      </div>
                      <span className="text-muted extra-small" style={{ fontSize: '0.65rem' }}>
                        {dayExpenses.length} claim(s)
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* List View Render */
        <div className="card kpi-card p-4">
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Merchant/Vendor</th>
                  <th>Category</th>
                  <th>Claim ID</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const totalPages = Math.ceil(filteredExpenses.length / expensesPerPage);
                  const paginatedExpenses = filteredExpenses.slice((currentPage - 1) * expensesPerPage, currentPage * expensesPerPage);
                  return paginatedExpenses.map((exp, idx) => (
                    <tr key={idx}>
                      <td>{exp.date}</td>
                      <td className="fw-semibold">{exp.vendor}</td>
                      <td><span className="badge bg-primary">{exp.category}</span></td>
                      <td>#{exp.claim_id}</td>
                      <td className="fw-bold text-dark">₹{parseFloat(exp.amount).toFixed(2)}</td>
                      <td>
                        <span className={`badge ${
                          exp.status === 'PAID' ? 'bg-success' : 'bg-warning text-dark'
                        }`}>
                          {exp.status}
                        </span>
                      </td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
          
          {/* Pagination Toolbar */}
          {!loading && filteredExpenses.length > expensesPerPage && (
            <div className="d-flex justify-content-between align-items-center mt-3 border-top pt-3">
              <span className="text-muted small">
                Showing {((currentPage - 1) * expensesPerPage) + 1} to {Math.min(currentPage * expensesPerPage, filteredExpenses.length)} of {filteredExpenses.length} entries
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
                  disabled={currentPage === Math.ceil(filteredExpenses.length / expensesPerPage)}
                  onClick={() => setCurrentPage(prev => prev + 1)}
                  style={{ borderRadius: '8px' }}
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EmployeeExpenses;
