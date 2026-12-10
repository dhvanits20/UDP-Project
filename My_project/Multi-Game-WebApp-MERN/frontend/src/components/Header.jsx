import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getStoredUser, clearAuthSession } from '../utils/gameHelpers';
import UserAvatar from './UserAvatar';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/games', label: 'Games' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/reviews', label: 'Reviews' },
  { to: '/news', label: 'News' },
  { to: '/contact', label: 'Contact' },
  { to: '/developer/register', label: 'Dev Portal' },
];

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [auth, setAuth] = useState(() => ({
    token: localStorage.getItem('token'),
    user: getStoredUser()
  }));

  useEffect(() => {
    setMenuOpen(false);
    const syncAuth = () => {
      setAuth({
        token: localStorage.getItem('token'),
        user: getStoredUser()
      });
    };
    syncAuth();
    window.addEventListener('auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, [location.pathname]);

  const userRole = auth.user?.role || 'user';
  const userName = auth.user?.name || 'Dashboard';
  const dashboardPath = userRole === 'admin'
    ? '/admin/dashboard'
    : (userRole === 'developer' ? '/developer/dashboard' : '/user/dashboard');

  const handleLogout = () => {
    clearAuthSession();
    setMenuOpen(false);
    navigate('/login');
  };

  return (
    <header className="header-section eg-header">
      <div className="header-warp">
        <div className="header-social d-none d-md-flex justify-content-end">
          <p>Follow us:</p>
          <a href="#social" aria-label="Pinterest"><i className="fa fa-pinterest"></i></a>
          <a href="#social" aria-label="Facebook"><i className="fa fa-facebook"></i></a>
          <a href="#social" aria-label="Twitter"><i className="fa fa-twitter"></i></a>
          <a href="#social" aria-label="Dribbble"><i className="fa fa-dribbble"></i></a>
          <a href="#social" aria-label="Behance"><i className="fa fa-behance"></i></a>
        </div>

        <div className="header-bar-warp eg-header-bar">
          <Link to="/" className="site-logo" style={{ textDecoration: 'none', flexShrink: 0 }}>
            <div style={{ fontFamily: "'Roboto', sans-serif", fontWeight: 900, lineHeight: 1, display: 'inline-block' }}>
              <span style={{ color: '#b01ba5', fontSize: 'clamp(22px, 4vw, 28px)', letterSpacing: '-1px' }}>END</span>
              <span style={{ color: '#fff', fontSize: 'clamp(22px, 4vw, 28px)', letterSpacing: '-1px' }}>GAME</span>
              <div style={{ color: '#b01ba5', fontSize: '9px', fontStyle: 'italic', letterSpacing: '1px', marginTop: '-2px', borderTop: '2px solid #b01ba5', paddingTop: '2px', textAlign: 'right' }}>
                GAMING THEME
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="top-nav-area d-none d-lg-flex align-items-center justify-content-between w-100">
            <ul className="main-menu primary-menu mb-0 flex-grow-1 text-center">
              {NAV_LINKS.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <li key={item.to}>
                    <Link to={item.to} style={active ? { color: '#ff2e93' } : undefined}>
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="user-panel d-flex align-items-center" style={{ gap: '8px', flexShrink: 0 }}>
              {auth.token ? (
                <>
                  <Link
                    to={dashboardPath}
                    className="font-weight-bold text-uppercase d-inline-flex align-items-center"
                    style={{ fontSize: '15px', gap: '8px' }}
                  >
                    <UserAvatar user={auth.user} size={34} radius="50%" />
                    <span>{userName}</span>
                  </Link>
                  <span className="text-white mx-1" style={{ fontSize: '16px' }}> / </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="font-weight-bold text-uppercase text-white bg-transparent border-0 p-0"
                    style={{ fontSize: '15px', cursor: 'pointer' }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="font-weight-bold" style={{ fontSize: '17px' }}>Login</Link>
                  <span className="text-white mx-1" style={{ fontSize: '17px' }}> / </span>
                  <Link to="/register" className="font-weight-bold" style={{ fontSize: '17px' }}>Register</Link>
                </>
              )}
            </div>
          </nav>

          {/* Mobile Quick Controls */}
          <div className="d-flex d-lg-none align-items-center" style={{ gap: '10px', marginLeft: 'auto' }}>
            {auth.token ? (
              <Link
                to={dashboardPath}
                className="d-inline-flex align-items-center text-white text-decoration-none"
                style={{ gap: '6px', fontSize: '13px', fontWeight: 700 }}
                aria-label="Open Dashboard"
              >
                <UserAvatar user={auth.user} size={32} radius="50%" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="eg-mobile-login-pill"
              >
                Login
              </Link>
            )}
            <button
              type="button"
              className="eg-hamburger-btn"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
            >
              <i className={`fa ${menuOpen ? 'fa-times' : 'fa-bars'}`} />
            </button>
          </div>
        </div>

        {/* Slide-down Mobile Drawer */}
        {menuOpen && (
          <nav className="eg-mobile-drawer d-lg-none" aria-label="Mobile navigation">
            <ul className="eg-mobile-nav-list">
              {NAV_LINKS.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className={active ? 'active' : ''}
                      onClick={() => setMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="eg-mobile-auth-row">
              {auth.token ? (
                <>
                  <Link
                    to={dashboardPath}
                    className="eg-mobile-auth-btn primary"
                    onClick={() => setMenuOpen(false)}
                  >
                    <UserAvatar user={auth.user} size={24} radius="50%" />
                    <span>{userName} Portal</span>
                  </Link>
                  <button
                    type="button"
                    className="eg-mobile-auth-btn outline"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="eg-mobile-auth-btn primary" onClick={() => setMenuOpen(false)}>
                    Sign In
                  </Link>
                  <Link to="/register" className="eg-mobile-auth-btn outline" onClick={() => setMenuOpen(false)}>
                    Register
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;
