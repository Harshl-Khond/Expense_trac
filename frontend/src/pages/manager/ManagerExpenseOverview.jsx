import React, { useState, useEffect } from 'react';
import managerApi from '../../api/managerApi';
import { Calendar as CalendarIcon, List, Search, Filter, ChevronLeft, ChevronRight, Eye, Info } from 'lucide-react';

const ManagerExpenseOverview = () => {
  const [expenses, setExpenses] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'calendar'
  
  // Filters
  const [filterEmployee, setFilterEmployee] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  
  // Calendar states
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    fetchTeamAndExpenses();
  }, [filterEmployee, filterCategory, filterStatus]);

  const fetchTeamAndExpenses = async () => {
    setLoading(true);
    try {
      // 1. Fetch team members list
      const teamRes = await managerApi.getTeamMembers();
      setTeamMembers(teamRes || []);

      // 2. Fetch expenses with filters
      const params = {};
      if (filterEmployee) params.employee_id = parseInt(filterEmployee);
      if (filterCategory) params.category = filterCategory;
      if (filterStatus) params.status = filterStatus;

      const expenseRes = await managerApi.getTeamExpenses(params);
      setExpenses(expenseRes || []);
    } catch (err) {
      console.error('Failed to load team expenses overview', err);
    } finally {
      setLoading(false);
    }
  };

  // Calendar calculations
  const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month); // 0 = Sunday, 1 = Monday, etc.

  // Group expenses by date (YYYY-MM-DD)
  const getExpensesByDate = () => {
    const grouped = {};
    expenses.forEach(claim => {
      // Use claim items date
      if (claim.items) {
        claim.items.forEach(item => {
          const dateStr = item.date; // already YYYY-MM-DD
          if (!grouped[dateStr]) grouped[dateStr] = [];
          grouped[dateStr].push({
            employee_name: claim.employee_name,
            total_amount: item.amount,
            category: item.category,
            vendor: item.vendor
          });
        });
      }
    });
    return grouped;
  };

  const groupedExpenses = getExpensesByDate();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  return (
    <div className="container-fluid py-2">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">Team Expense Overview</h4>
          <p className="text-muted small mb-0">Monitor your direct reports' spending patterns and submission trends</p>
        </div>

        {/* View Toggle */}
        <div className="btn-group shadow-sm" role="group">
          <button 
            type="button" 
            className={`btn btn-sm py-2 px-3 d-flex align-items-center gap-1.5 ${viewMode === 'list' ? 'btn-primary' : 'btn-white bg-white text-dark'}`}
            onClick={() => setViewMode('list')}
          >
            <List size={16} /> List View
          </button>
          <button 
            type="button" 
            className={`btn btn-sm py-2 px-3 d-flex align-items-center gap-1.5 ${viewMode === 'calendar' ? 'btn-primary' : 'btn-white bg-white text-dark'}`}
            onClick={() => setViewMode('calendar')}
          >
            <CalendarIcon size={16} /> Calendar View
          </button>
        </div>
      </div>

      {/* Filter panel */}
      <div className="card border-0 shadow-sm p-4 bg-white mb-4 rounded-3">
        <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
          <Filter size={18} /> Filter Team Spending
        </h6>
        <div className="row g-3">
          <div className="col-12 col-md-4">
            <label className="form-label small text-muted">Team Member</label>
            <select 
              className="form-select"
              value={filterEmployee}
              onChange={(e) => setFilterEmployee(e.target.value)}
            >
              <option value="">All Team Members</option>
              {teamMembers.map(m => (
                <option key={m.id} value={m.id}>{m.full_name}</option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-4">
            <label className="form-label small text-muted">Category</label>
            <select 
              className="form-select"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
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

          <div className="col-12 col-md-4">
            <label className="form-label small text-muted">Claim Status</label>
            <select 
              className="form-select"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending Manager</option>
              <option value="Approved_by_Manager">Approved by Manager</option>
              <option value="Verified_by_Finance">Verified by Finance</option>
              <option value="Paid">Paid/Settled</option>
              <option value="Rejected_by_Manager">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="d-flex justify-content-center align-items-center py-5">
          <div className="spinner-border text-teal" role="status">
            <span className="visually-hidden">Loading data...</span>
          </div>
        </div>
      ) : viewMode === 'list' ? (
        /* LIST VIEW */
        <div className="row g-3">
          {expenses.length === 0 ? (
            <div className="text-center py-5 bg-white rounded-3 shadow-sm border w-100">
              <Info size={40} className="text-muted mb-2" />
              <h5 className="fw-semibold text-muted mb-1">No Matching Expenses</h5>
              <p className="text-muted small mb-0">No team claims matched the selected filter criteria.</p>
            </div>
          ) : (
            expenses.map(claim => (
              <div key={claim.id} className="col-12">
                <div className="card border-0 shadow-sm bg-white p-4 rounded-3 hover-shadow transition-all">
                  <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
                    <div>
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <span className="badge bg-light text-dark border extra-small">Claim #{claim.id}</span>
                        <span className="text-muted small">By <strong>{claim.employee_name}</strong></span>
                      </div>
                      
                      <div className="d-flex align-items-center gap-2 flex-wrap mt-2">
                        {claim.items?.map((item, idx) => (
                          <span key={idx} className="badge bg-secondary-soft text-secondary extra-small py-1 px-2.5 rounded-pill" style={{ background: '#f1f5f9', color: '#475569', fontSize: '0.75rem' }}>
                            {item.category}: ₹{item.amount.toFixed(0)} ({item.vendor})
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="d-flex align-items-center gap-4 ms-md-auto flex-wrap w-100 w-md-auto justify-content-between justify-content-md-end">
                      <div className="text-md-end">
                        <span className="text-muted extra-small d-block text-uppercase fw-semibold tracking-wider">Total Claim</span>
                        <h4 className="fw-bold mb-0 text-dark">₹{parseFloat(claim.total_amount).toLocaleString('en-IN')}</h4>
                      </div>
                      
                      <span className={`badge py-2 px-3 rounded-pill fw-bold ${
                        claim.status === 'PAID' ? 'bg-success text-white' : 
                        claim.status.includes('REJECTED') ? 'bg-danger text-white' : 
                        claim.status === 'PENDING' ? 'bg-warning text-dark' : 'bg-primary text-white'
                      }`} style={{ fontSize: '0.8rem' }}>
                        {claim.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* CALENDAR VIEW */
        <div className="card border-0 shadow-sm bg-white rounded-3 p-4">
          <div className="d-flex align-items-center justify-content-between mb-4">
            <h5 className="fw-bold text-dark mb-0">
              {monthNames[month]} {year}
            </h5>
            <div className="btn-group shadow-xs">
              <button className="btn btn-outline-secondary btn-sm px-3 py-1.5" onClick={handlePrevMonth}>
                <ChevronLeft size={16} />
              </button>
              <button className="btn btn-outline-secondary btn-sm px-3 py-1.5" onClick={handleNextMonth}>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="calendar-grid border rounded">
            {/* Days of Week Header */}
            <div className="row g-0 bg-light text-center border-bottom fw-bold py-2 small" style={{ color: '#475569' }}>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                <div key={day} className="col" style={{ flex: '1 0 14%' }}>{day}</div>
              ))}
            </div>

            {/* Calendar Days */}
            <div className="row g-0">
              {/* Starting padding blanks */}
              {Array.from({ length: firstDayIndex }).map((_, idx) => (
                <div key={`blank-start-${idx}`} className="col border-end border-top bg-light-soft" style={{ minHeight: '120px', flex: '1 0 14%', backgroundColor: '#f8fafc' }}></div>
              ))}

              {/* Day values */}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const formattedDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const dayExpenses = groupedExpenses[formattedDate] || [];
                const dayTotal = dayExpenses.reduce((sum, item) => sum + item.total_amount, 0);

                return (
                  <div 
                    key={day} 
                    className="col border-end border-top p-2 d-flex flex-column justify-content-between" 
                    style={{ minHeight: '120px', flex: '1 0 14%', backgroundColor: '#ffffff' }}
                  >
                    <span className="fw-bold text-muted small d-block mb-1">{day}</span>
                    {dayExpenses.length > 0 ? (
                      <div className="mt-1 flex-grow-1">
                        <span className="badge bg-success-soft text-success d-block text-truncate mb-1.5 p-1 text-center" style={{ fontSize: '0.72rem', backgroundColor: '#e2f0d9', fontWeight: 'bold' }}>
                          ₹{dayTotal.toFixed(0)} ({dayExpenses.length})
                        </span>
                        {dayExpenses.slice(0, 2).map((exp, i) => (
                          <div key={i} className="extra-small text-truncate text-muted border-bottom py-0.5" style={{ fontSize: '0.65rem' }}>
                            <strong>{exp.employee_name}:</strong> ₹{exp.total_amount}
                          </div>
                        ))}
                        {dayExpenses.length > 2 && (
                          <div className="extra-small text-muted text-center pt-0.5" style={{ fontSize: '0.6rem' }}>
                            +{dayExpenses.length - 2} more
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                );
              })}

              {/* Ending padding blanks to complete 7 col grid */}
              {Array.from({ length: (7 - ((firstDayIndex + daysInMonth) % 7)) % 7 }).map((_, idx) => (
                <div key={`blank-end-${idx}`} className="col border-end border-top bg-light-soft" style={{ minHeight: '120px', flex: '1 0 14%', backgroundColor: '#f8fafc' }}></div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerExpenseOverview;
