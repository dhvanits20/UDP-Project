import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import NewsletterSection from '../components/NewsletterSection';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE, getGamePlayPath, resolveAssetUrl } from '../utils/gameHelpers';

const Home = () => {
  const [games, setGames] = useState([]);
  const [categories, setCategories] = useState([]);
  const [highlights, setHighlights] = useState({ news: [] });
  const [loading, setLoading] = useState(true);
  const [showPromoVideo, setShowPromoVideo] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [gamesRes, catRes, hlRes] = await Promise.all([
          axios.get(`${API_BASE}/api/games`),
          axios.get(`${API_BASE}/api/games/categories`),
          axios.get(`${API_BASE}/api/games/highlights`).catch(() => ({ data: { news: [] } }))
        ]);
        setGames(gamesRes.data);
        setCategories(catRes.data);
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
    const timer = setTimeout(() => {
      if (window.jQuery) {
        const $ = window.jQuery;

        $('.set-bg').each(function () {
          var bg = $(this).data('setbg');
          if (bg) {
            $(this).css('background-image', 'url(' + bg + ')');
          }
        });

        if ($('.hero-slider').length > 0) {
          if ($('.hero-slider').hasClass('owl-loaded')) {
            $('.hero-slider').trigger('destroy.owl.carousel');
            $('.hero-slider').find('.owl-stage-outer').children().unwrap();
            $('.hero-slider').removeClass('owl-center owl-loaded owl-text-select-on');
          }

          $('.hero-slider').owlCarousel({
            loop: true,
            nav: false,
            dots: true,
            mouseDrag: false,
            animateOut: 'fadeOut',
            animateIn: 'fadeIn',
            items: 1,
            autoplay: true,
            autoplayTimeout: 10000,
          });

          var dot = $('.hero-slider .owl-dot');
          dot.each(function () {
            var index = $(this).index() + 1;
            if (index < 10) {
              $(this).html('0').append(index + '.');
            } else {
              $(this).html(index + '.');
            }
          });
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      if (window.jQuery && window.jQuery('.hero-slider').hasClass('owl-loaded')) {
        window.jQuery('.hero-slider').trigger('destroy.owl.carousel');
      }
    };
  }, [loading]);

  const spotlightGame = games.length > 0 ? games[0] : null;
  const otherGames = games.length > 1 ? games.slice(1, 4) : [];
  const trendingGames = games.slice(0, 3);

  return (
    <Layout>
      <section className="hero-section overflow-hidden">
        <div className="hero-slider owl-carousel">
          <div className="hero-item set-bg d-flex align-items-center justify-content-center text-center" data-setbg="/assets/img/slider-bg-1.jpg">
            <div className="container">
              <h2>Game on!</h2>
              <p>Play browser strategy classics, compete on live leaderboards, and earn Gamer Coins.<br />No downloads required — launch directly in your browser.</p>
              <Link to="/games" className="site-btn">Explore Games <img src="/assets/img/icons/double-arrow.png" alt="#" /></Link>
            </div>
          </div>
          <div className="hero-item set-bg d-flex align-items-center justify-content-center text-center" data-setbg="/assets/img/slider-bg-2.jpg">
            <div className="container">
              <h2>Build &amp; Play</h2>
              <p>Publish your HTML5 and indie web games to the ENDGAME community.<br />Track plays, player reviews, and rankings from your Developer Studio.</p>
              <Link to="/developer/register" className="site-btn">Join Creator Hub <img src="/assets/img/icons/double-arrow.png" alt="#" /></Link>
            </div>
          </div>
        </div>
      </section>

      {/* Intro section */}
      <section className="intro-section">
        <div className="container">
          <div className="row">
            {(highlights.news?.length > 0 ? highlights.news.slice(0, 3) : [
              { _id: 'f1', title: 'Browser Arena Ready', category: 'Games', summary: 'Play Chess AI, Tic-Tac-Toe, and community games right in your browser.' },
              { _id: 'f2', title: 'Climb the Leaderboard', category: 'Leaderboard', summary: 'Every match earns XP and Gamer Coins toward your Rewards Shop unlocks.' },
              { _id: 'f3', title: 'Creator Studio Open', category: 'Developers', summary: 'Upload packaged web games, track player engagement, and grow your audience.' }
            ]).map((item) => (
              <div className="col-md-4" key={item._id}>
                <div className="intro-text-box text-box text-white">
                  <div className="top-meta">
                    {item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-GB') : 'ENDGAME'} / in <Link to="/news">{item.category}</Link>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                  <Link to="/news" className="read-more">Read More <img src="/assets/img/icons/double-arrow.png" alt="#" /></Link>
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
              <ul className="blog-filter" style={{ position: 'relative', zIndex: 1000, pointerEvents: 'auto' }}>
                {categories.map(cat => (
                  <li key={cat._id}><Link to={`/games?genre=${cat.name}`}>{cat.name}</Link></li>
                ))}
              </ul>

              {!loading && spotlightGame && (
                <div className="blog-item" style={{ marginTop: '50px', overflow: 'hidden', display: 'flex', alignItems: 'flex-start' }}>
                  <div className="blog-thumb" style={{ flex: '0 0 320px', marginRight: '30px', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.05)', background: '#1a0628' }}>
                    <Link to={getGamePlayPath(spotlightGame)}>
                      <img src={resolveAssetUrl(spotlightGame.image_url)} alt={spotlightGame.title} style={{ width: '100%', height: '280px', objectFit: 'cover', display: 'block' }} />
                    </Link>
                  </div>
                  <div className="blog-text text-box text-white" style={{ flex: 1, marginBottom: 0, paddingTop: 0 }}>
                    <div className="top-meta" style={{ color: '#847ea1', fontSize: '13px', textTransform: 'uppercase', fontWeight: 700, marginBottom: '8px', letterSpacing: '1px' }}>
                      Recently Added / in <Link to={`/games?genre=${spotlightGame.category_id?.name}`} style={{ color: '#ff00ff' }}>{spotlightGame.category_id?.name || 'Strategy'}</Link>
                    </div>
                    <Link to={getGamePlayPath(spotlightGame)}>
                      <h3 className="text-white" style={{ fontSize: '26px', marginBottom: '15px', lineHeight: 1.2 }}>{spotlightGame.title}</h3>
                    </Link>
                    {spotlightGame.developer_name && (
                      <p className="mb-2 text-white-50" style={{ fontSize: '0.9rem' }}>By {spotlightGame.developer_name}</p>
                    )}
                    <p style={{ color: '#aaa6c7', fontSize: '15px', lineHeight: 1.6, marginBottom: '15px' }}>{spotlightGame.description}</p>
                    <Link to={getGamePlayPath(spotlightGame)} className="read-more">
                      PLAY GAME <img src="/assets/img/icons/double-arrow.png" alt="#" />
                    </Link>
                  </div>
                </div>
              )}

              {!loading && otherGames.map(og => (
                <div className="blog-item" key={og._id} style={{ marginTop: '50px', overflow: 'hidden', display: 'flex', alignItems: 'flex-start' }}>
                  <div className="blog-thumb" style={{ flex: '0 0 320px', marginRight: '30px', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.05)', background: '#1a0628' }}>
                    <Link to={getGamePlayPath(og)}>
                      <img src={resolveAssetUrl(og.image_url)} alt={og.title} style={{ width: '100%', height: '280px', objectFit: 'cover', display: 'block' }} />
                    </Link>
                  </div>
                  <div className="blog-text text-box text-white" style={{ flex: 1, marginBottom: 0, paddingTop: 0 }}>
                    <div className="top-meta" style={{ color: '#847ea1', fontSize: '13px', textTransform: 'uppercase', fontWeight: 700, marginBottom: '8px', letterSpacing: '1px' }}>
                      Recently Added / in <Link to={`/games?genre=${og.category_id?.name}`} style={{ color: '#ff00ff' }}>{og.category_id?.name || 'Games'}</Link>
                    </div>
                    <Link to={getGamePlayPath(og)}>
                      <h3 className="text-white" style={{ fontSize: '26px', marginBottom: '15px', lineHeight: 1.2 }}>{og.title}</h3>
                    </Link>
                    <p style={{ color: '#aaa6c7', fontSize: '15px', lineHeight: 1.6, marginBottom: '15px' }}>{og.description}</p>
                    <Link to={getGamePlayPath(og)} className="read-more">
                      PLAY GAME <img src="/assets/img/icons/double-arrow.png" alt="#" />
                    </Link>
                  </div>
                </div>
              ))}

              {loading && <p className="text-white mt-5">Loading games...</p>}
              {!loading && games.length === 0 && <p className="text-white mt-5">No games found.</p>}
            </div>

            <div className="col-xl-3 col-lg-4 col-md-5 sidebar">
              <div id="stickySidebar">
                <div className="widget-item">
                  <h4 className="widget-title">Trending</h4>
                  <div className="trending-widget">
                    {trendingGames.map(game => (
                      <div className="tw-item" key={game._id} style={{ marginBottom: '25px', display: 'flex', alignItems: 'center' }}>
                        <div className="tw-thumb" style={{ flex: '0 0 70px', marginRight: '15px', borderRadius: '5px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
                          <Link to={getGamePlayPath(game)}>
                            <img src={resolveAssetUrl(game.image_url)} alt={game.title} style={{ width: '100%', height: '70px', objectFit: 'cover' }} />
                          </Link>
                        </div>
                        <div className="tw-text" style={{ flex: 1 }}>
                          <div className="tw-meta" style={{ fontSize: '12px', color: '#847ea1', marginBottom: '2px' }}>
                            <Link to={`/games?genre=${game.category_id?.name}`} style={{ color: '#ff00ff' }}>{game.category_id?.name || 'Games'}</Link>
                          </div>
                          <Link to={getGamePlayPath(game)}>
                            <h5 className="text-white" style={{ fontSize: '16px', marginBottom: '5px', lineHeight: 1.3 }}>{game.title}</h5>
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
                        <li key={cat._id}><Link to={`/games?genre=${cat.name}`}>{cat.name}</Link></li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Promo Video Section — plays inline when clicked */}
      <section
        className="intro-video-section set-bg d-flex align-items-end"
        data-setbg="/assets/img/promo-bg.jpg"
        style={{ position: 'relative', overflow: 'hidden' }}
      >
        {showPromoVideo && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 20,
              background: 'rgba(10, 4, 22, 0.92)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
            }}
          >
            <button
              type="button"
              onClick={() => setShowPromoVideo(false)}
              aria-label="Close video"
              title="Close video"
              style={{
                position: 'absolute',
                top: '20px',
                right: '24px',
                zIndex: 25,
                background: 'rgba(217, 70, 239, 0.22)',
                border: '1px solid rgba(217, 70, 239, 0.6)',
                color: '#fff',
                fontSize: '20px',
                width: '44px',
                height: '44px',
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
              style={{
                width: '100%',
                maxWidth: '960px',
                maxHeight: '560px',
                borderRadius: '14px',
                border: '2px solid rgba(217, 70, 239, 0.5)',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.75)',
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
          <img src="/assets/img/icons/solid-right-arrow.png" alt="Play Video" />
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
