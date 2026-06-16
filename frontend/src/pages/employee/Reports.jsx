import React, { useState, useEffect } from 'react';
import { FileSpreadsheet, Download, Calendar, BarChart3, AlertCircle } from 'lucide-react';
import apiClient from '../../api/apiClient';

const Reports = () => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportType, setReportType] = useState('ALL'); // ALL, TRAVEL, MEALS, LODGING, OTHERS
  const [exportFormat, setExportFormat] = useState('csv');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Summary Metrics State
  const [approvedTotal, setApprovedTotal] = useState(0);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [loadingSummary, setLoadingSummary] = useState(true);

  useEffect(() => {
    fetchSummaryData();
  }, []);

  const fetchSummaryData = async () => {
    setLoadingSummary(true);
    try {
      const [expensesRes, advancesRes] = await Promise.all([
        apiClient.get('/expenses/my'),
        apiClient.get('/advances/my')
      ]);
      
      const expenses = expensesRes.data || [];
      const advances = advancesRes.data || [];
      
      let approvedSum = 0;
      let pendingSum = 0;
      
      expenses.forEach(exp => {
        if (exp.status === 'PAID') {
          approvedSum += exp.total_amount;
        } else if (['PENDING', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION', 'APPROVED_BY_MANAGER', 'VERIFIED_BY_FINANCE'].includes(exp.status)) {
          pendingSum += exp.total_amount;
        }
      });
      
      advances.forEach(adv => {
        const amount = parseFloat(adv.approved_amount || adv.requested_amount || 0);
        if (adv.status === 'SETTLED' || adv.status === 'PAID') {
          approvedSum += amount;
        } else if (['PENDING', 'UNDER_REVIEW', 'AWAITING_CLARIFICATION', 'APPROVED_BY_MANAGER', 'SETTLEMENT_PENDING'].includes(adv.status)) {
          pendingSum += amount;
        }
      });
      
      setApprovedTotal(approvedSum);
      setPendingTotal(pendingSum);
    } catch (err) {
      console.error("Failed to load summary data", err);
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleExport = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    
    // Simulate generation and download
    setTimeout(async () => {
      try {
        // Fetch raw expenses to export a real CSV
        const res = await apiClient.get('/expenses/my');
        const expenses = res.data || [];
        
        // Flatten and filter expense items
        const rows = [];
        expenses.forEach(claim => {
          claim.items.forEach(item => {
            // Check category match
            const typeMatch = reportType === 'ALL' || item.category.toUpperCase() === reportType.toUpperCase();
            
            // Check date match
            const itemDate = new Date(item.date);
            const start = startDate ? new Date(startDate) : null;
            const end = endDate ? new Date(endDate) : null;
            
            let dateMatch = true;
            if (start && itemDate < start) dateMatch = false;
            if (end && itemDate > end) dateMatch = false;
            
            if (typeMatch && dateMatch) {
              rows.push([
                claim.id,
                item.category,
                item.amount,
                item.date,
                item.vendor || 'N/A',
                item.description || '',
                claim.status
              ]);
            }
          });
        });

        if (rows.length === 0) {
          setMessage("No expenses found matching the selected filters.");
          setLoading(false);
          return;
        }

        // Generate CSV content
        const headers = ["ID", "Category", "Amount (INR)", "Date", "Vendor", "Description", "Status"];
        const csvContent = [
          headers.join(","),
          ...rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))
        ].join("\n");

        // Trigger file download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `Expense_Report_${reportType}_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setMessage(`Report exported successfully! Downloaded ${rows.length} records.`);
      } catch (err) {
        console.error("Export failed", err);
        setMessage("Failed to export report. Please try again.");
      } finally {
        setLoading(false);
      }
    }, 1200);
  };

  return (
    <div className="container-fluid py-4">
      <div className="row g-4">
        {/* Export Form */}
        <div className="col-12 col-lg-5">
          <div className="card kpi-card p-4 h-100">
            <div className="d-flex align-items-center gap-2 mb-4">
              <FileSpreadsheet size={24} className="text-teal" style={{ color: 'var(--primary)' }} />
              <h5 className="mb-0">Export Expense Reports</h5>
            </div>
            
            <form onSubmit={handleExport}>
              <div className="mb-3">
                <label className="form-label small fw-semibold text-muted">Category Filter</label>
                <select 
                  className="form-select"
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                >
                  <option value="ALL">All Categories</option>
                  <option value="MEALS">Meals</option>
                  <option value="TRAVEL">Travel</option>
                  <option value="LODGING">Lodging</option>
                  <option value="OTHERS">Others</option>
                </select>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-6">
                  <label className="form-label small fw-semibold text-muted">Start Date</label>
                  <input 
                    type="date" 
                    className="form-control"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold text-muted">End Date</label>
                  <input 
                    type="date" 
                    className="form-control"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label small fw-semibold text-muted">Export Format</label>
                <div className="d-flex gap-4">
                  <div className="form-check">
                    <input 
                      className="form-check-input" 
                      type="radio" 
                      name="format" 
                      id="formatCsv" 
                      value="csv"
                      checked={exportFormat === 'csv'}
                      onChange={() => setExportFormat('csv')}
                    />
                    <label className="form-check-label small" htmlFor="formatCsv">CSV Spreadsheet (.csv)</label>
                  </div>
                  <div className="form-check">
                    <input 
                      className="form-check-input" 
                      type="radio" 
                      name="format" 
                      id="formatPdf" 
                      value="pdf"
                      checked={exportFormat === 'pdf'}
                      onChange={() => setExportFormat('pdf')}
                      disabled
                    />
                    <label className="form-check-label small text-muted" htmlFor="formatPdf">PDF (Internal Only)</label>
                  </div>
                </div>
              </div>

              <button 
                type="submit" 
                className="btn btn-primary w-100 d-flex align-items-center justify-content-center gap-2"
                disabled={loading}
              >
                {loading ? (
                  <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                ) : (
                  <Download size={18} />
                )}
                <span>{loading ? "Generating Report..." : "Export Report"}</span>
              </button>
            </form>

            {message && (
              <div className={`alert mt-4 d-flex align-items-center gap-2 ${message.includes("successfully") ? "alert-success" : "alert-warning"}`}>
                <AlertCircle size={18} />
                <div className="small">{message}</div>
              </div>
            )}
          </div>
        </div>

        {/* Analytics Summary */}
        <div className="col-12 col-lg-7">
          <div className="card kpi-card p-4 h-100">
            <div className="d-flex align-items-center gap-2 mb-4">
              <BarChart3 size={24} className="text-teal" style={{ color: 'var(--primary)' }} />
              <h5 className="mb-0">Quarterly Export Summary</h5>
            </div>

            <div className="row g-3 mb-4">
              <div className="col-sm-6">
                <div className="p-3 border rounded bg-light">
                  <span className="small text-muted d-block mb-1">Approved & Settled YTD</span>
                  <h4 className="mb-0 fw-bold text-teal" style={{ color: 'var(--primary)' }}>
                    {loadingSummary ? (
                      <span className="spinner-border spinner-border-sm text-teal" role="status"></span>
                    ) : (
                      `₹${approvedTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                    )}
                  </h4>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="p-3 border rounded bg-light">
                  <span className="small text-muted d-block mb-1">Pending Processing</span>
                  <h4 className="mb-0 fw-bold text-warning">
                    {loadingSummary ? (
                      <span className="spinner-border spinner-border-sm text-warning" role="status"></span>
                    ) : (
                      `₹${pendingTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                    )}
                  </h4>
                </div>
              </div>
            </div>

            <h6 className="fw-semibold mb-3">Audit Logs & Export Rules</h6>
            <div className="d-flex flex-column gap-2 text-muted small">
              <div className="p-2 border-start border-primary-subtle bg-light rounded-end">
                <strong>Rule 1:</strong> All exports are automatically logged in the System Audit Trail for anti-fraud reconciliation.
              </div>
              <div className="p-2 border-start border-warning-subtle bg-light rounded-end">
                <strong>Rule 2:</strong> Submitting false declarations or edited bill receipts via export overrides is a compliance violation.
              </div>
              <div className="p-2 border-start border-success-subtle bg-light rounded-end">
                <strong>Rule 3:</strong> Settlement reports are downloadable up to 3 financial years back.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
