import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE, getStoredUser } from '../utils/gameHelpers';

const GameReviewsSection = ({ gameId, gameTitle, onStatsChange }) => {
  const [reviews, setReviews] = useState([]);
  const [topScores, setTopScores] = useState([]);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState({ type: '', text: '' });

  const token = localStorage.getItem('token');

  const fetchCommunityData = useCallback(async () => {
    if (!gameId) return;
    try {
      const [revRes, scoreRes] = await Promise.all([
        axios.get(`${API_BASE}/api/games/${gameId}/reviews`),
        axios.get(`${API_BASE}/api/scores/top?game_id=${gameId}&limit=5`)
      ]);
      const nextReviews = revRes.data || [];
      setReviews(nextReviews);
      setTopScores(scoreRes.data || []);
      if (onStatsChange) {
        const avg = nextReviews.length > 0
          ? (nextReviews.reduce((acc, r) => acc + (r.rating || 0), 0) / nextReviews.length).toFixed(1)
          : null;
        onStatsChange({ count: nextReviews.length, avgRating: avg });
      }
    } catch (err) {
      console.error('Error loading reviews/scores:', err);
    }
  }, [gameId, onStatsChange]);

  useEffect(() => {
    fetchCommunityData();
  }, [fetchCommunityData]);

  if (!gameId) return null;

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setReviewFeedback({ type: 'error', text: 'Please log in to submit a review and earn +15 coins!' });
      return;
    }

    setSubmittingReview(true);
    setReviewFeedback({ type: '', text: '' });

    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.post(`${API_BASE}/api/games/${gameId}/reviews`, { rating, comment }, config);
      setReviewFeedback({ type: 'success', text: res.data.message || 'Review submitted! +15 Coins awarded 🪙' });
      setComment('');
      fetchCommunityData();

      if (res.data.totalCoins !== undefined) {
        const storedUser = getStoredUser() || {};
        localStorage.setItem('user', JSON.stringify({ ...storedUser, coins: res.data.totalCoins }));
        window.dispatchEvent(new Event('auth-change'));
      }
    } catch (err) {
      console.error('Error submitting review:', err);
      setReviewFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to submit review' });
    } finally {
      setSubmittingReview(false);
    }
  };

  const avgRating = reviews.length > 0
    ? (reviews.reduce((acc, r) => acc + (r.rating || 0), 0) / reviews.length).toFixed(1)
    : null;

  return (
    <div style={{ marginTop: '48px' }}>
      {/* Game Mini Leaderboard */}
      <div style={{ background: '#1c0933', border: '1px solid rgba(56, 189, 248, 0.3)', borderRadius: '16px', padding: '22px 24px', marginBottom: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <h4 style={{ color: '#fff', fontSize: '18px', fontWeight: 800, margin: 0 }}>
            🏆 {gameTitle} Top Scores
          </h4>
          <Link to="/leaderboard" style={{ color: '#38bdf8', fontSize: '13px', fontWeight: 700, textDecoration: 'none' }}>
            Full Global Leaderboard →
          </Link>
        </div>

        {topScores.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {topScores.map((entry, idx) => (
              <div
                key={entry._id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  background: 'rgba(255, 255, 255, 0.04)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ color: idx === 0 ? '#fbbf24' : '#d946ef', fontWeight: 800, width: '24px' }}>#{idx + 1}</span>
                  <span style={{ color: '#fff', fontWeight: 600 }}>{entry.user_id?.name || 'Player'}</span>
                </div>
                <span style={{ color: '#fbbf24', fontWeight: 800, fontFamily: "'Orbitron', sans-serif" }}>
                  {Number(entry.score).toLocaleString()} pts
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: 0 }}>
            No scores recorded for {gameTitle} yet. Log in and play to claim #1!
          </p>
        )}
      </div>

      {/* Reviews Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '14px' }}>
        <h3 style={{ color: '#fff', fontSize: '24px', fontWeight: 800, margin: 0 }}>
          Player Reviews ({reviews.length})
        </h3>
        {avgRating && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(251, 191, 36, 0.1)', padding: '6px 14px', borderRadius: '20px', border: '1px solid rgba(251, 191, 36, 0.3)' }}>
            <span style={{ color: '#fbbf24', fontSize: '16px' }}>★</span>
            <span style={{ color: '#fff', fontWeight: 800, fontSize: '15px' }}>{avgRating} / 5</span>
          </div>
        )}
      </div>

      {/* Submit Review Card */}
      <div style={{ background: '#1c0933', border: '1px solid rgba(176, 27, 165, 0.35)', borderRadius: '16px', padding: '24px', marginBottom: '32px' }}>
        <h4 style={{ color: '#fff', fontSize: '18px', fontWeight: 700, marginBottom: '10px' }}>
          Rate & Review {gameTitle}
        </h4>
        <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '20px' }}>
          Share your rating for {gameTitle} and earn <strong style={{ color: '#fbbf24' }}>+15 Gamer Coins</strong> into your wallet!
        </p>

        {reviewFeedback.text && (
          <div style={{
            padding: '12px 16px',
            borderRadius: '10px',
            marginBottom: '16px',
            fontSize: '14px',
            fontWeight: 600,
            background: reviewFeedback.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            color: reviewFeedback.type === 'success' ? '#34d399' : '#f87171',
            border: `1px solid ${reviewFeedback.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
          }}>
            {reviewFeedback.text}
          </div>
        )}

        {token ? (
          <form onSubmit={handleReviewSubmit}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', color: '#cbd5e1', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', marginBottom: '8px' }}>
                Your Rating
              </label>
              <div style={{ display: 'flex', gap: '6px', cursor: 'pointer' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <span
                    key={star}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    style={{
                      fontSize: '28px',
                      color: (hoverRating || rating) >= star ? '#fbbf24' : '#475569',
                      transition: 'color 0.15s, transform 0.15s',
                      transform: (hoverRating || rating) >= star ? 'scale(1.15)' : 'scale(1)'
                    }}
                  >
                    ★
                  </span>
                ))}
                <span style={{ marginLeft: '12px', alignSelf: 'center', color: '#fbbf24', fontWeight: 700, fontSize: '14px' }}>
                  {rating} / 5 Stars
                </span>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', color: '#cbd5e1', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', marginBottom: '8px' }}>
                Your Review
              </label>
              <textarea
                rows="3"
                placeholder="What did you think of the gameplay, mechanics, and design?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: '10px',
                  color: '#fff',
                  fontSize: '14px',
                  resize: 'vertical',
                  boxSizing: 'border-box'
                }}
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="site-btn"
              style={{ padding: '10px 24px', fontSize: '13px' }}
            >
              {submittingReview ? 'Submitting...' : 'Post Review (+15 🪙)'}
            </button>
          </form>
        ) : (
          <div style={{ padding: '16px', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <span style={{ color: '#94a3b8', fontSize: '14px' }}>Log in to post a review and earn gamer coins.</span>
            <Link to="/login" className="site-btn" style={{ padding: '8px 18px', fontSize: '12px' }}>
              Log In Now
            </Link>
          </div>
        )}
      </div>

      {/* Reviews List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {reviews.length > 0 ? (
          reviews.map((rev) => (
            <div
              key={rev._id}
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '12px',
                padding: '18px 20px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #b01ba5, #771680)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '12px',
                    color: '#fff'
                  }}>
                    {(rev.user_id?.name || 'Player').substring(0, 2).toUpperCase()}
                  </div>
                  <span style={{ color: '#fff', fontWeight: 700, fontSize: '15px' }}>
                    {rev.user_id?.name || 'Player'}
                  </span>
                  {rev.user_id?.vip_badge && (
                    <span style={{ background: 'rgba(251, 191, 36, 0.18)', border: '1px solid rgba(251, 191, 36, 0.45)', color: '#fbbf24', fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: '12px' }}>
                      👑 VIP
                    </span>
                  )}
                </div>
                <div style={{ color: '#fbbf24', fontSize: '14px' }}>
                  {'★'.repeat(rev.rating || 5)}{'☆'.repeat(5 - (rev.rating || 5))}
                </div>
              </div>
              {rev.comment && (
                <p style={{ color: '#cbd5e1', fontSize: '14px', lineHeight: 1.6, margin: '8px 0 0 0' }}>
                  {rev.comment}
                </p>
              )}
              <div style={{ color: '#64748b', fontSize: '11px', marginTop: '10px' }}>
                Posted on {new Date(rev.createdAt).toLocaleDateString()}
              </div>
            </div>
          ))
        ) : (
          <div style={{ textAlign: 'center', padding: '36px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '12px', color: '#94a3b8' }}>
            <p style={{ margin: 0, fontSize: '15px' }}>No reviews yet for this title. Be the first player to rate it above!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default GameReviewsSection;
