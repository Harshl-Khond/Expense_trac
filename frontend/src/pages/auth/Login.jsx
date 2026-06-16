import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import authApi from '../../api/authApi';
import { Eye, EyeOff, Mail, Lock, Key } from 'lucide-react';

const Login = () => {
  const { login, loginViaOtp } = useAuth();
  const navigate = useNavigate();
  
  // State
  const [isOtpMode, setIsOtpMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const getDashboardPath = (role) => {
    const roleRedirects = {
      EMPLOYEE: '/employee/dashboard',
      MANAGER: '/manager/dashboard',
      FINANCE: '/finance/dashboard',
      AUDITOR: '/auditor/dashboard',
      ADMIN: '/admin/dashboard'
    };
    return roleRedirects[role] || '/login';
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        setError(detail);
      } else if (Array.isArray(detail)) {
        const errorMsg = detail.map(item => `${item.loc[item.loc.length - 1]}: ${item.msg}`).join(', ');
        setError(errorMsg);
      } else {
        setError('Invalid email or password.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await authApi.loginOtpRequest(email);
      setOtpSent(true);
      setInfo('An OTP has been sent to your email. Check your inbox (or backend logs).');
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        setError(detail);
      } else if (Array.isArray(detail)) {
        const errorMsg = detail.map(item => `${item.loc[item.loc.length - 1]}: ${item.msg}`).join(', ');
        setError(errorMsg);
      } else {
        setError('Failed to send login OTP.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await loginViaOtp(email, otpCode);
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        setError(detail);
      } else if (Array.isArray(detail)) {
        const errorMsg = detail.map(item => `${item.loc[item.loc.length - 1]}: ${item.msg}`).join(', ');
        setError(errorMsg);
      } else {
        setError('Invalid or expired OTP.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Check if there is a remembered email on load
  React.useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedEmail');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1 fs-3">
          {isOtpMode ? 'Sign In with OTP' : 'Welcome to login system'}
        </h2>
        <p className="text-muted small">
          {isOtpMode ? 'Verify your OTP code below' : 'Sign in by entering the information below'}
        </p>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}
      {info && <div className="alert alert-info py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#EBF5FF', color: '#1E429F' }}>{info}</div>}

      <div className="mb-3 d-flex justify-content-end">
        <button 
          onClick={() => {
            setIsOtpMode(!isOtpMode);
            setOtpSent(false);
            setError('');
            setInfo('');
          }}
          className="btn btn-link p-0 small text-decoration-none fw-semibold"
          style={{ color: '#8B5CF6', fontSize: '0.85rem' }}
        >
          {isOtpMode ? 'Use Password login' : 'Use OTP Code login'}
        </button>
      </div>

      {!isOtpMode ? (
        /* Password Login Form */
        <form onSubmit={handlePasswordLogin}>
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
          
          <div className="mb-3">
            <div className="premium-input-group">
              <span className="input-group-text">
                <Lock size={18} />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="input-group-text border-0 bg-transparent p-0 ms-2"
                onClick={() => setShowPassword(!showPassword)}
                style={{ cursor: 'pointer' }}
              >
                {showPassword ? <EyeOff size={18} className="text-muted" /> : <Eye size={18} className="text-muted" />}
              </button>
            </div>
          </div>

          <div className="d-flex justify-content-between align-items-center mb-4 px-2" style={{ fontSize: '0.85rem' }}>
            <div className="form-check">
              <input
                type="checkbox"
                className="form-check-input cursor-pointer"
                id="rememberMeCheck"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <label className="form-check-label text-muted cursor-pointer" htmlFor="rememberMeCheck">
                Remember me
              </label>
            </div>
            <Link to="/forgot-password" style={{ color: '#9CA3AF' }} className="text-decoration-none fw-medium hover-underline">
              Forgot Password?
            </Link>
          </div>

          <div className="d-flex align-items-center gap-4 mt-4">
            <button type="submit" className="btn btn-primary px-5 py-2.5 rounded-pill shadow-lg" style={{ backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' }} disabled={loading}>
              {loading ? 'Signing In...' : 'Login'}
            </button>
            <Link to="/register" style={{ color: '#9CA3AF' }} className="text-decoration-none fw-bold small hover-primary">
              Sign up
            </Link>
          </div>
        </form>
      ) : (
        /* OTP Login Form */
        <div>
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
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="d-flex align-items-center gap-4 mt-4">
                <button type="submit" className="btn btn-primary px-4 py-2.5 rounded-pill shadow-lg" style={{ backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' }} disabled={loading}>
                  {loading ? 'Sending OTP...' : 'Send Login OTP'}
                </button>
                <Link to="/register" style={{ color: '#9CA3AF' }} className="text-decoration-none fw-bold small hover-primary">
                  Sign up
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtpLogin}>
              <div className="mb-4">
                <label className="form-label small text-muted text-center d-block mb-3">
                  Please enter the 6-digit OTP code sent to your email.
                </label>
                <div className="premium-input-group">
                  <span className="input-group-text">
                    <Key size={18} />
                  </span>
                  <input
                    type="text"
                    maxLength="6"
                    className="form-control text-center tracking-widest fs-5 fw-bold"
                    placeholder="000000"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="d-flex align-items-center gap-4 mt-4">
                <button type="submit" className="btn btn-primary px-4 py-2.5 rounded-pill shadow-lg" style={{ backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' }} disabled={loading}>
                  {loading ? 'Verifying...' : 'Verify & Sign In'}
                </button>
                <Link to="/register" style={{ color: '#9CA3AF' }} className="text-decoration-none fw-bold small hover-primary">
                  Sign up
                </Link>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

export default Login;
