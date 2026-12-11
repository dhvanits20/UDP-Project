import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import axios from 'axios';
import { API_BASE, saveAuthSession } from '../../utils/gameHelpers';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '', remember: false });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await axios.post(`${API_BASE}/api/auth/login`, formData);
      const { token, _id, name, email, role, avatar, coins, active_avatar_border, vip_badge, studio_name } = response.data;
      const user = { _id, name, email, role, avatar: avatar || '', coins: coins || 0, active_avatar_border: Boolean(active_avatar_border), vip_badge: Boolean(vip_badge), studio_name };

      saveAuthSession(token, user);

      // Redirect based on role
      if (user.role === 'admin') navigate('/admin/dashboard');
      else if (user.role === 'developer') navigate('/developer/dashboard');
      else navigate('/user/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid login credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <section className="page-top-section set-bg" style={{ backgroundImage: "url('/assets/img/page-top-bg/4.jpg')" }}>
        <div className="page-info">
          <h2>Login</h2>
          <div className="site-breadcrumb">
            <Link to="/">Home</Link> /
            <span>Login</span>
          </div>
        </div>
      </section>

      <section className="contact-page">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="section-title text-white" style={{ marginBottom: '26px' }}>
                <h2>Login to your account</h2>
              </div>
              <form className="contact-form" onSubmit={handleSubmit}>
                <div className="row">
                  <div className="col-md-6">
                    <input
                      type="email"
                      placeholder="Email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      autoFocus
                    />
                  </div>
                  <div className="col-md-6 d-none d-md-block">&nbsp;</div>
                  <div className="col-md-6">
                    <input
                      type="password"
                      placeholder="Password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                    />
                    {error && (
                      <span className="text-danger d-block mb-2">
                        <strong>{error}</strong>
                      </span>
                    )}
                    <div className="mt-2 mb-3">
                      <Link to="/forgot-password" style={{ fontSize: '0.95rem', color: '#f472b6', fontWeight: 700, textDecoration: 'underline' }}>
                        Forgot Password?
                      </Link>
                    </div>
                  </div>
                  <div className="col-lg-12">
                    <label
                      htmlFor="remember"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '10px',
                        marginBottom: '22px',
                        cursor: 'pointer',
                        color: '#fff',
                        fontSize: '15px',
                        fontWeight: 500
                      }}
                    >
                      <input
                        type="checkbox"
                        name="remember"
                        id="remember"
                        checked={formData.remember}
                        onChange={handleChange}
                        style={{
                          position: 'static',
                          margin: 0,
                          padding: 0,
                          width: '18px',
                          height: '18px',
                          accentColor: '#d946ef',
                          cursor: 'pointer'
                        }}
                      />
                      <span>Remember Me</span>
                    </label>
                    <div>
                      <button className="site-btn" type="submit" disabled={loading}>
                        {loading ? 'Logging in...' : 'Login'} <img src="/assets/img/icons/double-arrow.png" alt="#" />
                      </button>
                    </div>
                    <div className="mt-3">
                      <span className="text-white">New Player? </span>
                      <Link to="/register" style={{ color: '#f472b6', fontWeight: 700, textDecoration: 'underline' }}>Create Account</Link>
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Login;
