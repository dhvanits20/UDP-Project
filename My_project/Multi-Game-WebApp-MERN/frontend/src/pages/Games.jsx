import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Layout from '../components/Layout';
import axios from 'axios';
import { API_BASE, getGamePlayPath, resolveAssetUrl } from '../utils/gameHelpers';

const Games = () => {
  const [games, setGames] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const genre = queryParams.get('genre');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [gamesRes, catRes] = await Promise.all([
          axios.get(`${API_BASE}/api/games`),
          axios.get(`${API_BASE}/api/games/categories`)
        ]);
        setGames(gamesRes.data);
        setCategories(catRes.data);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching data:', error);
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredGames = games.filter((g) => {
    if (genre && g.category_id?.name !== genre) return false;
    if (!normalizedQuery) return true;
    return (
      g.title?.toLowerCase().includes(normalizedQuery) ||
      g.description?.toLowerCase().includes(normalizedQuery) ||
      g.category_id?.name?.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <Layout>
      <section className="page-top-section set-bg" style={{ backgroundImage: "url('/assets/img/page-top-bg/1.jpg')" }}>
        <div className="page-info">
          <h2>Games</h2>
          <div className="site-breadcrumb">
            <Link to="/">Home</Link> /
            {genre ? (
              <>
                <Link to="/games">Games</Link> /
                <span>{genre}</span>
              </>
            ) : (
              <span>Games</span>
            )}
          </div>
        </div>
      </section>

      <section className="games-section">
        <div className="container">
          <div className="row mb-3">
            <div className="col-12">
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search games or genres..."
                  style={{
                    flex: 1,
                    minWidth: '180px',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(217, 70, 239, 0.35)',
                    color: '#fff',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="site-btn"
                    style={{ padding: '12px 18px', fontSize: '12px' }}
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="eg-chip-row mt-3">
                <Link to="/games" className={`eg-filter-chip ${!genre ? 'active' : ''}`}>All Games</Link>
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/games?genre=${encodeURIComponent(cat.name)}`}
                    className={`eg-filter-chip ${genre && genre.toLowerCase() === cat.name.toLowerCase() ? 'active' : ''}`}
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-xl-9 col-lg-8 col-md-12">
              <div className="row">
                {loading ? (
                  [1, 2, 3, 4, 5, 6].map((n) => (
                    <div className="col-lg-4 col-sm-6 mb-4" key={n}>
                      <div className="eg-skeleton" style={{ height: '270px', borderRadius: '12px' }} />
                    </div>
                  ))
                ) : filteredGames.length > 0 ? (
                  filteredGames.map(game => (
                    <div className="col-lg-4 col-sm-6 mb-4 d-flex" key={game._id}>
                      <div className="game-item eg-card-hover position-relative overflow-hidden d-flex flex-column w-100" style={{ background: 'rgba(255,255,255,0.05)', padding: '14px', borderRadius: '12px', border: '1px solid rgba(176,27,165,0.28)', marginBottom: 0 }}>
                        {game.category_id && (
                          <div className="category-tag" style={{ position: 'absolute', top: '22px', right: '22px', background: '#b01ba5', color: '#fff', fontSize: '10px', padding: '2px 10px', borderRadius: '20px', textTransform: 'uppercase', fontWeight: 'bold', zIndex: 10, boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
                            {game.category_id.name}
                          </div>
                        )}
                        <Link to={getGamePlayPath(game)} className="text-decoration-none">
                          <img src={resolveAssetUrl(game.image_url)} alt={game.title} loading="lazy" style={{ width: '100%', height: '180px', objectFit: 'cover', borderRadius: '8px', display: 'block' }} />
                          <h5 className="mt-3 text-white" style={{ paddingTop: 0, marginBottom: '6px' }}>{game.title}</h5>
                        </Link>
                        <p className="text-white-50 small mb-3">{game.category_id?.name || 'Uncategorized'}</p>
                        <Link to={getGamePlayPath(game)} className="read-more mt-auto">
                          Play Now <img src="/assets/img/icons/double-arrow.png" alt="" loading="lazy" />
                        </Link>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-12 text-white">
                    <p>No matching games found.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="col-xl-3 col-lg-4 col-md-5 sidebar game-page-sideber">
              <div id="stickySidebar">
                <div className="widget-item">
                  <div className="categories-widget">
                    <h4 className="widget-title">Categories / Genres</h4>
                    <ul>
                      <li><Link to="/games" style={!genre ? { color: '#ff00ff', fontWeight: 'bold' } : {}}>All Games</Link></li>
                      {categories.map(cat => (
                        <li key={cat._id}>
                          <Link to={`/games?genre=${cat.name}`} style={genre === cat.name ? { color: '#ff00ff', fontWeight: 'bold' } : {}}>
                            {cat.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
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

export default Games;
