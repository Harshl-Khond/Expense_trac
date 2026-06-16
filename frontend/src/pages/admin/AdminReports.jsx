import React, { useState } from 'react';
import adminApi from '../../api/adminApi';
import { FileSpreadsheet, Download, FileText, AlertCircle, HelpCircle } from 'lucide-react';

const AdminReports = () => {
  const [downloading, setDownloading] = useState(null);
  const [error, setError] = useState('');

  const reportOptions = [
    {
      type: 'USERS',
      title: 'Users & Accounts Report',
      description: 'Contains full name, email address, role, account status (ACTIVE, PENDING, LOCKED), verification state, and created timestamp for all users.',
      icon: <FileSpreadsheet className="text-primary" size={24} />
    },
    {
      type: 'ROLES',
      title: 'Role & Permissions Mapping',
      description: 'Lists all system roles and their assigned permission code authorizations. Useful for access verification and compliance checks.',
      icon: <FileSpreadsheet className="text-success" size={24} />
    },
    {
      type: 'ACTIVITIES',
      title: 'System Activity Logs',
      description: 'A comprehensive dump of all audit log events including timestamp, user executing the action, module, action text description, and client IP address.',
      icon: <FileText className="text-warning" size={24} />
    },
    {
      type: 'SECURITY',
      title: 'Login & Lockout Security Report',
      description: 'Highlights user accounts with failed login attempts, locked status, failed OTP entry events, and suspicious login activities.',
      icon: <FileSpreadsheet className="text-danger" size={24} />
    },
    {
      type: 'SYSTEM',
      title: 'System Settings Configuration',
      description: 'Outputs a list of current active global settings including SMTP servers, company name, local currency, session time limits, and OTP configurations.',
      icon: <HelpCircle className="text-info" size={24} />
    }
  ];

  const handleDownload = async (reportType) => {
    setDownloading(reportType);
    setError('');
    try {
      const blob = await adminApi.downloadReport(reportType);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `admin_report_${reportType.toLowerCase()}_${Math.floor(Date.now() / 1000)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      setError(`Failed to download report: ${err.message}`);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">System Control Report Center</h4>
          <p className="text-muted small mb-0">Export platform audit data, user registry profiles, security audit tables, and configurations to CSV</p>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}

      <div className="row g-4">
        {reportOptions.map(rep => (
          <div className="col-12 col-md-6" key={rep.type}>
            <div className="card border-0 shadow-sm bg-white p-4 h-100 d-flex flex-row align-items-start gap-3 hover-shadow" style={{ borderRadius: '16px', border: '1px solid var(--border-color)' }}>
              <div className="p-3 bg-light rounded-3">{rep.icon}</div>
              <div className="flex-grow-1">
                <h6 className="fw-bold text-dark mb-1">{rep.title}</h6>
                <p className="text-muted small mb-3">{rep.description}</p>
                <button 
                  className="btn btn-primary btn-sm py-1.5 px-3 border-0 d-flex align-items-center gap-1.5 mt-2"
                  disabled={downloading !== null}
                  onClick={() => handleDownload(rep.type)}
                >
                  {downloading === rep.type ? (
                    <span className="spinner-border spinner-border-sm" role="status"></span>
                  ) : (
                    <Download size={14} />
                  )}
                  Export CSV Data
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminReports;
