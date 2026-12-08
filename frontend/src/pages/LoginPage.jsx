import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import PasswordInput from '../components/PasswordInput';

export default function LoginPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Forgot-password OTP state
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [devOtpPreview, setDevOtpPreview] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const resetMessages = () => {
    setError('');
    setSuccessMsg('');
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setPassword('');
    setConfirmPassword('');
    setOtp('');
    setOtpSent(false);
    setDevOtpPreview('');
    resetMessages();
  };

  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  const passwordStrength =
    password.length === 0
      ? ''
      : password.length < 6
      ? 'Too short (min 6 characters)'
      : password.length >= 10 && /[A-Z]/.test(password) && /\d/.test(password)
      ? 'Strong password'
      : 'Good password';

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    resetMessages();

    if (mode === 'register') {
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/auth/register' : '/auth/login';
      const payload =
        mode === 'register'
          ? { name, email, password, phone }
          : { email, password };

      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: payload,
      });

      const user = data.customer || data.user;
      login({
        customer: user,
        token: data.token,
        role: user?.role || 'customer',
      });

      if (user?.role === 'agent') {
        navigate('/agent');
      } else if (user?.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/my-parcels');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    resetMessages();
    setSubmitting(true);

    try {
      const data = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: { email },
      });
      setOtpSent(true);
      setResendCooldown(30);
      setSuccessMsg(data.message || 'OTP sent to your registered email.');
      if (data.devOtp) {
        setDevOtpPreview(data.devOtp);
      }
    } catch (err) {
      setError(err.message || 'Unable to send OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    resetMessages();

    if (password.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: { email, otp, newPassword: password },
      });
      setMode('login');
      setOtpSent(false);
      setOtp('');
      setDevOtpPreview('');
      setPassword('');
      setConfirmPassword('');
      setSuccessMsg(data.message || 'Password updated! You can sign in now.');
    } catch (err) {
      setError(err.message || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="card auth-card">
        <h1>
          {mode === 'register'
            ? 'Create Customer Account'
            : mode === 'forgot'
            ? 'Reset Password via OTP'
            : 'Welcome to SwiftParcel'}
        </h1>
        <p className="card-subtitle">
          {mode === 'forgot'
            ? 'Verify your registered email with a 6-digit OTP to set a new password.'
            : 'Book regional courier shipments and track real-time delivery status.'}
        </p>

        {mode !== 'forgot' && (
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Register
            </button>
          </div>
        )}

        {error && <div className="alert-error">{error}</div>}
        {successMsg && <div className="alert-success">{successMsg}</div>}
        {devOtpPreview && mode === 'forgot' && (
          <div className="otp-dev-box">
            <span>
              Dev Mode OTP Preview: <strong>{devOtpPreview}</strong>
            </span>
            <button
              type="button"
              className="chip-btn"
              onClick={() => setOtp(devOtpPreview)}
            >
              Auto-fill OTP
            </button>
          </div>
        )}

        {mode !== 'forgot' ? (
          <form onSubmit={handleAuthSubmit}>
            {mode === 'register' && (
              <>
                <div className="form-group">
                  <label htmlFor="name">Full Name</label>
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="phone">Phone (10 digits)</label>
                  <input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <PasswordInput
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              />
              {mode === 'register' && passwordStrength && (
                <div
                  className={`field-hint ${
                    password.length < 6 ? 'err' : 'ok'
                  }`}
                >
                  {passwordStrength}
                </div>
              )}
            </div>

            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <PasswordInput
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                />
                {passwordsMatch && (
                  <div className="field-hint ok">Passwords match ✓</div>
                )}
                {passwordsMismatch && (
                  <div className="field-hint err">Passwords do not match</div>
                )}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.35rem' }}
              disabled={submitting}
            >
              {submitting
                ? 'Please wait...'
                : mode === 'register'
                ? 'Create Account'
                : 'Sign In'}
            </button>

            <div className="auth-footer-links">
              {mode === 'login' ? (
                <>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => switchMode('forgot')}
                  >
                    Forgot password?
                  </button>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => switchMode('register')}
                  >
                    New customer? Register
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => switchMode('login')}
                >
                  Already registered? Sign In
                </button>
              )}
            </div>
          </form>
        ) : !otpSent ? (
          <form onSubmit={handleSendOtp}>
            <div className="form-group">
              <label htmlFor="forgotEmail">Registered Email Address</label>
              <input
                id="forgotEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting}
            >
              {submitting ? 'Sending OTP...' : 'Send 6-Digit OTP'}
            </button>
            <div className="auth-footer-links">
              <button
                type="button"
                className="text-btn"
                onClick={() => switchMode('login')}
              >
                ← Back to Sign In
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResetPassword}>
            <div className="form-group">
              <label htmlFor="otpCode">6-Digit OTP</label>
              <input
                id="otpCode"
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit OTP"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="newPassword">New Password</label>
              <PasswordInput
                id="newPassword"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                autoComplete="new-password"
              />
            </div>
            <div className="form-group">
              <label htmlFor="confirmNewPassword">Confirm New Password</label>
              <PasswordInput
                id="confirmNewPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                autoComplete="new-password"
              />
              {passwordsMatch && (
                <div className="field-hint ok">Passwords match ✓</div>
              )}
              {passwordsMismatch && (
                <div className="field-hint err">Passwords do not match</div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting}
            >
              {submitting ? 'Updating Password...' : 'Verify OTP & Reset Password'}
            </button>

            <div className="auth-footer-links">
              <button
                type="button"
                className="text-btn"
                disabled={resendCooldown > 0 || submitting}
                onClick={handleSendOtp}
              >
                {resendCooldown > 0
                  ? `Resend OTP in ${resendCooldown}s`
                  : 'Resend OTP'}
              </button>
              <button
                type="button"
                className="text-btn"
                onClick={() => switchMode('login')}
              >
                ← Back to Sign In
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
