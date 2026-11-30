import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE, clearAuthSession, getStoredUser, resolveAssetUrl } from '../../utils/gameHelpers';
import './Dashboard.css';

const AdminRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewingSub, setReviewingSub] = useState(null);
  const [preparingPreview, setPreparingPreview] = useState(false);
  const [playingPreview, setPlayingPreview] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState({ type: '', text: '' });
  const stageRef = useRef(null);
  const navigate = useNavigate();

  const fetchRequests = useCallback(async () => {
    const token = localStorage.getItem('token');
    const storedUser = getStoredUser();
    if (!token) {
      navigate('/login');
      return;
    }
    if (storedUser && storedUser.role !== 'admin') {
      navigate(storedUser.role === 'developer' ? '/developer/dashboard' : '/user/dashboard');
      return;
    }

    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const response = await axios.get(`${API_BASE}/api/admin/submissions`, config);
      setRequests(response.data);
    } catch (error) {
      console.error('Error fetching requests', error);
      if (error.response?.status === 401) {
        clearAuthSession();
        navigate('/login');
      } else if (error.response?.status === 403) {
        navigate('/user/dashboard');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const openReviewModal = async (sub) => {
    setReviewingSub(sub);
    setReviewFeedback(sub.admin_feedback || '');
    setPlayingPreview(false);
    setIframeKey(0);

    // Ensure submission package is unpacked so Admin can test-play immediately
    if (!sub.game_entry_point && sub.game_file) {
      setPreparingPreview(true);
      try {
        const token = localStorage.getItem('token');
        const res = await axios.post(
          `${API_BASE}/api/admin/submissions/${sub._id}/prepare`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setReviewingSub(res.data);
        setRequests((prev) => prev.map((r) => (r._id === res.data._id ? res.data : r)));
      } catch (err) {
        console.warn('Could not prepare submission preview:', err.message);
      } finally {
        setPreparingPreview(false);
      }
    }
  };

  const handleApprove = async (id, feedback = '') => {
    setActionBusy(true);
    setStatusNotice({ type: '', text: '' });
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.post(`${API_BASE}/api/admin/submissions/${id}/approve`, { feedback }, config);
      setStatusNotice({ type: 'success', text: res.data?.message || 'Submission approved and developer notified!' });
      setReviewingSub(null);
      setPlayingPreview(false);
      fetchRequests();
    } catch (error) {
      console.error('Error approving request', error);
      setStatusNotice({ type: 'error', text: error.response?.data?.message || 'Failed to approve request' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleReject = async (id, feedback = '') => {
    if (!reviewingSub && !window.confirm('Are you sure you want to reject this game submission?')) return;
    setActionBusy(true);
    setStatusNotice({ type: '', text: '' });
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.post(`${API_BASE}/api/admin/submissions/${id}/reject`, { feedback }, config);
      setStatusNotice({ type: 'success', text: res.data?.message || 'Submission rejected and developer notified!' });
      setReviewingSub(null);
      setPlayingPreview(false);
      fetchRequests();
    } catch (error) {
      console.error('Error rejecting request', error);
      setStatusNotice({ type: 'error', text: error.response?.data?.message || 'Failed to reject request' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleFullscreen = () => {
    if (stageRef.current?.requestFullscreen) {
      stageRef.current.requestFullscreen().catch(() => {});
    }
  };

  const handleLogout = () => {
    clearAuthSession();
    navigate('/login');
  };

  return (
    <div className="dashboard-wrapper">
      {/* Sidebar */}
      <aside className="dashboard-sidebar">
        <div className="dashboard-sidebar-header">
          <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #b01ba5 0%, #771680 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 15px rgba(176,27,165,0.4)', flexShrink: 0 }}>
              <span style={{ color: '#fff', fontWeight: 900, fontSize: '18px', fontFamily: "'Roboto', sans-serif" }}>E</span>
            </div>
            <div className="site-logo-text" style={{ lineHeight: 1 }}>
              <span style={{ color: '#b01ba5', fontSize: '20px', fontWeight: 900, letterSpacing: '-0.5px' }}>END</span>
              <span style={{ color: '#fff', fontSize: '20px', fontWeight: 900, letterSpacing: '-0.5px' }}>GAME</span>
              <div style={{ color: '#d946ef', fontSize: '9px', fontWeight: 700, letterSpacing: '1px', marginTop: '2px', textTransform: 'uppercase' }}>
                PRO ADMIN
              </div>
            </div>
          </Link>
        </div>

        <nav className="dashboard-sidebar-nav">
          <div className="dashboard-sidebar-section-title">Core</div>
          <Link to="/admin/dashboard" className="dash-nav-item">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
              <span>Overview</span>
            </div>
          </Link>

          <Link to="/" className="dash-nav-item">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"></path></svg>
              <span>Live Site</span>
            </div>
          </Link>

          <div className="dashboard-sidebar-section-title">Management</div>
          <Link to="/admin/games" className="dash-nav-item">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5"></path></svg>
              <span>Games</span>
            </div>
          </Link>

          <Link to="/admin/requests" className="dash-nav-item active">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              <span>Requests</span>
            </div>
          </Link>

          <Link to="/admin/users" className="dash-nav-item">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
              <span>Users &amp; Devs</span>
            </div>
          </Link>

          <Link to="/admin/reviews" className="dash-nav-item">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
              <span>Reviews</span>
            </div>
          </Link>
        </nav>

        <div className="dashboard-sidebar-footer">
          <button onClick={handleLogout} className="dash-btn-secondary" style={{ width: '100%', padding: '8px', fontSize: '12px' }}>
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="dashboard-header-title">
            <h2>Developer Game Requests</h2>
            <p>Play, inspect, review, and approve or reject submitted games.</p>
          </div>
          <Link to="/admin/dashboard" className="dash-btn-secondary">
            ← Overview
          </Link>
        </header>

        {statusNotice.text && (
          <div style={{
            padding: '12px 16px',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '13px',
            background: statusNotice.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            color: statusNotice.type === 'success' ? '#34d399' : '#fca5a5',
            border: `1px solid ${statusNotice.type === 'success' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`
          }}>
            {statusNotice.text}
          </div>
        )}

        <div className="dashboard-card">
          <div className="dashboard-card-header">
            <h3>
              <svg style={{ width: '20px', height: '20px', color: '#d946ef' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              Submissions ({requests.length})
            </h3>
          </div>

          <div className="dash-table-wrapper">
            {loading ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>Loading requests...</div>
            ) : (
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Game Title</th>
                    <th>Developer</th>
                    <th>Play &amp; Inspect</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.length > 0 ? (
                    requests.map((req, idx) => (
                      <tr key={req._id || idx}>
                        <td style={{ fontWeight: 700, color: '#fff' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <img
                              src={resolveAssetUrl(req.image_url) || '/assets/img/games/1.jpg'}
                              alt={req.title}
                              style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'cover' }}
                            />
                            <div>
                              <div>{req.title}</div>
                              <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 400 }}>{req.category_id?.name || 'Game'}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: '#fff' }}>{req.developer_name}</div>
                          <div style={{ fontSize: '12px', color: '#94a3b8' }}>{req.developer_email}</div>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => openReviewModal(req)}
                            className="dash-btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '12px', color: '#e879f9', borderColor: 'rgba(217, 70, 239, 0.45)', background: 'rgba(217, 70, 239, 0.12)' }}
                          >
                            🎮 Play &amp; Review
                          </button>
                        </td>
                        <td>
                          <span className={`dash-badge ${req.status === 'approved' ? 'dash-badge-success' : req.status === 'pending' ? 'dash-badge-warning' : 'dash-badge-danger'}`}>
                            {req.status}
                          </span>
                        </td>
                        <td style={{ color: '#94a3b8' }}>{new Date(req.createdAt).toLocaleDateString()}</td>
                        <td style={{ textAlign: 'right' }}>
                          {req.status === 'pending' ? (
                            <div style={{ display: 'inline-flex', gap: '8px', justifyContent: 'flex-end' }}>
                              <button
                                onClick={() => openReviewModal(req)}
                                className="dash-btn-primary"
                                style={{ padding: '6px 12px', fontSize: '12px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)' }}
                              >
                                Review
                              </button>
                              <button
                                onClick={() => handleReject(req._id)}
                                className="dash-btn-secondary"
                                style={{ padding: '6px 12px', fontSize: '12px', color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.4)', background: 'rgba(239, 68, 68, 0.12)' }}
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: '12px', color: '#64748b' }}>Resolved</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>No requests found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Interactive Admin Play & Review Modal */}
        {reviewingSub && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.8)', backdropFilter: 'blur(8px)', padding: '20px' }}>
            <div style={{ background: '#17072b', border: '1px solid rgba(217, 70, 239, 0.45)', borderRadius: '20px', padding: '24px', width: '100%', maxWidth: '900px', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 25px 60px rgba(0, 0, 0, 0.75)' }}>
              {/* Modal Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', marginBottom: '18px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '14px' }}>
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                  <img
                    src={resolveAssetUrl(reviewingSub.image_url) || '/assets/img/games/1.jpg'}
                    alt={reviewingSub.title}
                    style={{ width: '56px', height: '56px', borderRadius: '10px', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.15)' }}
                  />
                  <div>
                    <h3 style={{ margin: 0, color: '#fff', fontSize: '20px', fontWeight: 800 }}>{reviewingSub.title}</h3>
                    <div style={{ color: '#94a3b8', fontSize: '13px', marginTop: '3px' }}>
                      By <strong style={{ color: '#e879f9' }}>{reviewingSub.developer_name}</strong> ({reviewingSub.developer_email}) • {reviewingSub.category_id?.name || 'Game'} • Runtime: <strong style={{ color: '#34d399' }}>{reviewingSub.game_type || 'unknown'}</strong>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { setReviewingSub(null); setPlayingPreview(false); }}
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '22px', cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              {/* Description */}
              <div style={{ marginBottom: '16px', padding: '12px 16px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)', color: '#cbd5e1', fontSize: '13px', lineHeight: 1.6 }}>
                <strong style={{ color: '#fff', display: 'block', marginBottom: '4px' }}>Game Description:</strong>
                {reviewingSub.description}
              </div>

              {/* Playable Test Stage */}
              <div style={{ marginBottom: '18px', borderRadius: '14px', overflow: 'hidden', background: '#0e031c', border: '1px solid rgba(176, 27, 165, 0.35)' }}>
                {preparingPreview ? (
                  <div style={{ padding: '48px 20px', textAlign: 'center', color: '#cbd5e1' }}>
                    Preparing game build for test-play...
                  </div>
                ) : reviewingSub.game_entry_point && !playingPreview ? (
                  <div style={{ padding: '36px 20px', textAlign: 'center' }}>
                    <p style={{ color: '#cbd5e1', fontSize: '14px', marginBottom: '16px' }}>
                      Launch and play the submitted build right here to verify controls and quality before publishing.
                    </p>
                    <button
                      type="button"
                      onClick={() => { setIframeKey((k) => k + 1); setPlayingPreview(true); }}
                      className="dash-btn-primary"
                      style={{ padding: '12px 28px', fontSize: '14px' }}
                    >
                      ▶ Play &amp; Test Game
                    </button>
                  </div>
                ) : reviewingSub.game_entry_point && playingPreview ? (
                  <div>
                    <div ref={stageRef} style={{ width: '100%', height: '460px', background: '#120420' }}>
                      <iframe
                        key={iframeKey}
                        src={resolveAssetUrl(reviewingSub.game_entry_point)}
                        title={`Admin Preview — ${reviewingSub.title}`}
                        style={{ width: '100%', height: '100%', border: 'none' }}
                        allowFullScreen
                        sandbox="allow-scripts allow-same-origin allow-popups allow-modals allow-forms allow-pointer-lock"
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', padding: '10px', background: 'rgba(255,255,255,0.03)' }}>
                      <button type="button" onClick={() => setIframeKey((k) => k + 1)} className="dash-btn-secondary" style={{ padding: '6px 14px', fontSize: '12px' }}>
                        ↻ Restart Game
                      </button>
                      <button type="button" onClick={handleFullscreen} className="dash-btn-secondary" style={{ padding: '6px 14px', fontSize: '12px' }}>
                        ⛶ Fullscreen
                      </button>
                      <button type="button" onClick={() => setPlayingPreview(false)} className="dash-btn-secondary" style={{ padding: '6px 14px', fontSize: '12px' }}>
                        Stop Preview
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: '32px 20px', textAlign: 'center', color: '#fbbf24', fontSize: '13px' }}>
                    ⚠️ Browser preview is unavailable for this package type ({reviewingSub.game_type || 'unknown'}).
                  </div>
                )}
              </div>

              {/* Admin Review Feedback & Decision Actions */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px', textTransform: 'uppercase' }}>
                  Review Notes / Feedback Message to Developer
                </label>
                <textarea
                  rows="3"
                  placeholder="Write review comments or rejection reason (sent directly to developer's dashboard and email)..."
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  disabled={reviewingSub.status !== 'pending'}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: '13px', boxSizing: 'border-box', marginBottom: '16px' }}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  <span className={`dash-badge ${reviewingSub.status === 'approved' ? 'dash-badge-success' : reviewingSub.status === 'pending' ? 'dash-badge-warning' : 'dash-badge-danger'}`}>
                    Current Status: {reviewingSub.status}
                  </span>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => { setReviewingSub(null); setPlayingPreview(false); }}
                      className="dash-btn-secondary"
                    >
                      Close
                    </button>
                    {reviewingSub.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => handleReject(reviewingSub._id, reviewFeedback)}
                          className="dash-btn-secondary"
                          style={{ color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.45)', background: 'rgba(239, 68, 68, 0.14)' }}
                        >
                          {actionBusy ? 'Working...' : '✕ Reject & Notify'}
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => handleApprove(reviewingSub._id, reviewFeedback)}
                          className="dash-btn-primary"
                          style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)' }}
                        >
                          {actionBusy ? 'Working...' : '✓ Approve & Notify'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminRequests;
