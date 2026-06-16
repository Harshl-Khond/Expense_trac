import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/apiClient';
import { User, CreditCard, Shield, AlertTriangle, CheckCircle, Upload } from 'lucide-react';

const Profile = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('personal');
  
  // Profile state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [managerId, setManagerId] = useState('');
  const [managers, setManagers] = useState([]);
  
  // Bank state
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [upiId, setUpiId] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Status/Alerts
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [policyWarning, setPolicyWarning] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await apiClient.get('/profile/');
        const data = res.data;
        setFullName(data.full_name || '');
        setEmail(data.email || '');
        setManagerId(data.manager_id || '');
        
        if (data.bank_profile) {
          setMobileNumber(data.bank_profile.mobile_number || '');
          setBankName(data.bank_profile.bank_name || '');
          setAccountNumber(data.bank_profile.account_number || '');
          setIfscCode(data.bank_profile.ifsc_code || '');
          setUpiId(data.bank_profile.upi_id || '');
          setAvatarUrl(data.bank_profile.avatar_url || '');
        }
      } catch (err) {
        console.error("Failed to load profile details", err);
        setErrorMsg("Could not load profile information.");
      }
    };

    const fetchManagersList = async () => {
      try {
        const res = await apiClient.get('/users/managers');
        setManagers(res.data || []);
      } catch (err) {
        console.error("Failed to fetch managers list", err);
      }
    };

    fetchProfile();
    fetchManagersList();
  }, []);

  const handlePersonalSubmit = async (e) => {
    e.preventDefault();
    setSaveSuccess(false);
    setErrorMsg('');
    try {
      // 1. Update bank profile fields
      await apiClient.put('/profile/', {
        mobile_number: mobileNumber,
        avatar_url: avatarUrl
      });
      // 2. Update user manager
      await apiClient.put('/users/me', {
        manager_id: managerId ? parseInt(managerId) : null
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || "Failed to save personal info.");
    }
  };

  const handleBankSubmit = async (e) => {
    e.preventDefault();
    setSaveSuccess(false);
    setErrorMsg('');
    setPolicyWarning('');

    // Pre-submit check for compliance words
    const sensitiveRegex = /passbook|aadhaar|pan|statement|pass book/i;
    if (sensitiveRegex.test(accountNumber) || sensitiveRegex.test(bankName)) {
      setPolicyWarning("Compliance Violation: Direct passbook/PAN/Aadhaar references are restricted in bank fields. Please enter only numeric/text details.");
      return;
    }

    try {
      await apiClient.put('/profile/', {
        bank_name: bankName,
        account_number: accountNumber,
        ifsc_code: ifscCode,
        upi_id: upiId
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || "Failed to save bank info.");
    }
  };

  const handleFileChange = (e) => {
    // Prevent document uploads like passbook, pan, aadhaar
    const file = e.target.files[0];
    if (file) {
      const fileName = file.name.toLowerCase();
      if (fileName.includes("passbook") || fileName.includes("pan") || fileName.includes("aadhaar") || fileName.includes("statement")) {
        setPolicyWarning("Security Warning: Upload of Passbook scans, PAN cards, or Aadhaar is strictly prohibited due to HRMS data security policies. Please enter details as text instead.");
        e.target.value = null; // Reset input
        return;
      }
      
      // Simulate avatar upload
      setAvatarUrl(URL.createObjectURL(file));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    }
  };

  return (
    <div className="container-fluid py-4">
      <div className="row">
        <div className="col-12 col-lg-4 mb-4">
          <div className="card kpi-card p-4 text-center">
            <div className="position-relative d-inline-block mx-auto mb-3">
              <div 
                className="rounded-circle bg-light d-flex align-items-center justify-content-center border"
                style={{ width: '120px', height: '120px', overflow: 'hidden' }}
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="w-100 h-100 object-fit-cover" />
                ) : (
                  <User size={60} className="text-secondary" />
                )}
              </div>
              <label 
                htmlFor="avatar-upload" 
                className="position-absolute bottom-0 end-0 bg-primary text-white rounded-circle p-2 cursor-pointer shadow"
                style={{ width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
              >
                <Upload size={16} />
                <input 
                  type="file" 
                  id="avatar-upload" 
                  className="d-none" 
                  accept="image/*" 
                  onChange={handleFileChange} 
                />
              </label>
            </div>
            
            <h5 className="mb-1">{fullName}</h5>
            <p className="text-muted small mb-2">{email}</p>
            <span className="badge bg-primary px-3 py-2 rounded-pill">{user?.role}</span>
            
            <hr className="my-4 text-muted" />
            
            <div className="text-start">
              <h6 className="fw-semibold text-uppercase font-size-xs text-muted mb-3">Compliance Reminders</h6>
              <div className="d-flex gap-2 mb-2">
                <AlertTriangle size={18} className="text-warning flex-shrink-0" />
                <p className="small mb-0 text-muted">Never upload images of PASSBOOKS, PAN, or Aadhaar cards. HRMS strictly monitors PII uploads.</p>
              </div>
              <div className="d-flex gap-2">
                <Shield size={18} className="text-success flex-shrink-0" />
                <p className="small mb-0 text-muted">Bank credentials must match user bank registration records for successful reimbursement disbursements.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-8">
          <div className="card kpi-card p-4">
            <div className="nav nav-pills mb-4 gap-2 border-bottom pb-3">
              <button 
                onClick={() => setActiveTab('personal')}
                className={`btn btn-sm ${activeTab === 'personal' ? 'btn-primary' : 'btn-outline-secondary'}`}
                style={{ borderRadius: '8px' }}
              >
                <User size={16} className="me-2" />
                Personal Details
              </button>
              <button 
                onClick={() => setActiveTab('bank')}
                className={`btn btn-sm ${activeTab === 'bank' ? 'btn-primary' : 'btn-outline-secondary'}`}
                style={{ borderRadius: '8px' }}
              >
                <CreditCard size={16} className="me-2" />
                Bank Information
              </button>
            </div>

            {saveSuccess && (
              <div className="alert alert-success d-flex align-items-center gap-2 mb-4" role="alert">
                <CheckCircle size={18} />
                <div>Profile details updated successfully!</div>
              </div>
            )}

            {errorMsg && (
              <div className="alert alert-danger mb-4" role="alert">
                {errorMsg}
              </div>
            )}

            {policyWarning && (
              <div className="alert alert-warning d-flex align-items-center gap-2 mb-4" role="alert">
                <AlertTriangle size={20} className="flex-shrink-0 text-warning" />
                <div><strong>Warning:</strong> {policyWarning}</div>
              </div>
            )}

            {activeTab === 'personal' && (
              <form onSubmit={handlePersonalSubmit}>
                <h5 className="mb-4">Profile Information</h5>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-muted">Full Name</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={fullName}
                      disabled
                    />
                    <div className="form-text">Change requests must be raised to Admin.</div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-muted">Corporate Email</label>
                    <input 
                      type="email" 
                      className="form-control" 
                      value={email}
                      disabled
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-muted">Mobile Number</label>
                    <input 
                      type="tel" 
                      className="form-control" 
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      placeholder="+91 XXXXX XXXXX"
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-muted">Reporting Manager</label>
                    <select 
                      className="form-select"
                      value={managerId}
                      onChange={(e) => setManagerId(e.target.value)}
                    >
                      <option value="">No Manager (None)</option>
                      {managers.map(m => (
                        <option key={m.id} value={m.id}>{m.full_name}</option>
                      ))}
                    </select>
                    <div className="form-text">Choose your designated corporate supervisor.</div>
                  </div>
                </div>
                <button type="submit" className="btn btn-primary mt-4">Save Changes</button>
              </form>
            )}

            {activeTab === 'bank' && (
              <form onSubmit={handleBankSubmit}>
                <div className="d-flex align-items-center justify-content-between mb-4">
                  <h5 className="mb-0">Bank Disbursement Credentials</h5>
                  <span className="badge bg-warning text-dark d-flex align-items-center gap-1">
                    <Shield size={12} /> Verification Active
                  </span>
                </div>
                
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-muted">Bank Name</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="e.g. HDFC Bank, ICICI Bank"
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-muted">Account Number</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      placeholder="XXXX XXXX XXXX XXXX"
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-muted">IFSC Code</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                      placeholder="HDFC0000123"
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-muted">UPI ID (Optional)</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="username@bank"
                    />
                  </div>
                </div>

                <div className="mt-4 p-3 bg-light border border-warning rounded d-flex gap-3">
                  <AlertTriangle className="text-warning flex-shrink-0" size={20} />
                  <div>
                    <h6 className="mb-1 fw-bold text-dark" style={{ fontSize: '0.9rem' }}>HRMS Anti-Fraud Compliance Notice</h6>
                    <p className="small mb-0 text-muted">
                      Please enter bank credentials manually. Never copy/paste keywords relating to document proofs or upload check/passbook scans.
                    </p>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary mt-4">Update Bank Credentials</button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
