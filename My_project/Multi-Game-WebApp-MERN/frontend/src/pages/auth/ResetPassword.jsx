import React, { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import axios from 'axios';
import { API_BASE } from '../../utils/gameHelpers';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState(null); // 'success' | 'error'
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    setMessage('');

    if (password.length < 6) {
      setStatus('error');
      setMessage('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setStatus('error');
      setMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/api/auth/reset/${token}`, { password });
      setStatus('success');
      setMessage(res.data.message || 'Password reset successfully!');
      // Redirect to login after 2 seconds
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.message || 'Invalid or expired reset link. Please request a new one.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <section
        className="page-top-section set-bg"
        style={{ backgroundImage: "url('/assets/img/page-top-bg/4.jpg')" }}
      >
        <div className="page-info">
          <h2>Reset Password</h2>
          <div className="site-breadcrumb">
            <Link to="/">Home</Link> / <Link to="/login">Login</Link> /{' '}
            <span>Reset Password</span>
          </div>
        </div>
      </section>

      <section className="contact-page">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-6 col-md-8">
              <div className="section-title text-white">
                <h2>Set New Password</h2>
                <p className="text-white-50" style={{ fontSize: '0.95rem', marginTop: '10px' }}>
                  Enter your new password below. Make sure it's at least 6 characters.
                </p>
              </div>

              {status === 'success' ? (
                <div
                  style={{
                    background: 'rgba(0,200,100,0.15)',
                    border: '1px solid #00c864',
                    borderRadius: '10px',
                    padding: '24px',
                    textAlign: 'center',
                    color: '#fff',
                  }}
                >
                  <div style={{ fontSize: '3rem', marginBottom: '10px' }}>✅</div>
                  <h4 style={{ color: '#00c864' }}>Password Reset!</h4>
                  <p style={{ color: '#ccc', marginBottom: '10px' }}>{message}</p>
                  <p style={{ color: '#aaa', fontSize: '0.9rem' }}>Redirecting to login page...</p>
                </div>
              ) : (
                <form className="contact-form" onSubmit={handleSubmit}>
                  <div className="row">
                    <div className="col-12">
                      <input
                        type="password"
                        placeholder="New Password (min. 6 characters)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={loading}
                        autoFocus
                      />
                    </div>
                    <div className="col-12">
                      <input
                        type="password"
                        placeholder="Confirm New Password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        disabled={loading}
                      />
                      {status === 'error' && (
                        <span className="text-danger d-block mb-3">
                          <strong>{message}</strong>
                        </span>
                      )}
                    </div>
                    <div className="col-12">
                      <button className="site-btn" type="submit" disabled={loading}>
                        {loading ? 'Resetting...' : 'Reset Password'}{' '}
                        <img src="/assets/img/icons/double-arrow.png" alt="" />
                      </button>
                      <div className="mt-3">
                        <span className="text-white">Remember your password? </span>
                        <Link to="/login" className="text-primary font-weight-bold">
                          Back to Login
                        </Link>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {/* Invalid token hint */}
              {status === 'error' && message.toLowerCase().includes('invalid') && (
                <div className="mt-3 text-center">
                  <Link to="/forgot-password" className="text-primary">
                    Request a new reset link →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default ResetPassword;
