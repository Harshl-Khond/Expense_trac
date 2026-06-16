import React, { useEffect, useState } from 'react';
import apiClient from '../../api/apiClient';
import { FileSpreadsheet, Download, RefreshCw, FileText, CheckCircle2, FileCheck } from 'lucide-react';

const AuditorReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [generating, setGenerating] = useState(false);
  const [reportType, setReportType] = useState('EXPENSE');

  const fetchReportsLog = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/auditor/reports/compliance');
      setReports(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch generated reports audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportsLog();
  }, []);

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    setGenerating(true);
    setError('');
    setSuccess('');
    try {
      const res = await apiClient.post('/auditor/reports/generate', 
        { report_type: reportType },
        { responseType: 'blob' } // dynamic CSV download
      );
      
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `compliance_report_${reportType.toLowerCase()}_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setSuccess(`${reportType.replace(/_/g, ' ')} report generated and downloaded successfully.`);
      fetchReportsLog();
    } catch (err) {
      console.error(err);
      setError('Failed to generate compliance report.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1 text-primary">Compliance Report Generator</h4>
          <p className="text-muted small mb-0">Compile and export transaction logs for third-party reconciliation (Read-Only auditing)</p>
        </div>
        <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2" onClick={fetchReportsLog}>
          <RefreshCw size={16} /> Refresh logs
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="row g-4 mb-4">
        {/* Generate Card */}
        <div className="col-12 col-md-5">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2 text-primary">
              <FileSpreadsheet /> Export Reports
            </h5>
            <p className="text-muted small">
              Select a reporting category to extract structured CSV data streams. The system records all generation activities for security compliance tracking.
            </p>
            <form onSubmit={handleGenerateReport} className="mt-3">
              <div className="mb-4">
                <label className="form-label small text-muted">Select Report Category</label>
                <select 
                  className="form-select" 
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                >
                  <option value="EXPENSE">Expense Claims Audit Report</option>
                  <option value="REIMBURSEMENT">Reimbursements Audit Report</option>
                  <option value="ADVANCE">Cash Advance Releases Report</option>
                  <option value="SETTLEMENT">Advance Settlements Report</option>
                  <option value="COMPLIANCE">Compliance Alert Exception Report</option>
                  <option value="USER_ACTIVITY">User Role Activity Report</option>
                  <option value="PAYMENT">Payment Audit Ledger Report</option>
                </select>
              </div>
              <button 
                type="submit" 
                className="btn btn-primary w-100 py-2.5 d-flex align-items-center justify-content-center gap-2"
                disabled={generating}
              >
                <Download size={18} /> {generating ? 'Generating CSV...' : 'Generate and Download CSV'}
              </button>
            </form>
          </div>
        </div>

        {/* History Log Card */}
        <div className="col-12 col-md-7">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2 text-primary">
              <FileCheck /> Report Audit Trail
            </h5>
            <p className="text-muted small mb-4">
              Historical ledger of generated compliance reports. Access logs indicate who generated a report and when it was extracted.
            </p>
            
            {loading ? (
              <div className="text-center py-4">
                <div className="spinner-border text-primary" role="status"></div>
              </div>
            ) : reports.length === 0 ? (
              <div className="text-center py-5 border border-dashed rounded-3">
                <CheckCircle2 size={36} className="text-success mb-2" />
                <h6 className="fw-bold">No Generated Reports Recorded</h6>
                <p className="text-muted small">No compliance reports have been generated yet.</p>
              </div>
            ) : (
              <div className="table-responsive" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                <table className="table table-hover align-middle table-sm">
                  <thead>
                    <tr>
                      <th>Report Name</th>
                      <th>Extracted By</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((rep) => (
                      <tr key={rep.id}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <FileText size={16} className="text-muted" />
                            <span className="fw-semibold small">{rep.report_name}</span>
                          </div>
                        </td>
                        <td><span className="small text-muted">{rep.generated_by_name}</span></td>
                        <td><span className="small text-muted">{new Date(rep.generated_at).toLocaleString()}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditorReports;
