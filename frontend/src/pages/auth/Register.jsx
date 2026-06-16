import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { User, Mail, Shield, Lock } from 'lucide-react';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('EMPLOYEE');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await register({
        full_name: fullName,
        email,
        password,
        confirm_password: confirmPassword,
        role
      });
      // Redirect to OTP verification page
      navigate('/verify-otp', { state: { email, purpose: 'REGISTRATION' } });
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        setError(detail);
      } else if (Array.isArray(detail)) {
        const errorMsg = detail.map(item => `${item.loc[item.loc.length - 1]}: ${item.msg}`).join(', ');
        setError(errorMsg);
      } else {
        setError('Registration failed. Check your inputs.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1 fs-3">Welcome to register system</h2>
        <p className="text-muted small">Sign up by entering the information below</p>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 rounded-3 small border-0 mb-3" style={{ background: '#FDF2F2', color: '#9B1C1C' }}>{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <div className="premium-input-group">
            <span className="input-group-text">
              <User size={18} />
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="mb-3">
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

        <div className="mb-3">
          <div className="premium-input-group">
            <span className="input-group-text">
              <Lock size={18} />
            </span>
            <input
              type="password"
              className="form-control"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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

        <div className="d-flex align-items-center gap-4 mt-4">
          <button type="submit" className="btn btn-primary px-5 py-2.5 rounded-pill shadow-lg" style={{ backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' }} disabled={loading}>
            {loading ? 'Submitting...' : 'Register'}
          </button>
          <Link to="/login" style={{ color: '#9CA3AF' }} className="text-decoration-none fw-bold small hover-primary">
            Sign in
          </Link>
        </div>
      </form>
    </div>
  );
};

export default Register;
