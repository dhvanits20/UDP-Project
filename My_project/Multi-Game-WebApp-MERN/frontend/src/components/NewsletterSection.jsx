import React, { useState } from 'react';
import axios from 'axios';
import { API_BASE } from '../utils/gameHelpers';

const NewsletterSection = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await axios.post(`${API_BASE}/api/contact/newsletter`, { email: cleaned });
      setFeedback({ type: 'success', text: res.data?.message || 'Subscribed to ENDGAME updates!' });
      if (!res.data?.alreadySubscribed) setEmail('');
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not subscribe right now.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="newsletter-section">
      <div className="container">
        <h2>Subscribe to our newsletter</h2>
        <form className="newsletter-form" onSubmit={handleSubscribe}>
          <input
            type="email"
            placeholder="ENTER YOUR E-MAIL"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button className="site-btn" type="submit" disabled={submitting}>
            {submitting ? 'subscribing...' : 'subscribe'} <img src="/assets/img/icons/double-arrow.png" alt="#" />
          </button>
        </form>
        {feedback && (
          <p
            style={{
              marginTop: '14px',
              textAlign: 'center',
              fontSize: '14px',
              fontWeight: 600,
              color: feedback.type === 'success' ? '#4ade80' : '#fca5a5'
            }}
          >
            {feedback.text}
          </p>
        )}
      </div>
    </section>
  );
};

export default NewsletterSection;
