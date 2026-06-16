import React, { useEffect, useState } from 'react';
import managerApi from '../../api/managerApi';
import { Users, Search, Mail, CheckCircle2, Hourglass, XCircle, ChevronLeft, ChevronRight } from 'lucide-react';

const ManagerEmployeeList = () => {
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    const fetchTeamDetails = async () => {
      try {
        const statsData = await managerApi.getDashboardStats();
        setTeam(statsData?.employee_analytics || []);
      } catch (err) {
        setError('Failed to load employee list.');
      } finally {
        setLoading(false);
      }
    };
    fetchTeamDetails();
  }, []);

  const filteredTeam = team.filter(member => 
    member.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const paginatedTeam = filteredTeam.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="spinner-border text-teal" role="status">
          <span className="visually-hidden">Loading Employees...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  return (
    <div className="container-fluid py-2">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">My Team Members</h4>
          <p className="text-muted small mb-0">Manage and monitor your direct reporting employees</p>
        </div>
        <span className="badge bg-primary px-3 py-2 fs-6 rounded-pill" style={{ backgroundColor: 'var(--primary)' }}>
          {team.length} Team Reports
        </span>
      </div>

      {/* Search Bar */}
      <div className="card border-0 shadow-sm p-3 bg-white mb-4 rounded-3" style={{ border: '1px solid var(--border-color)' }}>
        <div className="input-group">
          <span className="input-group-text bg-transparent border-0 pe-0">
            <Search size={18} className="text-muted" />
          </span>
          <input 
            type="text" 
            className="form-control border-0 bg-transparent ps-2 shadow-none" 
            placeholder="Search by name or email..." 
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
          />
        </div>
      </div>

      {/* Grid of Team Members */}
      <div className="row g-4">
        {paginatedTeam.length > 0 ? (
          paginatedTeam.map(member => (
            <div key={member.id} className="col-12 col-md-6 col-xxl-4">
              <div className="card border-0 shadow-sm p-4 bg-white hover-shadow transition-all" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
                {/* Employee Header */}
                <div className="d-flex align-items-center gap-3 mb-4">
                  <div className="p-3 rounded-circle text-primary" style={{ backgroundColor: 'rgba(132, 94, 194, 0.1)', color: '#845EC2' }}>
                    <Users size={24} />
                  </div>
                  <div className="overflow-hidden">
                    <h5 className="fw-bold mb-0 text-dark text-truncate">{member.full_name}</h5>
                    <div className="d-flex align-items-center gap-1 text-muted small mt-0.5">
                      <Mail size={12} />
                      <span className="text-truncate">{member.email}</span>
                    </div>
                  </div>
                </div>

                {/* Metrics Breakdown */}
                <div className="row g-2 text-center mb-4 bg-light p-2 rounded-3 mx-0" style={{ backgroundColor: '#F8FAFC' }}>
                  <div className="col-4">
                    <span className="text-muted small d-block" style={{ fontSize: '0.75rem' }}>Pending</span>
                    <span className="fw-bold text-warning d-flex align-items-center justify-content-center gap-1 mt-1">
                      <Hourglass size={14} />
                      {member.total_pending}
                    </span>
                  </div>
                  <div className="col-4" style={{ borderLeft: '1px solid #E2E8F0', borderRight: '1px solid #E2E8F0' }}>
                    <span className="text-muted small d-block" style={{ fontSize: '0.75rem' }}>Approved</span>
                    <span className="fw-bold text-success d-flex align-items-center justify-content-center gap-1 mt-1">
                      <CheckCircle2 size={14} />
                      {member.total_approved}
                    </span>
                  </div>
                  <div className="col-4">
                    <span className="text-muted small d-block" style={{ fontSize: '0.75rem' }}>Rejected</span>
                    <span className="fw-bold text-danger d-flex align-items-center justify-content-center gap-1 mt-1">
                      <XCircle size={14} />
                      {member.total_rejected}
                    </span>
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="row g-3 mb-2">
                  <div className="col-6">
                    <div className="p-3 bg-light rounded-3 text-center" style={{ border: '1px solid #f1f5f9' }}>
                      <span className="text-muted small d-block mb-1" style={{ fontSize: '0.75rem' }}>Approved Claims</span>
                      <h5 className="fw-bold text-dark mb-0">₹{member.total_expense_approved.toLocaleString('en-IN')}</h5>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-3 bg-light rounded-3 text-center" style={{ border: '1px solid #f1f5f9' }}>
                      <span className="text-muted small d-block mb-1" style={{ fontSize: '0.75rem' }}>Approved Advances</span>
                      <h5 className="fw-bold text-dark mb-0">₹{member.total_advance_approved.toLocaleString('en-IN')}</h5>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-12 text-center py-5 bg-white rounded-3 shadow-sm border">
            <Users size={40} className="text-muted mb-2" />
            <h5 className="fw-semibold text-muted mb-1">No Team Members Found</h5>
            <p className="text-muted small mb-0">No records matched your search query.</p>
          </div>
        )}
      </div>

      {/* Pagination Toolbar */}
      {filteredTeam.length > itemsPerPage && (
        <div className="d-flex justify-content-between align-items-center mt-4 border-top pt-3 bg-white p-3 rounded shadow-sm">
          <span className="text-muted small">
            Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredTeam.length)} of {filteredTeam.length} entries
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
              disabled={currentPage === Math.ceil(filteredTeam.length / itemsPerPage)}
              onClick={() => setCurrentPage(prev => prev + 1)}
              style={{ borderRadius: '8px' }}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerEmployeeList;
