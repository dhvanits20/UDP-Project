import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Layout from '../components/Layout';
import NewsletterSection from '../components/NewsletterSection';
import UserAvatar from '../components/UserAvatar';
import { API_BASE, getGamePlayPath, resolveAssetUrl } from '../utils/gameHelpers';

const Leaderboard = () => {
  const [scores, setScores] = useState([]);
  const [games, setGames] = useState([]);
  const [selectedGameId, setSelectedGameId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API_BASE}/api/games`)
      .then((res) => setGames(res.data || []))
      .catch((err) => console.error('Error loading games filter:', err));
  }, []);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        const query = selectedGameId ? `?limit=25&game_id=${selectedGameId}` : '?limit=25';
        const res = await axios.get(`${API_BASE}/api/scores/top${query}`);
        setScores(res.data || []);
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, [selectedGameId]);

  return (
    <Layout>
      <section className="page-top-section set-bg" style={{ backgroundImage: "url('/assets/img/page-top-bg/1.jpg')" }}>
        <div className="page-info">
          <h2>Leaderboard</h2>
          <div className="site-breadcrumb">
            <Link to="/">Home</Link> /
            <span>Leaderboard</span>
          </div>
        </div>
      </section>

      <section className="games-section" style={{ minHeight: '65vh', padding: '60px 0 90px' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h2 className="text-white" style={{ fontWeight: 900, marginBottom: '6px' }}>🏆 Global High Scores</h2>
              <p style={{ color: '#94a3b8', margin: 0 }}>Top player performances across all ENDGAME titles.</p>
            </div>

            <select
              value={selectedGameId}
              onChange={(e) => setSelectedGameId(e.target.value)}
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                background: '#1c0933',
                border: '1px solid rgba(217, 70, 239, 0.4)',
                color: '#fff',
                fontSize: '14px',
                outline: 'none'
              }}
            >
              <option value="">All Games</option>
              {games.map((g) => (
                <option key={g._id} value={g._id}>{g.title}</option>
              ))}
            </select>
          </div>

          <div style={{ background: 'rgba(28, 9, 51, 0.85)', border: '1px solid rgba(176, 27, 165, 0.35)', borderRadius: '18px', padding: '24px', overflowX: 'auto' }}>
            {loading ? (
              <p className="text-white text-center my-4">Loading leaderboard...</p>
            ) : scores.length > 0 ? (
              <table className="table table-dark table-borderless mb-0" style={{ background: 'transparent' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', fontSize: '12px', textTransform: 'uppercase' }}>
                    <th>Rank</th>
                    <th>Player</th>
                    <th>Game</th>
                    <th>Score</th>
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Play</th>
                  </tr>
                </thead>
                <tbody>
                  {scores.map((entry, idx) => (
                    <tr key={entry._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ fontWeight: 900, color: idx === 0 ? '#fbbf24' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#fb923c' : '#d946ef', fontSize: '16px' }}>
                        #{idx + 1}
                      </td>
                      <td style={{ fontWeight: 700, color: '#fff' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <UserAvatar user={entry.user_id} name={entry.user_id?.name || 'Player'} size={32} radius="50%" />
                          <span>{entry.user_id?.name || 'Player'}</span>
                          {entry.user_id?.vip_badge && <span title="VIP Player">👑</span>}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          {entry.game_id?.image_url && (
                            <img
                              src={resolveAssetUrl(entry.game_id.image_url)}
                              alt={entry.game_id.title}
                              style={{ width: '32px', height: '32px', borderRadius: '6px', objectFit: 'cover' }}
                            />
                          )}
                          <span style={{ color: '#e2e8f0' }}>{entry.game_id?.title || 'Game'}</span>
                        </div>
                      </td>
                      <td style={{ color: '#fbbf24', fontWeight: 800, fontFamily: "'Orbitron', sans-serif" }}>
                        {Number(entry.score).toLocaleString()} pts
                      </td>
                      <td style={{ color: '#94a3b8', fontSize: '13px' }}>
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link to={getGamePlayPath(entry.game_id)} className="site-btn" style={{ padding: '6px 14px', fontSize: '11px' }}>
                          Challenge
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-center py-5">
                <p style={{ color: '#94a3b8', marginBottom: '16px' }}>No scores recorded for this filter yet.</p>
                <Link to="/games" className="site-btn">Browse Games</Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <NewsletterSection />
    </Layout>
  );
};

export default Leaderboard;
