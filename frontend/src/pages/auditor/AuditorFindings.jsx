import React, { useEffect, useState } from 'react';
import apiClient from '../../api/apiClient';
import { PlusCircle, Search, RefreshCw, AlertTriangle, Trash2, Download, ChevronLeft, ChevronRight } from 'lucide-react';

const AuditorFindings = () => {
  const [findings, setFindings] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Form states
  const [showForm, setShowForm] = useState(false);
  const [findingType, setFindingType] = useState('POLICY_VIOLATION');
  const [severity, setSeverity] = useState('MEDIUM');
  const [description, setDescription] = useState('');
  const [requestId, setRequestId] = useState('');
  const [requestType, setRequestType] = useState('EXPENSE');
  const [submitting, setSubmitting] = useState(false);

  const fetchFindings = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/auditor/findings');
      setFindings(res.data);
      setFiltered(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch auditor findings logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFindings();
  }, []);

  useEffect(() => {
    let res = findings;
    if (searchTerm) {
      res = res.filter(f => 
        f.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.finding_type.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (severityFilter !== 'ALL') {
      res = res.filter(f => f.severity === severityFilter);
    }
    setFiltered(res);
    setCurrentPage(1);
  }, [searchTerm, severityFilter, findings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/auditor/findings', {
        finding_type: findingType,
        severity,
        description,
        request_id: requestId ? parseInt(requestId) : null,
        request_type: requestType
      });
      setSuccess('Audit Finding created successfully!');
      setFindingType('POLICY_VIOLATION');
      setSeverity('MEDIUM');
      setDescription('');
      setRequestId('');
      setShowForm(false);
      fetchFindings();
    } catch (err) {
      console.error(err);
      setError('Failed to create audit finding. Verify values and retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this audit finding?')) return;
    try {
      await apiClient.delete(`/auditor/findings/${id}`);
      setSuccess('Finding deleted successfully.');
      fetchFindings();
    } catch (err) {
      setError('Failed to delete the finding.');
    }
  };

  const handleExportCsv = () => {
    // Basic frontend CSV download
    const headers = ['Finding ID', 'Finding Type', 'Severity', 'Description', 'Linked Request Type', 'Linked Request ID', 'Auditor Name', 'Created Date'];
    const rows = filtered.map(f => [
      f.id,
      f.finding_type,
      f.severity,
      `"${f.description.replace(/"/g, '""')}"`,
      f.request_type || 'N/A',
      f.request_id || 'N/A',
      f.auditor_name || 'System',
      new Date(f.created_at).toLocaleDateString()
    ]);
    
    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `audit_findings_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getSeverityBadgeClass = (sev) => {
    switch (sev.toUpperCase()) {
      case 'CRITICAL': return 'bg-danger text-white';
      case 'HIGH': return 'bg-warning text-dark border border-warning';
      case 'MEDIUM': return 'bg-primary text-white';
      case 'LOW': return 'bg-success text-white';
      default: return 'bg-secondary text-white';
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1 text-primary">Audit Findings Management</h4>
          <p className="text-muted small mb-0">Record, categorize, and track compliance breaches across transactions</p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button className="btn btn-primary d-flex align-items-center gap-2" onClick={() => setShowForm(!showForm)}>
            <PlusCircle size={18} /> {showForm ? 'Cancel' : 'Add Audit Finding'}
          </button>
          <button className="btn btn-outline-success d-flex align-items-center gap-2" onClick={handleExportCsv} disabled={filtered.length === 0}>
            <Download size={18} /> Export CSV
          </button>
          <button className="btn btn-outline-secondary btn-sm p-2.5" onClick={fetchFindings}>
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Manual Creation Form */}
      {showForm && (
        <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white animate-fade-in border-start border-4 border-primary">
          <h5 className="fw-bold mb-3">Record New Manual Audit Observation</h5>
          <form onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-12 col-md-4">
                <label className="form-label small text-muted">Finding Category</label>
                <select className="form-select" value={findingType} onChange={(e) => setFindingType(e.target.value)}>
                  <option value="POLICY_VIOLATION">Policy Threshold Breach</option>
                  <option value="MISSING_DOCUMENT">Missing Receipts/Invoices</option>
                  <option value="UNUSUAL_EXPENSE">Unusual Allocation size</option>
                  <option value="PAYMENT_ISSUE">Payment Discrepancy</option>
                  <option value="OTHER">Other Compliance Audit</option>
                </select>
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-muted">Severity</label>
                <select className="form-select" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                  <option value="LOW">Low Severity</option>
                  <option value="MEDIUM">Medium Severity</option>
                  <option value="HIGH">High Severity</option>
                  <option value="CRITICAL">Critical Severity</option>
                </select>
              </div>
              <div className="col-12 col-md-2">
                <label className="form-label small text-muted">Linked Request Type</label>
                <select className="form-select" value={requestType} onChange={(e) => setRequestType(e.target.value)}>
                  <option value="EXPENSE">Expense Claim</option>
                  <option value="ADVANCE">Advance Request</option>
                </select>
              </div>
              <div className="col-12 col-md-2">
                <label className="form-label small text-muted">Linked Request ID</label>
                <input 
                  type="number" 
                  className="form-control" 
                  placeholder="ID (e.g. 5)"
                  value={requestId}
                  onChange={(e) => setRequestId(e.target.value)}
                />
              </div>
              <div className="col-12">
                <label className="form-label small text-muted">Finding Description / Actionable Remarks</label>
                <textarea 
                  className="form-control" 
                  rows="3" 
                  placeholder="Detail the compliance observation and why it was flagged..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                ></textarea>
              </div>
              <div className="col-12 d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary px-4" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Log Finding'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white">
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-6">
            <input
              type="text"
              className="form-control bg-light border-0"
              placeholder="Search findings description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="col-12 col-md-6">
            <select
              className="form-select bg-light border-0"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
            >
              <option value="ALL">All Severities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-5 border border-dashed rounded-3">
            <AlertTriangle className="text-warning mb-2" size={36} />
            <h6 className="fw-bold">No Audit Findings Logged</h6>
            <p className="text-muted small">The compliance journal is currently clear.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Observation ID</th>
                    <th>Observation Type</th>
                    <th className="text-center">Severity</th>
                    <th>Description Remarks</th>
                    <th>Linked Request</th>
                    <th>Auditor</th>
                    <th>Logged Date</th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const paginatedFindings = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
                    return paginatedFindings.map((item) => (
                      <tr key={item.id}>
                        <td><span className="fw-semibold text-muted">#FND-{String(item.id).padStart(4, '0')}</span></td>
                        <td>
                          <span className="badge bg-secondary text-white px-2 py-1 rounded-pill small">
                            {item.finding_type.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="text-center">
                          <span className={`badge ${getSeverityBadgeClass(item.severity)} px-2.5 py-1.5 rounded-pill`}>
                            {item.severity}
                          </span>
                        </td>
                        <td className="small" style={{ maxWidth: '300px' }}>{item.description}</td>
                        <td>
                          {item.request_id ? (
                            <span className="fw-bold small text-primary">
                              {item.request_type === 'EXPENSE' ? 'EXP' : 'ADV'}-{String(item.request_id).padStart(5, '0')}
                            </span>
                          ) : (
                            <span className="text-muted small">None</span>
                          )}
                        </td>
                        <td><span className="small text-muted">{item.auditor_name}</span></td>
                        <td>{new Date(item.created_at).toLocaleDateString()}</td>
                        <td className="text-center">
                          <button 
                            className="btn btn-sm btn-outline-danger p-2 border-0" 
                            onClick={() => handleDelete(item.id)}
                            style={{ borderRadius: '8px' }}
                          >
                            <Trash2 size={16} />
                          </button>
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

export default AuditorFindings;
