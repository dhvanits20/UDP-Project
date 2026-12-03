import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import ChatBot from './ChatBot';

const Layout = ({ children }) => {
  const [guestLimitModal, setGuestLimitModal] = useState(false);

  useEffect(() => {
    const handleLimitReached = () => setGuestLimitModal(true);
    window.addEventListener('guest-limit-reached', handleLimitReached);
    return () => window.removeEventListener('guest-limit-reached', handleLimitReached);
  }, []);

  return (
    <>
      <div id="preloder" style={{ display: 'none' }}>
        <div className="loader"></div>
      </div>
      <Header />
      {children}
      <Footer />
      <ChatBot />

      {guestLimitModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(10, 3, 20, 0.82)',
          backdropFilter: 'blur(8px)',
          padding: '20px'
        }}>
          <div style={{
            background: 'linear-gradient(145deg, #1c082e 0%, #120420 100%)',
            border: '1px solid rgba(217, 70, 239, 0.5)',
            borderRadius: '20px',
            maxWidth: '460px',
            width: '100%',
            padding: '32px 28px',
            textAlign: 'center',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.85), 0 0 35px rgba(176, 27, 165, 0.3)',
            color: '#fff'
          }}>
            <div style={{ fontSize: '46px', marginBottom: '12px' }}>🔒</div>
            <div style={{
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: '20px',
              background: 'rgba(239, 68, 68, 0.16)',
              border: '1px solid rgba(239, 68, 68, 0.45)',
              color: '#fca5a5',
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
              marginBottom: '10px'
            }}>
              Guest Limit Reached (5 / 5 Plays)
            </div>
            <h3 style={{ color: '#fff', fontWeight: 800, fontSize: '22px', marginBottom: '10px' }}>
              Log In to Keep Playing!
            </h3>
            <p style={{ color: '#cbd5e1', fontSize: '14px', lineHeight: 1.6, marginBottom: '24px' }}>
              You have reached the <strong>5-game free limit</strong> for guests without login. Sign in or create a free player account to continue playing unlimited games, climb leaderboards, and earn Gamer Coins.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link
                to="/login"
                onClick={() => setGuestLimitModal(false)}
                className="site-btn"
                style={{ padding: '12px 24px', fontSize: '13px' }}
              >
                Login Now <img src="/assets/img/icons/double-arrow.png" alt="#" />
              </Link>
              <Link
                to="/register"
                onClick={() => setGuestLimitModal(false)}
                style={{
                  padding: '12px 20px',
                  fontSize: '13px',
                  fontWeight: 700,
                  borderRadius: '6px',
                  border: '1px solid rgba(255,255,255,0.25)',
                  color: '#fff',
                  textDecoration: 'none',
                  background: 'rgba(255,255,255,0.06)'
                }}
              >
                Create Account
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setGuestLimitModal(false)}
              style={{
                marginTop: '14px',
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default Layout;
