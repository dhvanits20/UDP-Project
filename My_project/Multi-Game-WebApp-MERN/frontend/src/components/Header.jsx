import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getStoredUser, clearAuthSession } from '../utils/gameHelpers';
import UserAvatar from './UserAvatar';

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [auth, setAuth] = useState(() => ({
    token: localStorage.getItem('token'),
    user: getStoredUser()
  }));

  useEffect(() => {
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
    navigate('/login');
  };
  return (
    <header className="header-section">
      <div className="header-warp">
        <div className="header-social d-flex justify-content-end">
          <p>Follow us:</p>
          <a href="#"><i className="fa fa-pinterest"></i></a>
          <a href="#"><i className="fa fa-facebook"></i></a>
          <a href="#"><i className="fa fa-twitter"></i></a>
          <a href="#"><i className="fa fa-dribbble"></i></a>
          <a href="#"><i className="fa fa-behance"></i></a>
        </div>
        <div className="header-bar-warp d-flex align-items-center">
          <Link to="/" className="site-logo" style={{ textDecoration: 'none' }}>
            <div style={{ fontFamily: "'Roboto', sans-serif", fontWeight: 900, lineHeight: 1, display: 'inline-block' }}>
              <span style={{ color: '#b01ba5', fontSize: '28px', letterSpacing: '-1px' }}>END</span>
              <span style={{ color: '#fff', fontSize: '28px', letterSpacing: '-1px' }}>GAME</span>
              <div style={{ color: '#b01ba5', fontSize: '10px', fontStyle: 'italic', letterSpacing: '1px', marginTop: '-2px', borderTop: '2px solid #b01ba5', paddingTop: '2px', textAlign: 'right' }}>
                GAMING THEME
              </div>
            </div>
          </Link>
          <nav className="top-nav-area d-flex align-items-center justify-content-between w-100">
            <ul className="main-menu primary-menu mb-0 flex-grow-1 text-center">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/games">Games</Link></li>
              <li><Link to="/leaderboard">Leaderboard</Link></li>
              <li><Link to="/reviews">Reviews</Link></li>
              <li><Link to="/news">News</Link></li>
              <li><Link to="/contact">Contact</Link></li>
              <li><Link to="/developer/register">Dev Portal</Link></li>
            </ul>
            <div className="user-panel d-flex align-items-center" style={{ gap: '8px' }}>
              {auth.token ? (
                <>
                  <Link
                    to={dashboardPath}
                    className="font-weight-bold text-uppercase d-inline-flex align-items-center"
                    style={{ fontSize: '16px', gap: '8px' }}
                  >
                    <UserAvatar user={auth.user} size={34} radius="50%" />
                    <span>{userName}</span>
                  </Link>
                  <span className="text-white mx-1" style={{ fontSize: '18px' }}> / </span>
                  <button onClick={handleLogout} className="font-weight-bold text-uppercase text-white bg-transparent border-0 p-0" style={{ fontSize: '16px', cursor: 'pointer' }}>Logout</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="font-weight-bold" style={{ fontSize: '20px' }}>Login</Link>
                  <span className="text-white mx-1" style={{ fontSize: '20px' }}> / </span>
                  <Link to="/register" className="font-weight-bold" style={{ fontSize: '20px' }}>Register</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;
