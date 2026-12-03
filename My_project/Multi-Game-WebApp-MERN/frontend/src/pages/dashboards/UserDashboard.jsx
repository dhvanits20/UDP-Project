import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import axios from 'axios';
import { API_BASE, clearAuthSession, getGamePlayPath, getStoredUser } from '../../utils/gameHelpers';
import UserAvatar, { PRESET_AVATARS } from '../../components/UserAvatar';
import AvatarModal from '../../components/AvatarModal';
import './Dashboard.css';

const UserDashboard = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const [userData, setUserData] = useState(null);
  const [scores, setScores] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [userAchievements, setUserAchievements] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [redeemingId, setRedeemingId] = useState(null);
  const [rewardMsg, setRewardMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', password: '', avatar: '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const navigate = useNavigate();

  const handleOpenEdit = () => {
    setProfileForm({ name: userData?.name || '', password: '', avatar: userData?.avatar || '' });
    setProfileMsg({ type: '', text: '' });
    setIsEditingProfile(true);
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (profileForm.password && profileForm.password.trim().length > 0 && profileForm.password.trim().length < 6) {
      setProfileMsg({ type: 'error', text: 'New password must be at least 6 characters long.' });
      return;
    }
    setProfileSaving(true);
    setProfileMsg({ type: '', text: '' });
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const payload = { name: profileForm.name.trim(), avatar: profileForm.avatar };
      if (profileForm.password && profileForm.password.trim()) {
        payload.password = profileForm.password.trim();
      }
      const response = await axios.put(`${API_BASE}/api/users/profile`, payload, config);
      
      setUserData(prev => ({ ...prev, name: response.data.name, avatar: response.data.avatar || '' }));
      const storedUser = getStoredUser() || {};
      localStorage.setItem('user', JSON.stringify({ ...storedUser, name: response.data.name, avatar: response.data.avatar || '' }));
      window.dispatchEvent(new Event('auth-change'));

      setProfileMsg({ type: 'success', text: 'Profile updated successfully!' });
      setTimeout(() => {
        setIsEditingProfile(false);
        setProfileMsg({ type: '', text: '' });
      }, 1200);
    } catch (err) {
      console.error('Error updating profile:', err);
      setProfileMsg({ type: 'error', text: err.response?.data?.message || 'Failed to update profile' });
    } finally {
      setProfileSaving(false);
    }
  };


  useEffect(() => {
    const fetchDashboardData = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }
      
      try {
        setLoading(true);
        setError(null);
        const config = { headers: { Authorization: `Bearer ${token}` } };
        const response = await axios.get(`${API_BASE}/api/users/dashboard`, config);
        
        if (response.data && response.data.user) {
          setUserData(response.data.user);
          const storedUser = getStoredUser() || {};
          localStorage.setItem('user', JSON.stringify({
            ...storedUser,
            name: response.data.user.name,
            avatar: response.data.user.avatar || '',
            coins: response.data.user.coins || 0,
            active_avatar_border: Boolean(response.data.user.active_avatar_border),
            vip_badge: Boolean(response.data.user.vip_badge)
          }));
          window.dispatchEvent(new Event('auth-change'));
          setScores(response.data.scores || []);
          setReviews(response.data.reviews || []);
          setAchievements(response.data.achievements || []);
          setUserAchievements(response.data.userAchievements || []);
          setRewards(response.data.rewards || []);
        } else {
          throw new Error('User profile data not found.');
        }
      } catch (err) {
        console.error('Error fetching dashboard data', err);
        const status = err.response?.status;
        if (status === 401 || status === 404) {
          clearAuthSession();
          navigate('/login');
          return;
        }
        setError(err.response?.data?.message || err.message || 'Unable to load profile data.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [navigate]);

  const handleRedeemReward = async (rewardId) => {
    setRedeemingId(rewardId);
    setRewardMsg({ type: '', text: '' });
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.post(`${API_BASE}/api/users/rewards/${rewardId}/redeem`, {}, config);
      if (res.data?.user) {
        setUserData(res.data.user);
        const storedUser = getStoredUser() || {};
        localStorage.setItem('user', JSON.stringify({ ...storedUser, coins: res.data.user.coins }));
        window.dispatchEvent(new Event('auth-change'));
      }
      setRewardMsg({ type: 'success', text: res.data?.message || 'Reward redeemed!' });
    } catch (err) {
      setRewardMsg({ type: 'error', text: err.response?.data?.message || 'Failed to redeem reward' });
    } finally {
      setRedeemingId(null);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_BASE}/api/users/reviews/${reviewId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete review');
    }
  };

  const handleLogout = () => {
    clearAuthSession();
    navigate('/login');
  };

  if (loading) {
    return (
      <Layout>
        <div style={{ padding: '120px 0', textAlign: 'center', background: '#1c082e', minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: '48px', height: '48px', border: '4px solid #b01ba5', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '16px' }}></div>
          <p style={{ color: '#fff', fontSize: '18px', fontWeight: 600 }}>Loading Gamer Profile...</p>
        </div>
      </Layout>
    );
  }

  if (error || !userData) {
    return (
      <Layout>
        <div style={{ padding: '120px 0', textAlign: 'center', background: '#1c082e', minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
          <h3 style={{ color: '#fff', marginBottom: '10px' }}>Session Expired or Profile Not Found</h3>
          <p style={{ color: '#94a3b8', maxWidth: '420px', margin: '0 auto 24px auto' }}>
            {error || 'Your login session is no longer active. Please log in again to access your dashboard.'}
          </p>
          <div style={{ display: 'flex', gap: '14px', justifyContent: 'center' }}>
            <button onClick={handleLogout} className="dash-btn-primary">
              Log In Again
            </button>
            <Link to="/" className="dash-btn-secondary">
              Return Home
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  const totalCoins = userData.coins || 0;
  const hasPlayedAnyGame = scores.length > 0;
  const hasPlayedChess = scores.some((s) => (s.game_id?.title || '').toLowerCase() === 'chess');
  const unlockedMap = new Map(userAchievements.map((ua) => [String(ua.achievement_id), ua.earned_at]));
  const unlockedCount = achievements.length > 0
    ? userAchievements.length
    : [hasPlayedAnyGame, hasPlayedChess, totalCoins >= 1000, reviews.length >= 5].filter(Boolean).length;
  const gamerRank = unlockedCount >= 4 ? 'Legend' : unlockedCount >= 2 ? 'Pro Gamer' : 'Novice';
  const boosterActive = Boolean(userData.booster_expires_at && new Date(userData.booster_expires_at) > new Date());

  return (
    <Layout>
      <section className="page-top-section set-bg" style={{ backgroundImage: "url('/assets/img/page-top-bg/4.jpg')" }}>
        <div className="page-info">
          <h2>Player Profile</h2>
          <div className="site-breadcrumb">
            <Link to="/">Home</Link> /
            <span>Dashboard</span>
          </div>
        </div>
      </section>

      <section style={{ padding: '60px 0 100px 0', background: 'linear-gradient(180deg, #1c082e 0%, #120420 100%)' }}>
        <div className="container">
          <div className="row">
            
            {/* Redesigned Left Gaming Profile Sidebar */}
            <div className="col-lg-4 col-md-5 mb-4">
              <aside className="user-dash-sidebar">
                <div className="user-dash-profile-card">
                  <div style={{ position: 'relative', display: 'inline-block', marginBottom: '14px' }}>
                    <UserAvatar user={userData} size={76} radius="20px" />
                    <button
                      type="button"
                      onClick={() => setIsAvatarModalOpen(true)}
                      title="Change Avatar"
                      style={{
                        position: 'absolute',
                        bottom: '-4px',
                        right: '-6px',
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #d946ef, #771680)',
                        border: '2px solid #160a24',
                        color: '#fff',
                        fontSize: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 3px 10px rgba(0,0,0,0.5)'
                      }}
                    >
                      📷
                    </button>
                  </div>
                  <h3 className="user-dash-name">
                    {userData.name} {userData.vip_badge && <span title="VIP Player">👑</span>}
                  </h3>
                  <div className="user-dash-role-badge">
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4ade80', display: 'inline-block' }}></span>
                    {userData.vip_badge ? 'VIP GAMER' : 'PRO GAMER'}
                  </div>
                  {boosterActive && (
                    <div style={{ marginTop: '8px', fontSize: '11px', fontWeight: 700, color: '#38bdf8', background: 'rgba(56, 189, 248, 0.14)', border: '1px solid rgba(56, 189, 248, 0.35)', borderRadius: '20px', padding: '4px 10px', display: 'inline-block' }}>
                      ⚡ 2x Coin Booster Active
                    </div>
                  )}
                  <div>
                    <div className="user-dash-coins-pill">
                      <span>🪙</span>
                      <span>{userData.coins || 0} Coins</span>
                    </div>
                  </div>
                </div>

                <nav className="user-dash-nav">
                  <button 
                    className={`user-dash-btn ${activeTab === 'profile' ? 'active' : ''}`} 
                    onClick={() => setActiveTab('profile')}
                  >
                    <div className="user-dash-btn-content">
                      <svg className="user-dash-btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span>Overview</span>
                    </div>
                  </button>

                  <button 
                    className={`user-dash-btn ${activeTab === 'scores' ? 'active' : ''}`} 
                    onClick={() => setActiveTab('scores')}
                  >
                    <div className="user-dash-btn-content">
                      <svg className="user-dash-btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      <span>My High Scores</span>
                    </div>
                    {scores.length > 0 && (
                      <span className="dash-nav-badge">{scores.length}</span>
                    )}
                  </button>

                  <button 
                    className={`user-dash-btn ${activeTab === 'achievements' ? 'active' : ''}`} 
                    onClick={() => setActiveTab('achievements')}
                  >
                    <div className="user-dash-btn-content">
                      <svg className="user-dash-btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                      </svg>
                      <span>Achievements</span>
                    </div>
                  </button>

                  <button 
                    className={`user-dash-btn ${activeTab === 'rewards' ? 'active' : ''}`} 
                    onClick={() => setActiveTab('rewards')}
                  >
                    <div className="user-dash-btn-content">
                      <svg className="user-dash-btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                      </svg>
                      <span>Rewards Shop</span>
                    </div>
                  </button>

                  <button 
                    className={`user-dash-btn ${activeTab === 'reviews' ? 'active' : ''}`} 
                    onClick={() => setActiveTab('reviews')}
                  >
                    <div className="user-dash-btn-content">
                      <svg className="user-dash-btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                      </svg>
                      <span>My Reviews</span>
                    </div>
                  </button>
                </nav>

                <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                  <Link to="/games" className="dash-btn-secondary" style={{ width: '100%', marginBottom: '10px' }}>
                    <svg style={{ width: '16px', height: '16px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Browse All Games
                  </Link>
                  <button onClick={handleLogout} className="dash-btn-secondary" style={{ width: '100%', color: '#f87171' }}>
                    <svg style={{ width: '16px', height: '16px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Logout
                  </button>
                </div>
              </aside>
            </div>

            {/* Right Content Area */}
            <div className="col-lg-8 col-md-7">
              <main className="user-dash-content-card">
                
                {/* 1. OVERVIEW TAB */}
                {activeTab === 'profile' && (
                  <div>
                    <div className="dashboard-card-header" style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h3>Player Profile Overview</h3>
                        <p style={{ color: '#94a3b8', fontSize: '14px', marginTop: '4px' }}>Welcome back, {userData.name}! Here is your gaming activity snapshot.</p>
                      </div>
                      <button 
                        onClick={handleOpenEdit}
                        className="dash-btn-primary" 
                        style={{ padding: '8px 16px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        <svg style={{ width: '15px', height: '15px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                        Edit Profile
                      </button>
                    </div>

                    {/* Edit Profile Modal */}
                    {isEditingProfile && (
                      <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(8px)', padding: '20px' }}>
                        <div style={{ background: '#1c0933', border: '1px solid rgba(176, 27, 165, 0.5)', borderRadius: '20px', padding: '30px', width: '100%', maxWidth: '440px', boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7)', position: 'relative' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h3 style={{ fontSize: '20px', fontWeight: 700, margin: 0, color: '#fff' }}>Edit Profile</h3>
                            <button onClick={() => setIsEditingProfile(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}>✕</button>
                          </div>

                          {profileMsg.text && (
                            <div style={{ padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '13px', fontWeight: 600, background: profileMsg.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', color: profileMsg.type === 'success' ? '#34d399' : '#f87171', border: `1px solid ${profileMsg.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}` }}>
                              {profileMsg.text}
                            </div>
                          )}

                          <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                              <UserAvatar user={{ ...userData, avatar: profileForm.avatar }} size={54} radius="14px" />
                              <div style={{ flex: 1 }}>
                                <div style={{ fontSize: '12px', fontWeight: 700, color: '#cbd5e1', textTransform: 'uppercase', marginBottom: '6px' }}>Quick Avatar</div>
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                  {PRESET_AVATARS.slice(0, 6).map((preset) => (
                                    <button
                                      key={preset.id}
                                      type="button"
                                      onClick={() => setProfileForm({ ...profileForm, avatar: preset.url })}
                                      title={preset.label}
                                      style={{
                                        padding: '2px',
                                        borderRadius: '8px',
                                        border: profileForm.avatar === preset.url ? '2px solid #d946ef' : '1px solid rgba(255,255,255,0.15)',
                                        background: 'transparent',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      <img src={preset.url} alt={preset.label} style={{ width: '28px', height: '28px', borderRadius: '6px', display: 'block' }} />
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() => { setIsEditingProfile(false); setIsAvatarModalOpen(true); }}
                                    style={{ fontSize: '11px', padding: '4px 8px', borderRadius: '8px', background: 'rgba(56, 189, 248, 0.15)', border: '1px solid rgba(56, 189, 248, 0.35)', color: '#38bdf8', cursor: 'pointer', fontWeight: 700 }}
                                  >
                                    Upload / More
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div>
                              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px', textTransform: 'uppercase' }}>Gamer Display Name</label>
                              <input 
                                type="text" 
                                value={profileForm.name} 
                                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} 
                                style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.06)', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
                                required 
                              />
                            </div>

                            <div>
                              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px', textTransform: 'uppercase' }}>New Password (optional)</label>
                              <input 
                                type="password" 
                                placeholder="Leave blank to keep unchanged"
                                value={profileForm.password} 
                                onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })} 
                                style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.06)', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
                              />
                            </div>

                            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                              <button type="submit" disabled={profileSaving} className="dash-btn-primary" style={{ flex: 1 }}>
                                {profileSaving ? 'Saving...' : 'Save Profile'}
                              </button>
                              <button type="button" onClick={() => setIsEditingProfile(false)} className="dash-btn-secondary">
                                Cancel
                              </button>
                            </div>
                          </form>
                        </div>
                      </div>
                    )}


                    <div className="user-overview-grid">
                      <div className="user-overview-card">
                        <div className="user-overview-label">Player Name</div>
                        <div className="user-overview-val">{userData.name}</div>
                      </div>

                      <div className="user-overview-card">
                        <div className="user-overview-label">Verified Email</div>
                        <div className="user-overview-val" style={{ fontSize: '15px' }}>{userData.email}</div>
                      </div>

                      <div className="user-overview-card">
                        <div className="user-overview-label">Coin Wallet</div>
                        <div className="user-overview-val" style={{ color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>🪙</span>
                          <span>{userData.coins || 0}</span>
                        </div>
                      </div>

                      <div className="user-overview-card">
                        <div className="user-overview-label">Member Since</div>
                        <div className="user-overview-val">{new Date(userData.createdAt).toLocaleDateString()}</div>
                      </div>
                    </div>

                    {/* Quick Jump Into Games */}
                    <div style={{ marginTop: '36px' }}>
                      <h4 style={{ fontSize: '18px', color: '#fff', fontWeight: 700, marginBottom: '16px' }}>Quick Play Now</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                        <Link to="/chess" className="user-overview-card" style={{ textDecoration: 'none', display: 'block' }}>
                          <div style={{ fontSize: '24px', marginBottom: '8px' }}>♟️</div>
                          <div style={{ fontWeight: 700, color: '#fff' }}>Classic Chess AI</div>
                          <div style={{ fontSize: '12px', color: '#94a3b8' }}>Challenge engine</div>
                        </Link>
                        <Link to="/tictactoe" className="user-overview-card" style={{ textDecoration: 'none', display: 'block' }}>
                          <div style={{ fontSize: '24px', marginBottom: '8px' }}>❌⭕</div>
                          <div style={{ fontWeight: 700, color: '#fff' }}>Tic-Tac-Toe</div>
                          <div style={{ fontSize: '12px', color: '#94a3b8' }}>Local & AI mode</div>
                        </Link>
                        <Link to="/games" className="user-overview-card" style={{ textDecoration: 'none', display: 'block' }}>
                          <div style={{ fontSize: '24px', marginBottom: '8px' }}>🕹️</div>
                          <div style={{ fontWeight: 700, color: '#fff' }}>Game Catalog</div>
                          <div style={{ fontSize: '12px', color: '#94a3b8' }}>Browse all titles</div>
                        </Link>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. MY SCORES TAB */}
                {activeTab === 'scores' && (
                  <div>
                    <div className="dashboard-card-header">
                      <h3>Recent High Scores</h3>
                      <Link to="/games" className="dash-btn-primary" style={{ padding: '8px 16px', fontSize: '12px' }}>
                        Play More Games
                      </Link>
                    </div>

                    {scores.length > 0 ? (
                      <div className="dash-table-wrapper">
                        <table className="dash-table">
                          <thead>
                            <tr>
                              <th>Game Title</th>
                              <th>Score Earned</th>
                              <th>Date</th>
                              <th style={{ textAlign: 'right' }}>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {scores.map((score) => (
                              <tr key={score._id}>
                                <td style={{ fontWeight: 700, color: '#fff' }}>
                                  {score.game_id?.title || 'Unknown Game'}
                                </td>
                                <td>
                                  <span style={{ color: '#d946ef', fontWeight: 800, fontFamily: "'Orbitron', sans-serif" }}>
                                    {score.score} pts
                                  </span>
                                </td>
                                <td style={{ color: '#94a3b8' }}>
                                  {new Date(score.createdAt).toLocaleDateString()}
                                </td>
                                <td style={{ textAlign: 'right' }}>
                                  <Link to={getGamePlayPath(score.game_id)} className="dash-btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                                    Play Again
                                  </Link>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '50px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '16px' }}>
                        <div style={{ fontSize: '48px', marginBottom: '14px' }}>🎮</div>
                        <h4 style={{ color: '#fff', marginBottom: '8px' }}>No Scores Recorded Yet</h4>
                        <p style={{ color: '#94a3b8', marginBottom: '24px' }}>Jump into any browser game to set your high scores on the leaderboard!</p>
                        <Link to="/games" className="dash-btn-primary">
                          Explore Games
                        </Link>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. ACHIEVEMENTS TAB */}
                {activeTab === 'achievements' && (
                  <div>
                    <div className="dashboard-card-header">
                      <h3>Gamer Achievements ({unlockedCount}/{achievements.length || 4})</h3>
                      <span className="dash-badge dash-badge-warning">Rank: {gamerRank}</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
                      {achievements.map((ach) => {
                        const earnedAt = unlockedMap.get(String(ach._id));
                        const unlocked = Boolean(earnedAt);
                        let progressLabel = 'Locked';
                        if (unlocked) {
                          progressLabel = `Unlocked (${new Date(earnedAt).toLocaleDateString()})`;
                        } else if (ach.criteria_type === 'coins_earned') {
                          progressLabel = `In Progress (${Math.min(totalCoins, ach.criteria_value)}/${ach.criteria_value})`;
                        } else if (ach.criteria_type === 'reviews_posted') {
                          progressLabel = `In Progress (${Math.min(reviews.length, ach.criteria_value)}/${ach.criteria_value})`;
                        } else if (ach.criteria_type === 'games_played') {
                          progressLabel = `In Progress (${Math.min(scores.length, ach.criteria_value)}/${ach.criteria_value})`;
                        }
                        return (
                          <div key={ach._id} className="user-overview-card" style={{ display: 'flex', gap: '16px', alignItems: 'center', opacity: unlocked ? 1 : 0.65 }}>
                            <div style={{ fontSize: '32px' }}>{ach.icon || '🏆'}</div>
                            <div>
                              <h5 style={{ color: '#fff', fontSize: '15px', fontWeight: 700 }}>{ach.title}</h5>
                              <p style={{ fontSize: '12px', color: '#94a3b8' }}>{ach.description}</p>
                              <span className={`dash-badge ${unlocked ? 'dash-badge-success' : 'dash-badge-warning'}`} style={{ marginTop: '6px' }}>
                                {progressLabel}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. REWARDS SHOP TAB */}
                {activeTab === 'rewards' && (
                  <div>
                    <div className="dashboard-card-header">
                      <h3>Gamer Rewards Shop</h3>
                      <div className="user-dash-coins-pill">
                        <span>🪙 {totalCoins} Coins Available</span>
                      </div>
                    </div>

                    {rewardMsg.text && (
                      <div style={{
                        padding: '12px 16px',
                        borderRadius: '10px',
                        marginBottom: '18px',
                        fontSize: '13px',
                        fontWeight: 600,
                        background: rewardMsg.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                        color: rewardMsg.type === 'success' ? '#34d399' : '#f87171',
                        border: `1px solid ${rewardMsg.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
                      }}>
                        {rewardMsg.text}
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
                      {rewards.map((reward) => {
                        const alreadyOwned =
                          (reward.reward_type === 'avatar_border' && userData.active_avatar_border) ||
                          (reward.reward_type === 'vip_badge' && userData.vip_badge);
                        const canAfford = totalCoins >= reward.cost;
                        const disabled = alreadyOwned || !canAfford || redeemingId === reward._id;

                        return (
                          <div key={reward._id} className="user-overview-card" style={{ textAlign: 'center', padding: '28px 20px' }}>
                            <div style={{ fontSize: '40px', marginBottom: '12px' }}>{reward.icon || '🎁'}</div>
                            <h5 style={{ color: '#fff', fontWeight: 700, fontSize: '16px' }}>{reward.title}</h5>
                            <p style={{ fontSize: '12px', color: '#94a3b8', margin: '8px 0 16px' }}>{reward.description}</p>
                            <button
                              type="button"
                              className="dash-btn-primary"
                              style={{ width: '100%', fontSize: '13px', opacity: disabled ? 0.6 : 1 }}
                              disabled={disabled}
                              onClick={() => handleRedeemReward(reward._id)}
                            >
                              {redeemingId === reward._id
                                ? 'Redeeming...'
                                : alreadyOwned
                                  ? 'Owned ✓'
                                  : canAfford
                                    ? `Redeem for ${reward.cost} 🪙`
                                    : `Need ${reward.cost - totalCoins} more 🪙`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 5. REVIEWS TAB */}
                {activeTab === 'reviews' && (
                  <div>
                    <div className="dashboard-card-header">
                      <h3>My Submitted Reviews</h3>
                      <Link to="/reviews" className="dash-btn-secondary" style={{ fontSize: '13px' }}>
                        Browse Community Reviews
                      </Link>
                    </div>

                    {reviews.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {reviews.map((review) => (
                          <div key={review._id} className="user-overview-card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                              <h5 style={{ color: '#fff', fontSize: '16px', fontWeight: 700 }}>
                                {review.game_id?.title || 'Game Review'}
                              </h5>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ color: '#fbbf24', fontSize: '16px' }}>
                                  {[...Array(5)].map((_, i) => (
                                    <span key={i}>{i < review.rating ? '★' : '☆'}</span>
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteReview(review._id)}
                                  className="dash-btn-secondary"
                                  style={{ padding: '4px 10px', fontSize: '11px', color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.35)' }}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                            <p style={{ color: '#cbd5e1', fontSize: '14px', lineHeight: 1.6 }}>{review.comment}</p>
                            <div style={{ color: '#64748b', fontSize: '11px', marginTop: '10px' }}>
                              Reviewed on {new Date(review.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '50px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '16px' }}>
                        <div style={{ fontSize: '48px', marginBottom: '14px' }}>📝</div>
                        <h4 style={{ color: '#fff', marginBottom: '8px' }}>No Reviews Yet</h4>
                        <p style={{ color: '#94a3b8', marginBottom: '24px' }}>Play games and share your ratings with the ENDGAME community!</p>
                        <Link to="/games" className="dash-btn-primary">
                          Find Games to Review
                        </Link>
                      </div>
                    )}
                  </div>
                )}

              </main>
            </div>
          </div>
        </div>
      </section>

      <AvatarModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        user={userData}
        onAvatarUpdated={(nextAvatar) => setUserData((prev) => ({ ...prev, avatar: nextAvatar }))}
      />
    </Layout>
  );
};

export default UserDashboard;
