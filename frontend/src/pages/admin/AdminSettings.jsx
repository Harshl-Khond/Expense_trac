import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import { Settings, ShieldCheck, Mail, Check, AlertCircle } from 'lucide-react';

const AdminSettings = () => {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  
  // Tab states
  const [activeTab, setActiveTab] = useState('company');

  // Company Settings State
  const [companyName, setCompanyName] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [companyLogo, setCompanyLogo] = useState('');

  // Auth Settings State
  const [sessionTimeout, setSessionTimeout] = useState('60');
  const [otpExpiry, setOtpExpiry] = useState('300'); // default fallback

  // Email Settings State
  const [smtpServer, setSmtpServer] = useState('');
  const [smtpPort, setSmtpPort] = useState('');
  const [smtpEmail, setSmtpEmail] = useState('');
  const [smtpPassword, setSmtpPassword] = useState('');

  const fetchSettings = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getSettings();
      setSettings(data);
      
      // Load individual fields
      setCompanyName(data.COMPANY_NAME || 'Acme Corp Enterprise');
      setCurrency(data.CURRENCY || 'INR');
      setCompanyLogo(data.COMPANY_LOGO || '');
      setSessionTimeout(data.SESSION_TIMEOUT_MINUTES || '60');
      setOtpExpiry(data.OTP_EXPIRY_SECONDS || '300');
      setSmtpServer(data.SMTP_SERVER || '');
      setSmtpPort(data.SMTP_PORT || '');
      setSmtpEmail(data.SMTP_EMAIL || '');
      setSmtpPassword(data.SMTP_PASSWORD || '');
    } catch (err) {
      setError('Failed to fetch system configuration parameters.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    
    const payload = {
      COMPANY_NAME: companyName,
      CURRENCY: currency,
      COMPANY_LOGO: companyLogo,
      SESSION_TIMEOUT_MINUTES: sessionTimeout,
      OTP_EXPIRY_SECONDS: otpExpiry,
      SMTP_SERVER: smtpServer,
      SMTP_PORT: smtpPort,
      SMTP_EMAIL: smtpEmail,
      SMTP_PASSWORD: smtpPassword
    };

    try {
      await adminApi.updateSettings(payload);
      setInfo('System settings updated successfully.');
      fetchSettings();
    } catch (err) {
      setError('Failed to update system settings.');
    }
  };

  if (loading && Object.keys(settings).length === 0) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="spinner-border text-primary spinner-border-sm" role="status"></div>
      </div>
    );
  }

  return (
    <div className="container-fluid py-2 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">Global System Configurations</h4>
          <p className="text-muted small mb-0">Modify company naming brands, authentication session policies, and outgoing SMTP mail server credentials</p>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}
      {info && <div className="alert alert-info py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#EBF5FF', color: '#1E429F' }}>{info}</div>}

      <div className="row g-4">
        {/* Navigation Tabs */}
        <div className="col-12 col-md-3">
          <div className="card border-0 shadow-sm bg-white p-3" style={{ borderRadius: '16px' }}>
            <ul className="nav nav-pills flex-column gap-2 border-0">
              <li className="nav-item">
                <button 
                  className={`nav-link text-start w-100 py-2.5 px-3 border-0 rounded-3 d-flex align-items-center gap-2 ${
                    activeTab === 'company' ? 'bg-primary text-white fw-bold' : 'bg-transparent text-muted'
                  }`}
                  onClick={() => setActiveTab('company')}
                >
                  <Settings size={18} /> Company Branding
                </button>
              </li>
              <li className="nav-item">
                <button 
                  className={`nav-link text-start w-100 py-2.5 px-3 border-0 rounded-3 d-flex align-items-center gap-2 ${
                    activeTab === 'auth' ? 'bg-primary text-white fw-bold' : 'bg-transparent text-muted'
                  }`}
                  onClick={() => setActiveTab('auth')}
                >
                  <ShieldCheck size={18} /> Authentication Rules
                </button>
              </li>
              <li className="nav-item">
                <button 
                  className={`nav-link text-start w-100 py-2.5 px-3 border-0 rounded-3 d-flex align-items-center gap-2 ${
                    activeTab === 'email' ? 'bg-primary text-white fw-bold' : 'bg-transparent text-muted'
                  }`}
                  onClick={() => setActiveTab('email')}
                >
                  <Mail size={18} /> Outgoing SMTP Server
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Tab Content Panel */}
        <div className="col-12 col-md-9">
          <div className="card border-0 shadow-sm bg-white p-4" style={{ borderRadius: '16px', minHeight: '300px' }}>
            <form onSubmit={handleSaveSettings}>
              {activeTab === 'company' && (
                <div className="animate-fade-in">
                  <h6 className="fw-bold text-dark mb-4">Company Profile & Branding Settings</h6>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Company Registered Name</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required 
                      value={companyName} 
                      onChange={(e) => setCompanyName(e.target.value)} 
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Branding Logo URL</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={companyLogo} 
                      onChange={(e) => setCompanyLogo(e.target.value)} 
                      placeholder="https://company.com/logo.png"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Local Currency Code</label>
                    <select className="form-select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                      <option value="INR">Indian Rupee (INR - ₹)</option>
                      <option value="USD">US Dollar (USD - $)</option>
                      <option value="EUR">Euro (EUR - €)</option>
                      <option value="GBP">British Pound (GBP - £)</option>
                    </select>
                  </div>
                </div>
              )}

              {activeTab === 'auth' && (
                <div className="animate-fade-in">
                  <h6 className="fw-bold text-dark mb-4">Authentication, Lockout & Token Rules</h6>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Session Timeout Limit (Minutes)</label>
                    <input 
                      type="number" 
                      className="form-control" 
                      required 
                      min="5"
                      value={sessionTimeout} 
                      onChange={(e) => setSessionTimeout(e.target.value)} 
                    />
                    <div className="form-text small text-muted">Sessions expire automatically after this inactivity timer limit.</div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">One-Time Password (OTP) Expiry (Seconds)</label>
                    <input 
                      type="number" 
                      className="form-control" 
                      required 
                      min="60"
                      value={otpExpiry} 
                      onChange={(e) => setOtpExpiry(e.target.value)} 
                    />
                    <div className="form-text small text-muted">Registration, login, and password reset OTP validity duration.</div>
                  </div>
                </div>
              )}

              {activeTab === 'email' && (
                <div className="animate-fade-in">
                  <h6 className="fw-bold text-dark mb-4">SMTP Email Dispatch Settings</h6>
                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-8">
                      <label className="form-label small text-muted">SMTP Server Address</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        required 
                        value={smtpServer} 
                        onChange={(e) => setSmtpServer(e.target.value)} 
                        placeholder="smtp.mailgun.org" 
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small text-muted">SMTP Port</label>
                      <input 
                        type="number" 
                        className="form-control" 
                        required 
                        value={smtpPort} 
                        onChange={(e) => setSmtpPort(e.target.value)} 
                        placeholder="587" 
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">Authorized Sender Email Address</label>
                    <input 
                      type="email" 
                      className="form-control" 
                      required 
                      value={smtpEmail} 
                      onChange={(e) => setSmtpEmail(e.target.value)} 
                      placeholder="expenses@company.com" 
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">SMTP Authentication Password</label>
                    <input 
                      type="password" 
                      className="form-control" 
                      required 
                      value={smtpPassword} 
                      onChange={(e) => setSmtpPassword(e.target.value)} 
                      placeholder="••••••••••••" 
                    />
                  </div>
                </div>
              )}

              <div className="d-flex justify-content-end mt-4 border-top pt-3">
                <button type="submit" className="btn btn-primary py-2 px-4 border-0 d-flex align-items-center gap-1.5">
                  <Check size={16} /> Save Configuration Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
