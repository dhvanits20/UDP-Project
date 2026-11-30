import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import axios from 'axios';
import { API_BASE } from '../../utils/gameHelpers';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState(null); // 'success' | 'error'
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    setMessage('');

    try {
      const res = await axios.post(`${API_BASE}/api/auth/forgot-password`, { email });
      setStatus('success');
      setMessage(res.data.message || 'If that email exists, a reset link has been sent.');
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.message || 'Something went wrong. Please try again.');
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
          <h2>Forgot Password</h2>
          <div className="site-breadcrumb">
            <Link to="/">Home</Link> / <Link to="/login">Login</Link> /{' '}
            <span>Forgot Password</span>
          </div>
        </div>
      </section>

      <section className="contact-page">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-6 col-md-8">
              <div className="section-title text-white">
                <h2>Reset Your Password</h2>
                <p className="text-white-50" style={{ fontSize: '0.95rem', marginTop: '10px' }}>
                  Enter your registered email address and we'll send you a link to reset your password.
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
                  <div style={{ fontSize: '3rem', marginBottom: '10px' }}>📧</div>
                  <h4 style={{ color: '#00c864' }}>Email Sent!</h4>
                  <p style={{ color: '#ccc', marginBottom: '20px' }}>{message}</p>
                  <p style={{ color: '#ccc', fontSize: '0.9rem' }}>
                    Check your inbox (and spam folder). The link expires in <strong>1 hour</strong>.
                  </p>
                  <Link to="/login" className="site-btn" style={{ marginTop: '10px', display: 'inline-block' }}>
                    Back to Login
                  </Link>
                </div>
              ) : (
                <form className="contact-form" onSubmit={handleSubmit}>
                  <div className="row">
                    <div className="col-12">
                      <input
                        type="email"
                        placeholder="Your registered email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoFocus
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
                        {loading ? 'Sending...' : 'Send Reset Link'}{' '}
                        <img src="/assets/img/icons/double-arrow.png" alt="" />
                      </button>
                      <div className="mt-3">
                        <span className="text-white">Remembered it? </span>
                        <Link to="/login" className="text-primary font-weight-bold">
                          Back to Login
                        </Link>
                      </div>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default ForgotPassword;
