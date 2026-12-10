import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import NewsletterSection from '../components/NewsletterSection';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE, getGamePlayPath, resolveAssetUrl } from '../utils/gameHelpers';

const HERO_SLIDES = [
  {
    bg: '/assets/img/slider-bg-1.jpg',
    title: 'Game on!',
    subtitle: 'Play browser strategy classics, compete on live leaderboards, and earn Gamer Coins. No downloads required — launch directly in your browser.',
    ctaText: 'Explore Games',
    ctaTo: '/games',
  },
  {
    bg: '/assets/img/slider-bg-2.jpg',
    title: 'Build & Play',
    subtitle: 'Publish your HTML5, Java, Python, and 3D indie web games to the ENDGAME community. Track plays, reviews, and rankings from Developer Studio.',
    ctaText: 'Join Creator Hub',
    ctaTo: '/developer/register',
  },
];

const Home = () => {
  const [games, setGames] = useState([]);
  const [categories, setCategories] = useState([]);
  const [highlights, setHighlights] = useState({ news: [] });
  const [loading, setLoading] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);
  const [showPromoVideo, setShowPromoVideo] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [gamesRes, catRes, hlRes] = await Promise.all([
          axios.get(`${API_BASE}/api/games`),
          axios.get(`${API_BASE}/api/games/categories`),
          axios.get(`${API_BASE}/api/games/highlights`).catch(() => ({ data: { news: [] } }))
        ]);
        setGames(gamesRes.data || []);
        setCategories(catRes.data || []);
        setHighlights(hlRes.data || { news: [] });
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  const spotlightGame = games.length > 0 ? games[0] : null;
  const otherGames = games.length > 1 ? games.slice(1, 4) : [];
  const trendingGames = games.slice(0, 3);
  const currentSlide = HERO_SLIDES[activeSlide];

  return (
    <Layout>
      {/* Dynamic Pure-React Hero Section (Zero jQuery/Carousel Lag) */}
      <section className="hero-section overflow-hidden eg-hero-wrap">
        <div
          className="hero-item d-flex align-items-center justify-content-center text-center eg-hero-slide"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(13,5,27,0.45) 0%, rgba(13,5,27,0.78) 100%), url('${currentSlide.bg}')`,
          }}
        >
          <div className="container">
            <h2 key={`title-${activeSlide}`} className="eg-fade-in">{currentSlide.title}</h2>
            <p key={`sub-${activeSlide}`} className="eg-fade-in">{currentSlide.subtitle}</p>
            <Link to={currentSlide.ctaTo} className="site-btn">
              {currentSlide.ctaText} <img src="/assets/img/icons/double-arrow.png" alt="" />
            </Link>
          </div>
        </div>

        <div className="eg-hero-dots" role="tablist" aria-label="Hero slides">
          {HERO_SLIDES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveSlide(idx)}
              className={`eg-hero-dot ${activeSlide === idx ? 'active' : ''}`}
              aria-label={`Slide ${idx + 1}`}
            >
              0{idx + 1}.
            </button>
          ))}
        </div>
      </section>

      {/* Intro Highlights */}
      <section className="intro-section">
        <div className="container">
          <div className="row">
            {(highlights.news?.length > 0 ? highlights.news.slice(0, 3) : [
              { _id: 'f1', title: 'Browser Arena Ready', category: 'Games', summary: 'Play Chess AI, Tic-Tac-Toe, and community games right in your browser.' },
              { _id: 'f2', title: 'Climb the Leaderboard', category: 'Leaderboard', summary: 'Every match earns XP and Gamer Coins toward your Rewards Shop unlocks.' },
              { _id: 'f3', title: 'Creator Studio Open', category: 'Developers', summary: 'Upload packaged web games, track player engagement, and grow your audience.' }
            ]).map((item) => (
              <div className="col-md-4 mb-4 mb-md-0" key={item._id}>
                <div className="intro-text-box text-box text-white">
                  <div className="top-meta">
                    {item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-GB') : 'ENDGAME'} / in <Link to="/news">{item.category}</Link>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                  <Link to="/news" className="read-more">Read More <img src="/assets/img/icons/double-arrow.png" alt="" loading="lazy" /></Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Games section */}
      <section className="blog-section spad">
        <div className="container">
          <div className="row">
            <div className="col-xl-9 col-lg-8 col-md-7">
              <div className="section-title text-white">
                <h2>Latest Games</h2>
              </div>
              <ul className="blog-filter">
                {categories.map(cat => (
                  <li key={cat._id}><Link to={`/games?genre=${encodeURIComponent(cat.name)}`}>{cat.name}</Link></li>
                ))}
              </ul>

              {loading && (
                <div className="mt-4">
                  {[1, 2].map((n) => (
                    <div key={n} className="eg-skeleton eg-skeleton-row mb-4" />
                  ))}
                </div>
              )}

              {!loading && spotlightGame && (
                <div className="blog-item eg-game-row mt-4">
                  <div className="blog-thumb eg-game-row-thumb">
                    <Link to={getGamePlayPath(spotlightGame)}>
                      <img src={resolveAssetUrl(spotlightGame.image_url)} alt={spotlightGame.title} />
                    </Link>
                  </div>
                  <div className="blog-text text-box text-white flex-grow-1 mb-0 pt-0">
                    <div className="top-meta">
                      Recently Added / in <Link to={`/games?genre=${encodeURIComponent(spotlightGame.category_id?.name || '')}`} style={{ color: '#ff00ff' }}>{spotlightGame.category_id?.name || 'Strategy'}</Link>
                    </div>
                    <Link to={getGamePlayPath(spotlightGame)}>
                      <h3 className="text-white">{spotlightGame.title}</h3>
                    </Link>
                    {spotlightGame.developer_name && (
                      <p className="mb-2 text-white-50" style={{ fontSize: '0.9rem' }}>By {spotlightGame.developer_name}</p>
                    )}
                    <p>{spotlightGame.description}</p>
                    <Link to={getGamePlayPath(spotlightGame)} className="read-more">
                      PLAY GAME <img src="/assets/img/icons/double-arrow.png" alt="" loading="lazy" />
                    </Link>
                  </div>
                </div>
              )}

              {!loading && otherGames.map(og => (
                <div className="blog-item eg-game-row mt-4" key={og._id}>
                  <div className="blog-thumb eg-game-row-thumb">
                    <Link to={getGamePlayPath(og)}>
                      <img src={resolveAssetUrl(og.image_url)} alt={og.title} loading="lazy" />
                    </Link>
                  </div>
                  <div className="blog-text text-box text-white flex-grow-1 mb-0 pt-0">
                    <div className="top-meta">
                      Recently Added / in <Link to={`/games?genre=${encodeURIComponent(og.category_id?.name || '')}`} style={{ color: '#ff00ff' }}>{og.category_id?.name || 'Games'}</Link>
                    </div>
                    <Link to={getGamePlayPath(og)}>
                      <h3 className="text-white">{og.title}</h3>
                    </Link>
                    <p>{og.description}</p>
                    <Link to={getGamePlayPath(og)} className="read-more">
                      PLAY GAME <img src="/assets/img/icons/double-arrow.png" alt="" loading="lazy" />
                    </Link>
                  </div>
                </div>
              ))}

              {!loading && games.length === 0 && <p className="text-white mt-5">No games found.</p>}
            </div>

            <div className="col-xl-3 col-lg-4 col-md-5 sidebar">
              <div>
                <div className="widget-item">
                  <h4 className="widget-title">Trending</h4>
                  <div className="trending-widget">
                    {trendingGames.map(game => (
                      <div className="tw-item" key={game._id} style={{ marginBottom: '20px', display: 'flex', alignItems: 'center' }}>
                        <div className="tw-thumb" style={{ flex: '0 0 68px', marginRight: '14px', borderRadius: '6px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
                          <Link to={getGamePlayPath(game)}>
                            <img src={resolveAssetUrl(game.image_url)} alt={game.title} loading="lazy" style={{ width: '100%', height: '68px', objectFit: 'cover' }} />
                          </Link>
                        </div>
                        <div className="tw-text" style={{ flex: 1 }}>
                          <div className="tw-meta" style={{ fontSize: '12px', color: '#847ea1', marginBottom: '2px' }}>
                            <Link to={`/games?genre=${encodeURIComponent(game.category_id?.name || '')}`} style={{ color: '#ff00ff' }}>{game.category_id?.name || 'Games'}</Link>
                          </div>
                          <Link to={getGamePlayPath(game)}>
                            <h5 className="text-white" style={{ fontSize: '15px', marginBottom: '4px', lineHeight: 1.3 }}>{game.title}</h5>
                          </Link>
                        </div>
                      </div>
                    ))}
                    {!loading && trendingGames.length === 0 && (
                      <div className="tw-item"><div className="tw-text"><h5 className="text-white">No games found</h5></div></div>
                    )}
                  </div>
                </div>

                <div className="widget-item">
                  <div className="categories-widget">
                    <h4 className="widget-title">Categories</h4>
                    <ul>
                      {categories.map(cat => (
                        <li key={cat._id}><Link to={`/games?genre=${encodeURIComponent(cat.name)}`}>{cat.name}</Link></li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Promo Video Section — only fetches video when user clicks Play */}
      <section
        className="intro-video-section d-flex align-items-end"
        style={{ position: 'relative', overflow: 'hidden', backgroundImage: "url('/assets/img/promo-bg.jpg')" }}
      >
        {showPromoVideo && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 20,
              background: 'rgba(10, 4, 22, 0.94)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
          >
            <button
              type="button"
              onClick={() => setShowPromoVideo(false)}
              aria-label="Close video"
              title="Close video"
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                zIndex: 25,
                background: 'rgba(217, 70, 239, 0.25)',
                border: '1px solid rgba(217, 70, 239, 0.65)',
                color: '#fff',
                fontSize: '18px',
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              ✕
            </button>
            <video
              src="/assets/video/endgame-promo.webm"
              poster="/assets/img/promo-bg.jpg"
              controls
              autoPlay
              playsInline
              loop
              preload="none"
              style={{
                width: '100%',
                maxWidth: '920px',
                maxHeight: '520px',
                borderRadius: '14px',
                border: '2px solid rgba(217, 70, 239, 0.5)',
                background: '#000',
              }}
            />
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowPromoVideo(true)}
          className="video-play-btn"
          title="Play ENDGAME Promo Video"
          style={{ border: 'none', cursor: 'pointer', padding: '0 0 0 6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <img src="/assets/img/icons/solid-right-arrow.png" alt="Play Video" loading="lazy" />
        </button>
        <div className="container">
          <div className="video-text">
            <h2>Compete for the Top Rank</h2>
            <p>Earn Gamer Coins, unlock achievements, and challenge top players across every title on ENDGAME.</p>
          </div>
        </div>
      </section>

      <NewsletterSection />
    </Layout>
  );
};

export default Home;
