import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Layout from '../components/Layout';
import NewsletterSection from '../components/NewsletterSection';
import { API_BASE, resolveAssetUrl } from '../utils/gameHelpers';

const News = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeArticle, setActiveArticle] = useState(null);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/games/news`);
        setPosts(res.data || []);
      } catch (err) {
        console.error('Error fetching news:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPosts();
  }, []);

  const categories = ['All', ...Array.from(new Set(posts.map((p) => p.category).filter(Boolean)))];
  const visiblePosts = selectedCategory === 'All'
    ? posts
    : posts.filter((p) => p.category === selectedCategory);

  return (
    <Layout>
      <section className="page-top-section set-bg" style={{ backgroundImage: "url('/assets/img/page-top-bg/3.jpg')" }}>
        <div className="page-info">
          <h2>News</h2>
          <div className="site-breadcrumb">
            <Link to="/">Home</Link> /
            <span>News</span>
          </div>
        </div>
      </section>

      <section className="blog-page">
        <div className="container">
          <div className="row">
            <div className="col-xl-9 col-lg-8 col-md-7">
              <ul className="blog-filter">
                {categories.map((cat) => (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      style={{
                        background: selectedCategory === cat ? '#b01ba5' : 'rgba(255,255,255,0.08)',
                        color: '#fff',
                        border: 'none',
                        padding: '10px 22px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        borderRadius: '4px'
                      }}
                    >
                      {cat}
                    </button>
                  </li>
                ))}
              </ul>

              {loading ? (
                <p className="text-white mt-4">Loading platform news...</p>
              ) : visiblePosts.length > 0 ? (
                visiblePosts.map((news) => (
                  <div className="big-blog-item" key={news._id}>
                    <div className="blog-thumbnail">
                      <img
                        src={resolveAssetUrl(news.image_url) || '/assets/img/blog/1.jpg'}
                        alt={news.title}
                        style={{ width: '100%', height: '380px', objectFit: 'cover' }}
                      />
                    </div>
                    <div className="blog-content text-box text-white">
                      <div className="top-meta">
                        {new Date(news.createdAt).toLocaleDateString('en-GB')} / in{' '}
                        <button
                          type="button"
                          onClick={() => setSelectedCategory(news.category)}
                          style={{ background: 'none', border: 'none', color: '#b01ba5', fontWeight: 700, padding: 0, cursor: 'pointer' }}
                        >
                          {news.category}
                        </button>
                      </div>
                      <h3>{news.title}</h3>
                      <p>{news.summary}</p>
                      <button
                        type="button"
                        onClick={() => setActiveArticle(news)}
                        className="read-more"
                        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                      >
                        Read More <img src="/assets/img/icons/double-arrow.png" alt="#" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-white mt-4">No news posts in this category yet.</p>
              )}
            </div>

            <div className="col-xl-3 col-lg-4 col-md-5 sidebar">
              <div id="stickySidebar">
                <div className="widget-item">
                  <div className="categories-widget">
                    <h4 className="widget-title">Categories</h4>
                    <ul>
                      {categories.map((cat) => (
                        <li key={cat}>
                          <button
                            type="button"
                            onClick={() => setSelectedCategory(cat)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: selectedCategory === cat ? '#ff5ec4' : '#e2dcf5',
                              fontWeight: selectedCategory === cat ? 700 : 500,
                              padding: '4px 0',
                              fontSize: '15px',
                              cursor: 'pointer'
                            }}
                          >
                            {cat}
                          </button>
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

      {activeArticle && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(10, 3, 20, 0.85)',
            backdropFilter: 'blur(6px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div style={{ background: '#1c0933', border: '1px solid rgba(217, 70, 239, 0.4)', borderRadius: '18px', maxWidth: '680px', width: '100%', overflow: 'hidden', boxShadow: '0 25px 60px rgba(0,0,0,0.75)' }}>
            <img
              src={resolveAssetUrl(activeArticle.image_url) || '/assets/img/blog/1.jpg'}
              alt={activeArticle.title}
              style={{ width: '100%', height: '240px', objectFit: 'cover' }}
            />
            <div style={{ padding: '28px' }}>
              <div style={{ color: '#d946ef', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', marginBottom: '8px' }}>
                {activeArticle.category} • {new Date(activeArticle.createdAt).toLocaleDateString()} • By {activeArticle.author_name || 'ENDGAME Team'}
              </div>
              <h3 style={{ color: '#fff', fontWeight: 800, marginBottom: '14px' }}>{activeArticle.title}</h3>
              <p style={{ color: '#cbd5e1', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{activeArticle.content}</p>
              <div style={{ textAlign: 'right', marginTop: '20px' }}>
                <button type="button" onClick={() => setActiveArticle(null)} className="site-btn" style={{ padding: '10px 24px', fontSize: '13px' }}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <NewsletterSection />
    </Layout>
  );
};

export default News;
