import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import authApi from '../../api/authApi';
import { Mail, Key, Lock } from 'lucide-react';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  // State
  const [email, setEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const emailParam = searchParams.get('email');
    const otpParam = searchParams.get('otp');
    if (emailParam) {
      setEmail(emailParam);
    }
    if (otpParam) {
      setOtp(otpParam);
      setOtpSent(true);
      setInfo('Activation details pre-filled. Please enter your new password to verify and activate your account.');
    }
  }, [searchParams]);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setOtpSent(true);
      setInfo('If the email is registered, a password reset OTP has been sent.');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPassword(email, otp, newPassword, confirmPassword);
      setInfo('Password updated successfully. Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to reset password. Verify OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <h3 className="fw-bold text-dark mb-1 fs-3">Reset Password</h3>
      <p className="text-muted small mb-4">Recover your account credentials</p>

      {error && <div className="alert alert-danger py-2.5 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}
      {info && <div className="alert alert-info py-2.5 px-3 rounded-3 small border-0 mb-3" style={{ background: '#EBF5FF', color: '#1E429F' }}>{info}</div>}

      {!otpSent ? (
        <form onSubmit={handleRequestOtp}>
          <div className="mb-4">
            <div className="premium-input-group">
              <span className="input-group-text">
                <Mail size={18} />
              </span>
              <input
                type="email"
                className="form-control"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary w-100 py-2.5 rounded-pill shadow" style={{ backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' }} disabled={loading}>
            {loading ? 'Sending OTP...' : 'Send Password Reset OTP'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword}>
          <div className="mb-3">
            <div className="premium-input-group">
              <span className="input-group-text">
                <Key size={18} />
              </span>
              <input
                type="text"
                maxLength="6"
                className="form-control text-center tracking-widest fw-bold"
                placeholder="OTP Code"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="mb-3">
            <div className="premium-input-group">
              <span className="input-group-text">
                <Lock size={18} />
              </span>
              <input
                type="password"
                className="form-control"
                placeholder="New Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="mb-4">
            <div className="premium-input-group">
              <span className="input-group-text">
                <Lock size={18} />
              </span>
              <input
                type="password"
                className="form-control"
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-100 py-2.5 rounded-pill shadow" style={{ backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' }} disabled={loading}>
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}

      <div className="text-center border-top border-secondary pt-4 mt-4 small">
        <Link to="/login" style={{ color: '#8B5CF6' }} className="fw-bold text-decoration-none hover-primary">
          Back to Login
        </Link>
      </div>
    </div>
  );
};

export default ForgotPassword;

