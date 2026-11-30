import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE, clearAuthSession, getStoredUser, resolveAssetUrl } from '../../utils/gameHelpers';
import './Dashboard.css';

const AdminGames = () => {
  const [games, setGames] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [catFeedback, setCatFeedback] = useState({ type: '', text: '' });
  const [statusNotice, setStatusNotice] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);
  const [editingGame, setEditingGame] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', status: 'public', category_id: '', video_url: '' });
  const [updating, setUpdating] = useState(false);
  const [deletingGame, setDeletingGame] = useState(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const navigate = useNavigate();

  const fetchGames = useCallback(async () => {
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
      const [gamesRes, catsRes] = await Promise.all([
        axios.get(`${API_BASE}/api/admin/games/all`, config),
        axios.get(`${API_BASE}/api/games/categories`)
      ]);
      setGames(gamesRes.data);
      setCategories(catsRes.data || []);
    } catch (error) {
      console.error('Error fetching games', error);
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
    fetchGames();
  }, [fetchGames]);

  const handleEditClick = (game) => {
    setEditingGame(game);
    setEditForm({
      title: game.title,
      status: game.status,
      category_id: game.category_id?._id || '',
      video_url: game.video_url || ''
    });
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setCatFeedback({ type: '', text: '' });
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        `${API_BASE}/api/admin/categories`,
        { name: newCategoryName.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCategories((prev) => [...prev, res.data]);
      setNewCategoryName('');
      setCatFeedback({ type: 'success', text: `Category "${res.data.name}" added!` });
    } catch (error) {
      setCatFeedback({ type: 'error', text: error.response?.data?.message || 'Failed to add category' });
    }
  };

  const handleDeleteCategory = async (catId, catName) => {
    setCatFeedback({ type: '', text: '' });
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_BASE}/api/admin/categories/${catId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCategories((prev) => prev.filter((c) => c._id !== catId));
      setCatFeedback({ type: 'success', text: `Category "${catName}" removed.` });
    } catch (error) {
      setCatFeedback({ type: 'error', text: error.response?.data?.message || 'Failed to remove category' });
    }
  };

  const openDeleteModal = (game) => {
    setDeletingGame(game);
    setDeleteReason('');
  };

  const confirmDeleteGame = async (e) => {
    e.preventDefault();
    if (!deletingGame) return;
    setIsDeleting(true);
    setStatusNotice({ type: '', text: '' });
    try {
      const token = localStorage.getItem('token');
      const res = await axios.delete(`${API_BASE}/api/admin/games/${deletingGame._id}`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { reason: deleteReason.trim() }
      });
      setGames((prev) => prev.filter((g) => g._id !== deletingGame._id));
      setStatusNotice({
        type: 'success',
        text: res.data?.message || `Removed "${deletingGame.title}" and sent instant notification to the developer.`
      });
      setDeletingGame(null);
      setDeleteReason('');
    } catch (error) {
      console.error('Error deleting game', error);
      setStatusNotice({
        type: 'error',
        text: error.response?.data?.message || 'Failed to delete game'
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateGame = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const response = await axios.put(`${API_BASE}/api/admin/games/${editingGame._id}`, editForm, config);

      setGames(games.map(g => g._id === editingGame._id ? response.data : g));
      setEditingGame(null);
    } catch (error) {
      console.error('Error updating game', error);
      alert(error.response?.data?.message || 'Failed to update game');
    } finally {
      setUpdating(false);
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
          <Link to="/admin/games" className="dash-nav-item active">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5"></path></svg>
              <span>Games</span>
            </div>
          </Link>

          <Link to="/admin/requests" className="dash-nav-item">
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
            <h2>Game Catalog Management</h2>
            <p>Inspect, update visibility, and remove platform games.</p>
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
              <svg style={{ width: '20px', height: '20px', color: '#d946ef' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5"></path></svg>
              All Platform Games ({games.length})
            </h3>
          </div>

          <div className="dash-table-wrapper">
            {loading ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>Loading games...</div>
            ) : (
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Game Title</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Date Added</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {games.length > 0 ? (
                    games.map((game, idx) => (
                      <tr key={game._id || idx}>
                        <td style={{ fontWeight: 700, color: '#fff' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '8px', overflow: 'hidden', background: 'linear-gradient(135deg, #b01ba5, #771680)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#fff', flexShrink: 0 }}>
                              {game.image_url ? (
                                <img src={resolveAssetUrl(game.image_url)} alt={game.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              ) : (
                                game.title.substring(0, 1)
                              )}
                            </div>
                            <div>
                              <div>{game.title}</div>
                              {game.developer_email && (
                                <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 400 }}>{game.developer_email}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td style={{ color: '#cbd5e1' }}>{game.category_id?.name || 'Uncategorized'}</td>
                        <td>
                          <span className={`dash-badge ${game.status === 'public' ? 'dash-badge-success' : 'dash-badge-danger'}`}>
                            {game.status}
                          </span>
                        </td>
                        <td style={{ color: '#94a3b8' }}>{new Date(game.createdAt).toLocaleDateString()}</td>
                        <td>
                          <div style={{ display: 'inline-flex', gap: '8px' }}>
                            <button onClick={() => handleEditClick(game)} className="dash-btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                              Edit
                            </button>
                            <button
                              onClick={() => openDeleteModal(game)}
                              className="dash-btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '12px', color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.4)', background: 'rgba(239, 68, 68, 0.12)' }}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>No games found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Category Management */}
        <div className="dashboard-card" style={{ marginTop: '24px' }}>
          <div className="dashboard-card-header">
            <h3>Game Categories ({categories.length})</h3>
          </div>

          {catFeedback.text && (
            <div style={{
              padding: '10px 14px',
              borderRadius: '10px',
              marginBottom: '16px',
              fontSize: '13px',
              background: catFeedback.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              color: catFeedback.type === 'success' ? '#34d399' : '#fca5a5',
              border: `1px solid ${catFeedback.type === 'success' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`
            }}>
              {catFeedback.text}
            </div>
          )}

          <form onSubmit={handleCreateCategory} style={{ display: 'flex', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="New category name (e.g. Puzzle, Arcade)"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              style={{ flex: 1, minWidth: '220px', padding: '10px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: '14px' }}
              required
            />
            <button type="submit" className="dash-btn-primary" style={{ padding: '10px 20px', fontSize: '13px' }}>
              + Add Category
            </button>
          </form>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {categories.map((cat) => (
              <div
                key={cat._id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 14px',
                  borderRadius: '20px',
                  background: 'rgba(217, 70, 239, 0.14)',
                  border: '1px solid rgba(217, 70, 239, 0.35)',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: 600
                }}
              >
                <span>{cat.name}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat._id, cat.name)}
                  title="Delete unused category"
                  style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '14px', padding: 0, lineHeight: 1 }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Edit Modal */}
        {editingGame && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(8px)', padding: '20px' }}>
            <div style={{ background: '#1c0933', border: '1px solid rgba(176, 27, 165, 0.4)', borderRadius: '20px', padding: '30px', width: '100%', maxWidth: '440px', boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)', position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: 700, margin: 0, color: '#fff' }}>Edit Game</h3>
                <button onClick={() => setEditingGame(null)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}>✕</button>
              </div>

              <form onSubmit={handleUpdateGame} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px', textTransform: 'uppercase' }}>Game Title</label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.06)', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px', textTransform: 'uppercase' }}>Category</label>
                  <select
                    value={editForm.category_id}
                    onChange={(e) => setEditForm({ ...editForm, category_id: e.target.value })}
                    style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', background: '#250d40', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px', textTransform: 'uppercase' }}>Video Trailer URL (optional)</label>
                  <input
                    type="url"
                    placeholder="https://youtube.com/watch?v=..."
                    value={editForm.video_url}
                    onChange={(e) => setEditForm({ ...editForm, video_url: e.target.value })}
                    style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.06)', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px', textTransform: 'uppercase' }}>Visibility Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', background: '#250d40', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
                  >
                    <option value="public">Public (Active)</option>
                    <option value="private">Private (Hidden)</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                  <button type="submit" disabled={updating} className="dash-btn-primary" style={{ flex: 1 }}>
                    {updating ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button type="button" onClick={() => setEditingGame(null)} className="dash-btn-secondary">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal (with developer notification message) */}
        {deletingGame && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(8px)', padding: '20px' }}>
            <div style={{ background: '#1c0933', border: '1px solid rgba(239, 68, 68, 0.45)', borderRadius: '20px', padding: '28px', width: '100%', maxWidth: '460px', boxShadow: '0 20px 50px rgba(0, 0, 0, 0.65)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '19px', fontWeight: 700, margin: 0, color: '#f87171' }}>Remove Game</h3>
                <button onClick={() => setDeletingGame(null)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}>✕</button>
              </div>
              <p style={{ color: '#e2e8f0', fontSize: '14px', lineHeight: 1.5, marginBottom: '16px' }}>
                Permanently remove <strong>"{deletingGame.title}"</strong> (including scores &amp; reviews)?
                {deletingGame.developer_email ? (
                  <> An instant removal message will be sent to <strong>{deletingGame.developer_email}</strong> and shown on their Developer Dashboard.</>
                ) : (
                  <> If a developer owns this game, they will be notified automatically.</>
                )}
              </p>

              <form onSubmit={confirmDeleteGame} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px', textTransform: 'uppercase' }}>
                    Reason / Message to Developer (optional)
                  </label>
                  <textarea
                    rows="3"
                    placeholder="e.g. Broken controls or policy issue..."
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.06)', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#fff', fontSize: '13px', boxSizing: 'border-box', resize: 'vertical' }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setDeletingGame(null)} className="dash-btn-secondary">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isDeleting}
                    className="dash-btn-primary"
                    style={{ background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)', boxShadow: '0 4px 12px rgba(239, 68, 68, 0.35)' }}
                  >
                    {isDeleting ? 'Removing...' : 'Delete & Notify Developer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminGames;
