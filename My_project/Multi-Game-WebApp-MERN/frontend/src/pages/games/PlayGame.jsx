import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import Layout from '../../components/Layout';
import GameReviewsSection from '../../components/GameReviewsSection';
import { useGameLimit } from '../../hooks/useGameLimit';
import { API_BASE, getGamePlayPath, resolveAssetUrl } from '../../utils/gameHelpers';

const RUNTIME_LABELS = {
  html5: 'HTML5 Browser',
  java: 'Java Web Runtime',
  python: 'Python Web Runtime',
  '3d': '3D WebGL Viewer',
  external: 'Browser Embed',
  unsupported: 'Web Build Unavailable',
  unknown: 'Browser Game',
};

const PlayGame = () => {
  const { id } = useParams();
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [gameActive, setGameActive] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [reviewStats, setReviewStats] = useState({ count: 0, avgRating: null });
  const { checkLimitAndIncrement } = useGameLimit();
  const stageRef = useRef(null);

  useEffect(() => {
    const fetchGame = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/games/${id}`);
        setGame(res.data);
      } catch (error) {
        console.error('Error fetching game:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchGame();
  }, [id]);

  const handleStartGame = () => {
    if (!checkLimitAndIncrement()) return;
    setIframeKey((k) => k + 1);
    setGameActive(true);
  };

  const handleFullscreen = () => {
    if (stageRef.current?.requestFullscreen) {
      stageRef.current.requestFullscreen().catch(() => {});
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen d-flex align-items-center justify-content-center text-white" style={{ background: '#2d1854' }}>
          <h2>Loading Game...</h2>
        </div>
      </Layout>
    );
  }

  if (!game) {
    return (
      <Layout>
        <div className="min-h-screen d-flex align-items-center justify-content-center text-white" style={{ background: '#2d1854' }}>
          <h2>Game Not Found</h2>
          <Link to="/games" className="site-btn ml-3">Back to Games</Link>
        </div>
      </Layout>
    );
  }

  const builtInPath = getGamePlayPath(game);
  const isBuiltInReactGame = builtInPath !== `/play/${game._id}`;
  const resolvedImage = resolveAssetUrl(game.image_url) || '/assets/img/games/1.jpg';
  const entryPath = game.game_entry_point
    || (game.game_file && !/\.(zip|rar|7z|tar|gz|exe|msi|bat|cmd|sh|dmg)$/i.test(game.game_file) ? game.game_file : null);
  const iframeSrc = entryPath ? resolveAssetUrl(entryPath) : null;
  const runtimeLabel = RUNTIME_LABELS[game.game_type] || 'Browser Game';
  const developerName = game.developer_id?.studio_name || game.developer_id?.name || 'Community';

  return (
    <Layout>
      <section className="page-top-section set-bg" style={{ backgroundImage: "url('/assets/img/page-top-bg/1.jpg')" }}>
        <div className="page-info">
          <h2>{game.title}</h2>
          <div className="site-breadcrumb">
            <Link to="/">Home</Link> /
            <Link to="/games">Games</Link> /
            <span>{game.title}</span>
          </div>
        </div>
      </section>

      <section className="games-single-page">
        <div className="container">
          <div className="row">
            <div className="col-xl-9 col-lg-8 col-md-7 game-single-content">
              <div className="gs-meta">
                {developerName} / in{' '}
                <Link to={`/games?genre=${encodeURIComponent(game.category_id?.name || '')}`}>
                  {game.category_id?.name || 'Games'}
                </Link>
              </div>
              <h2 className="gs-title">{game.title}</h2>

              {/* Game Arena Card — styled consistently with Chess and Tic-Tac-Toe */}
              <div className="mt-4">
                <div
                  className="game-card"
                  style={{
                    background: 'rgba(15, 5, 25, 0.85)',
                    padding: '30px',
                    borderRadius: '15px',
                    border: '1px solid #b01ba5',
                    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.45)',
                  }}
                >
                  {isBuiltInReactGame ? (
                    <div className="text-center py-4">
                      <img
                        src={resolvedImage}
                        alt={game.title}
                        style={{ maxWidth: '300px', maxHeight: '220px', objectFit: 'cover', borderRadius: '12px', marginBottom: '24px', border: '1px solid rgba(176, 27, 165, 0.4)' }}
                      />
                      <h3 className="text-white mb-3">Ready to Play {game.title}?</h3>
                      <p style={{ color: '#aaa6c7', maxWidth: '540px', margin: '0 auto 24px', lineHeight: 1.6 }}>{game.description}</p>
                      <Link to={builtInPath} className="site-btn">
                        Play Game <img src="/assets/img/icons/double-arrow.png" alt="#" />
                      </Link>
                    </div>
                  ) : iframeSrc && !gameActive ? (
                    <div className="text-center py-4">
                      <img
                        src={resolvedImage}
                        alt={game.title}
                        style={{ maxWidth: '300px', maxHeight: '220px', objectFit: 'cover', borderRadius: '12px', marginBottom: '24px', border: '1px solid rgba(176, 27, 165, 0.4)' }}
                      />
                      <h3 className="text-white mb-3">Ready to Play {game.title}?</h3>
                      <p style={{ color: '#aaa6c7', maxWidth: '540px', margin: '0 auto 24px', lineHeight: 1.6 }}>{game.description}</p>
                      <button type="button" className="site-btn" onClick={handleStartGame}>
                        Start Game <img src="/assets/img/icons/double-arrow.png" alt="#" />
                      </button>
                    </div>
                  ) : iframeSrc && gameActive ? (
                    <div>
                      <div
                        ref={stageRef}
                        style={{
                          position: 'relative',
                          width: '100%',
                          height: 'min(68vh, 600px)',
                          minHeight: '360px',
                          overflow: 'hidden',
                          borderRadius: '12px',
                          background: '#120420',
                          border: '1px solid rgba(176, 27, 165, 0.35)',
                        }}
                      >
                        <iframe
                          key={iframeKey}
                          src={iframeSrc}
                          title={game.title}
                          style={{ width: '100%', height: '100%', border: 'none' }}
                          allowFullScreen
                          sandbox="allow-scripts allow-same-origin allow-popups allow-modals allow-forms allow-pointer-lock"
                        ></iframe>
                      </div>
                      <div className="d-flex justify-content-center gap-2 mt-4 flex-wrap">
                        <button
                          type="button"
                          className="site-btn mr-2"
                          onClick={() => setIframeKey((k) => k + 1)}
                        >
                          Restart
                        </button>
                        <button
                          type="button"
                          className="site-btn mr-2"
                          style={{ background: '#4c1d95' }}
                          onClick={handleFullscreen}
                        >
                          Fullscreen
                        </button>
                        <button
                          type="button"
                          className="site-btn"
                          style={{ background: '#6c757d' }}
                          onClick={() => setGameActive(false)}
                        >
                          Exit
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <img
                        src={resolvedImage}
                        alt={game.title}
                        style={{ maxWidth: '300px', maxHeight: '220px', objectFit: 'cover', borderRadius: '12px', marginBottom: '24px', border: '1px solid rgba(176, 27, 165, 0.4)' }}
                      />
                      <h3 className="text-white mb-3">{game.title}</h3>
                      <p style={{ color: '#aaa6c7', maxWidth: '540px', margin: '0 auto 24px', lineHeight: 1.6 }}>{game.description}</p>
                      <p style={{ color: '#fbbf24', margin: 0, fontSize: '0.95rem' }}>
                        Browser runtime is unavailable for this upload format (HTML5/JS, Java .jar, Python .py, and 3D .obj packages are supported in-browser).
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <GameReviewsSection gameId={id} gameTitle={game.title} onStatsChange={setReviewStats} />
            </div>

            {/* Sidebar — standard theme .rating-widget matching Chess and Tic-Tac-Toe */}
            <div className="col-xl-3 col-lg-4 col-md-5 sidebar game-page-sideber">
              <div id="stickySidebar">
                <div className="widget-item">
                  <div className="rating-widget">
                    <h4 className="widget-title">Game Info</h4>
                    <ul>
                      <li>Category<span>{game.category_id?.name || 'Uncategorized'}</span></li>
                      <li>Developer<span>{developerName}</span></li>
                      <li>Mode<span>{runtimeLabel}</span></li>
                      <li>Reviews<span>{reviewStats.count}</span></li>
                    </ul>
                    <div className="rating">
                      <h5>
                        <i>Rating</i>
                        <span>{reviewStats.avgRating ? reviewStats.avgRating : 'N/A'}</span>
                        {reviewStats.avgRating ? ' / 5' : ''}
                      </h5>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>
    </Layout>
  );
};

export default PlayGame;
