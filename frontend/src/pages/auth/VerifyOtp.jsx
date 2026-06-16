import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Mail } from 'lucide-react';

const VerifyOtp = () => {
  const { verifyRegistrationOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Get state parameters
  const stateEmail = location.state?.email || '';
  const purpose = location.state?.purpose || 'REGISTRATION';

  const [email, setEmail] = useState(stateEmail);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!stateEmail) {
      setError('Please specify your email and the verification code sent to you.');
    }
  }, [stateEmail]);

  const getDashboardPath = (role) => {
    const roleRedirects = {
      EMPLOYEE: '/employee/dashboard',
      MANAGER: '/manager/dashboard',
      FINANCE: '/finance/dashboard',
      AUDITOR: '/auditor/dashboard'
    };
    return roleRedirects[role] || '/login';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (otp.length !== 6) {
      setError('OTP must be exactly 6 digits');
      return;
    }

    setLoading(true);
    try {
      const user = await verifyRegistrationOtp(email, otp);
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid or expired activation OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <h3 className="fw-bold text-dark mb-1 fs-3">Verify Your Account</h3>
      <p className="text-muted small mb-4">Complete your registration credentials</p>
      
      {error && <div className="alert alert-danger py-2.5 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}

      <form onSubmit={handleSubmit}>
        {!stateEmail && (
          <div className="mb-3">
            <div className="premium-input-group">
              <span className="input-group-text">
                <Mail size={18} />
              </span>
              <input
                type="email"
                className="form-control"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>
        )}

        <div className="mb-4">
          <label className="form-label small text-muted text-center d-block mb-3 leading-relaxed">
            Enter the 6-digit verification code sent to:<br />
            <strong className="text-primary fs-6" style={{ color: '#8B5CF6' }}>{email || 'your registered email'}</strong>
          </label>
          <div className="premium-input-group">
            <input
              type="text"
              maxLength="6"
              className="form-control text-center tracking-widest fs-4 fw-bold"
              placeholder="000000"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
              autoFocus
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary w-100 py-2.5 rounded-pill shadow" style={{ backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' }} disabled={loading}>
          {loading ? 'Activating...' : 'Verify OTP & Activate'}
        </button>
      </form>

      <div className="text-center border-top border-secondary pt-4 mt-4 small">
        <button 
          onClick={() => navigate('/login')} 
          className="btn btn-link text-decoration-none text-muted small p-0 fw-semibold"
        >
          Cancel and return to Login
        </button>
      </div>
    </div>
  );
};

export default VerifyOtp;

