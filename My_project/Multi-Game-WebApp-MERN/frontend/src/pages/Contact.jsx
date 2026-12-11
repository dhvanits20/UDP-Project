import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import NewsletterSection from '../components/NewsletterSection';
import axios from 'axios';
import { API_BASE, getStoredUser, clearAuthSession } from '../utils/gameHelpers';

const Contact = () => {
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [emailError, setEmailError] = useState('');
  const [status, setStatus] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(() => Boolean(localStorage.getItem('token') && getStoredUser()));

  const syncAuth = useCallback(() => {
    const token = localStorage.getItem('token');
    const u = getStoredUser();
    const authed = Boolean(token && u);
    setIsLoggedIn(authed);
    if (authed) {
      setFormData(prev => ({
        ...prev,
        name: prev.name || u.name || '',
        email: prev.email || u.email || ''
      }));
    }
  }, []);

  useEffect(() => {
    syncAuth();
    window.addEventListener('auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, [syncAuth]);

  const validateEmailFormat = (email) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return regex.test(email.trim());
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    if (name === 'email') {
      if (value.trim() && !validateEmailFormat(value)) {
        setEmailError('Please enter a valid email address');
      } else {
        setEmailError('');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem('token');
    const user = getStoredUser();
    if (!token || !user) {
      setIsLoggedIn(false);
      setStatus({ type: 'error', message: 'Please log in before sending a message.' });
      return;
    }

    if (!validateEmailFormat(formData.email)) {
      setEmailError('Please enter a valid email address');
      return;
    }
    setEmailError('');

    setIsSubmitting(true);
    setStatus(null);

    try {
      const res = await axios.post(
        `${API_BASE}/api/contact`,
        {
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          subject: formData.subject.trim(),
          message: formData.message.trim()
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setStatus({
        type: 'success',
        message: res.data.message || 'Your message has been sent directly to our inbox! We will get back to you shortly.'
      });
      setFormData(prev => ({ ...prev, subject: '', message: '' }));
    } catch (error) {
      if (error.response?.status === 401) {
        clearAuthSession();
        setIsLoggedIn(false);
      }
      setStatus({
        type: 'error',
        message: error.response?.data?.message || 'Failed to send message. Please try again later.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      <section className="page-top-section set-bg" style={{ backgroundImage: "url('/assets/img/page-top-bg/4.jpg')" }}>
        <div className="page-info">
          <h2>Contact</h2>
          <div className="site-breadcrumb">
            <Link to="/">Home</Link> /
            <span>Contact</span>
          </div>
        </div>
      </section>

      <section className="contact-page">
        <div className="container">
          <div className="map">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3672.502901452661!2d72.4842938!3d23.0039775!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x395e9b8849b389f1%3A0xc3c545f492b4742a!2sLJ%20University!5e0!3m2!1sen!2sin!4v1714588800000!5m2!1sen!2sin"
              style={{ border: 0, width: '100%', height: '400px' }}
              allowFullScreen
              title="Location Map"
            ></iframe>
          </div>
          <div className="row">
            <div className="col-lg-7 order-2 order-lg-1">
              {status?.type === 'success' && (
                <div className="alert alert-success" style={{ background: 'rgba(0, 255, 0, 0.1)', color: '#00ff00', padding: '15px', borderRadius: '5px', marginBottom: '20px' }}>
                  {status.message}
                </div>
              )}
              {status?.type === 'error' && (
                <div className="alert alert-danger" style={{ background: 'rgba(255, 0, 0, 0.1)', color: '#ff0000', padding: '15px', borderRadius: '5px', marginBottom: '20px' }}>
                  {status.message}
                </div>
              )}

              {!isLoggedIn ? (
                <div style={{
                  background: 'rgba(217, 70, 239, 0.1)',
                  border: '1px solid rgba(217, 70, 239, 0.4)',
                  borderRadius: '12px',
                  padding: '32px 24px',
                  marginBottom: '24px',
                  textAlign: 'center',
                }}>
                  <div style={{ fontSize: '42px', marginBottom: '12px' }}>🔒</div>
                  <h4 className="text-white" style={{ marginBottom: '10px', fontWeight: 700 }}>Login Required</h4>
                  <p style={{ color: '#e2dcf5', marginBottom: '20px', fontSize: '15px' }}>
                    You must be logged in to send us a message.
                  </p>
                  <Link
                    to="/login"
                    className="site-btn"
                    style={{ display: 'inline-block' }}
                  >
                    Login to Continue <img src="/assets/img/icons/double-arrow.png" alt="#" />
                  </Link>
                </div>
              ) : (
                <form className="contact-form" onSubmit={handleSubmit}>
                  <input type="text" name="name" placeholder="Your name" value={formData.name} onChange={handleChange} required />
                  <input type="email" name="email" placeholder="Your e-mail" value={formData.email} onChange={handleChange} required />
                  {emailError && (
                    <div style={{ color: '#ef4444', fontSize: '13px', margin: '-10px 0 15px 5px', fontWeight: 600 }}>
                      ⚠️ {emailError}
                    </div>
                  )}
                  <input type="text" name="subject" placeholder="Subject" value={formData.subject} onChange={handleChange} required />
                  <textarea name="message" placeholder="Message" value={formData.message} onChange={handleChange} required></textarea>
                  <button
                    className="site-btn"
                    type="submit"
                    disabled={isSubmitting}
                    style={isSubmitting ? { opacity: 0.7, cursor: 'not-allowed' } : {}}
                  >
                    {isSubmitting ? 'SENDING...' : 'Send message'}
                    <img src="/assets/img/icons/double-arrow.png" alt="#" />
                  </button>
                </form>
              )}
            </div>

            <div className="col-lg-5 order-1 order-lg-2 contact-text text-white">
              <h3>Howdy! Say hello</h3>
              <p>We would love to hear from you! Whether you have a question about our games, need assistance, or just want to share your feedback, our team is ready to help. Please fill out the form below or reach out to us directly, and we will get back to you as soon as possible.</p>
              <div className="cont-info">
                <div className="ci-icon"><img src="/assets/img/icons/location.png" alt="" /></div>
                <div className="ci-text">Nava vadaj, Ahmedabad, Gujarat, India</div>
              </div>
              <div className="cont-info">
                <div className="ci-icon"><img src="/assets/img/icons/phone.png" alt="" /></div>
                <div className="ci-text">+91 9998322429</div>
              </div>
              <div className="cont-info">
                <div className="ci-icon"><img src="/assets/img/icons/mail.png" alt="" /></div>
                <div className="ci-text">dhvanitcshah172006@gmail.com</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <NewsletterSection />
    </Layout>
  );
};

export default Contact;
