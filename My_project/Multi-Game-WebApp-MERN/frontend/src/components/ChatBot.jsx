import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { API_BASE, getGamePlayPath } from '../utils/gameHelpers';

// ── Mood emoji map ──────────────────────────────────────────────────────────
const MOOD_EMOJIS = {
  happy: '😄', excited: '🤩', bored: '😑', stressed: '😤',
  sad: '😢', competitive: '🏆', curious: '🤔', tired: '😴',
  angry: '😠', lonely: '🥺', chill: '😎',
};

// ── Quick mood chips to get started ────────────────────────────────────────
const QUICK_MOODS = [
  { label: '😄 Happy',       text: "I'm feeling happy and want to have some fun!" },
  { label: '🤩 Excited',     text: "I'm super excited and want something action-packed!" },
  { label: '😑 Bored',       text: "I'm bored and need something interesting to play." },
  { label: '😤 Stressed',    text: "I'm stressed and want something relaxing." },
  { label: '🏆 Competitive', text: "I'm in a competitive mood and want to win!" },
  { label: '😎 Chill',       text: "I want to chill with an easy casual game." },
];

// ── Single message bubble ───────────────────────────────────────────────────
function MessageBubble({ msg }) {
  const isBot = msg.role === 'bot';
  return (
    <div style={{
      display: 'flex',
      justifyContent: isBot ? 'flex-start' : 'flex-end',
      marginBottom: '10px',
      alignItems: 'flex-end',
      gap: '8px',
    }}>
      {isBot && (
        <div style={{
          width: 32, height: 32, borderRadius: '50%',
          background: 'linear-gradient(135deg, #b01ba5, #771680)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '16px', flexShrink: 0,
        }}>🕹️</div>
      )}
      <div style={{
        maxWidth: '78%',
        background: isBot
          ? 'linear-gradient(135deg, rgba(176,27,165,0.15), rgba(119,22,128,0.15))'
          : 'linear-gradient(135deg, #b01ba5, #771680)',
        border: isBot ? '1px solid rgba(176,27,165,0.4)' : 'none',
        borderRadius: isBot ? '18px 18px 18px 4px' : '18px 18px 4px 18px',
        padding: '10px 14px',
        color: '#fff',
        fontSize: '0.88rem',
        lineHeight: '1.5',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}>
        {/* Render **bold** markdown-like text */}
        {msg.text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
          /^\*\*[^*]+\*\*$/.test(part)
            ? <strong key={i}>{part.slice(2, -2)}</strong>
            : part
        )}

        {/* Game cards */}
        {msg.games && msg.games.length > 0 && (
          <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {msg.games.slice(0, 3).map((g) => (
              <a
                key={g._id}
                href={getGamePlayPath(g)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '8px',
                  background: 'rgba(255,255,255,0.1)', borderRadius: '8px',
                  padding: '6px 10px', textDecoration: 'none', color: '#fff',
                  border: '1px solid rgba(255,255,255,0.15)',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
              >
                {g.image_url
                  ? <img src={g.image_url} alt={g.title} style={{ width: 32, height: 32, borderRadius: 6, objectFit: 'cover' }} />
                  : <div style={{ width: 32, height: 32, borderRadius: 6, background: 'rgba(176,27,165,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>🎮</div>
                }
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{g.title}</div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.75 }}>{g.category}</div>
                </div>
                <span style={{ marginLeft: 'auto', fontSize: '0.75rem', opacity: 0.8 }}>Play →</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Typing indicator ────────────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', marginBottom: '10px' }}>
      <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg, #b01ba5, #771680)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>🕹️</div>
      <div style={{ display: 'flex', gap: '4px', background: 'rgba(176,27,165,0.15)', border: '1px solid rgba(176,27,165,0.4)', borderRadius: '18px 18px 18px 4px', padding: '12px 16px' }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 7, height: 7, borderRadius: '50%',
            background: '#b01ba5',
            animation: 'chatBotBounce 1.2s infinite',
            animationDelay: `${i * 0.2}s`,
          }} />
        ))}
      </div>
    </div>
  );
}

// ── Main ChatBot component ──────────────────────────────────────────────────
const ChatBot = () => {
  const location = useLocation();
  const isGameRoute = /^\/(chess|tictactoe|play|games\/(chess|tic-tac-toe))/.test(location.pathname);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: "Hey gamer! 🎮 I'm ENDGAME Bot. Tell me how you're feeling right now — or pick a mood below — and I'll suggest the perfect games for you!",
      games: [],
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showQuickMoods, setShowQuickMoods] = useState(true);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      inputRef.current?.focus();
    }
  }, [open, messages]);

  const sendMessage = async (text) => {
    const trimmed = (text || input).trim();
    if (!trimmed || loading) return;

    setInput('');
    setShowQuickMoods(false);
    setMessages(prev => [...prev, { role: 'user', text: trimmed }]);
    setLoading(true);

    try {
      const { data } = await axios.post(`${API_BASE}/api/chat`, { message: trimmed });
      setMessages(prev => [...prev, {
        role: 'bot',
        text: data.reply,
        games: data.games || [],
        mood: data.mood,
      }]);
    } catch {
      setMessages(prev => [...prev, {
        role: 'bot',
        text: "Oops! I had trouble connecting. Please try again in a moment 🕹️",
        games: [],
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* ── Keyframe style ── */}
      <style>{`
        @keyframes chatBotBounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
        @keyframes chatBotSlideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes chatBotPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(176,27,165,0.5); }
          50% { box-shadow: 0 0 0 12px rgba(176,27,165,0); }
        }
        .chatbot-quick-mood:hover {
          background: rgba(176,27,165,0.4) !important;
          border-color: #b01ba5 !important;
        }
        .chatbot-send-btn:hover {
          background: #771680 !important;
        }
      `}</style>

      {/* ── Floating toggle button ── */}
      <button
        onClick={() => setOpen(o => !o)}
        title={open ? 'Close ENDGAME Bot' : 'Chat with ENDGAME Bot'}
        style={{
          position: 'fixed',
          bottom: isGameRoute ? 12 : 16,
          right: isGameRoute ? 12 : 16,
          zIndex: 9999,
          width: isGameRoute ? 44 : 50,
          height: isGameRoute ? 44 : 50,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #b01ba5, #771680)',
          border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: isGameRoute ? '20px' : '24px',
          boxShadow: '0 4px 20px rgba(176,27,165,0.5)',
          animation: !open ? 'chatBotPulse 2.5s infinite' : 'none',
          transition: 'transform 0.2s',
        }}
        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
      >
        {open ? '✕' : '🕹️'}
      </button>

      {/* ── Chat window ── */}
      {open && (
        <div style={{
          position: 'fixed', bottom: 82, right: 12, zIndex: 9998,
          width: 'min(360px, calc(100vw - 24px))', maxHeight: '72vh',
          display: 'flex', flexDirection: 'column',
          borderRadius: '16px', overflow: 'hidden',
          background: '#0f0f1a',
          border: '1px solid rgba(176,27,165,0.4)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          animation: 'chatBotSlideUp 0.25s ease',
        }}>

          {/* Header */}
          <div style={{
            background: 'linear-gradient(135deg, #b01ba5, #771680)',
            padding: '14px 16px',
            display: 'flex', alignItems: 'center', gap: '10px',
          }}>
            <div style={{ fontSize: '24px' }}>🕹️</div>
            <div>
              <div style={{ color: '#fff', fontWeight: 700, fontSize: '0.95rem' }}>ENDGAME Bot</div>
              <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.75rem' }}>AI Game Recommender • Mood-Powered</div>
            </div>
            <div style={{ marginLeft: 'auto', width: 8, height: 8, borderRadius: '50%', background: '#00ff88' }} title="Online" />
          </div>

          {/* Messages */}
          <div style={{
            flex: 1, overflowY: 'auto', padding: '14px',
            display: 'flex', flexDirection: 'column',
            scrollbarWidth: 'thin',
            scrollbarColor: 'rgba(176,27,165,0.4) transparent',
          }}>
            {messages.map((msg, i) => <MessageBubble key={i} msg={msg} />)}
            {loading && <TypingIndicator />}

            {/* Quick mood chips */}
            {showQuickMoods && !loading && (
              <div style={{ marginTop: '8px' }}>
                <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', marginBottom: '8px', textAlign: 'center' }}>
                  — or pick a mood —
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center' }}>
                  {QUICK_MOODS.map((m) => (
                    <button
                      key={m.label}
                      className="chatbot-quick-mood"
                      onClick={() => sendMessage(m.text)}
                      style={{
                        background: 'rgba(176,27,165,0.15)',
                        border: '1px solid rgba(176,27,165,0.35)',
                        borderRadius: '20px', color: '#fff',
                        padding: '5px 11px', fontSize: '0.78rem',
                        cursor: 'pointer', transition: 'all 0.2s',
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div style={{
            padding: '10px 12px',
            borderTop: '1px solid rgba(176,27,165,0.25)',
            background: '#0f0f1a',
            display: 'flex', gap: '8px', alignItems: 'flex-end',
          }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Tell me your mood… (Enter to send)"
              rows={1}
              disabled={loading}
              style={{
                flex: 1, background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(176,27,165,0.35)',
                borderRadius: '10px', color: '#fff',
                padding: '9px 12px', fontSize: '0.85rem',
                resize: 'none', outline: 'none',
                fontFamily: 'inherit', lineHeight: '1.4',
                maxHeight: '90px', overflowY: 'auto',
              }}
            />
            <button
              className="chatbot-send-btn"
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              title="Send"
              style={{
                width: 38, height: 38, borderRadius: '10px', flexShrink: 0,
                background: input.trim() && !loading ? '#b01ba5' : 'rgba(176,27,165,0.3)',
                border: 'none', cursor: input.trim() && !loading ? 'pointer' : 'default',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '18px', transition: 'background 0.2s',
              }}
            >
              {loading ? '⏳' : '🚀'}
            </button>
          </div>

          {/* Footer note */}
          <div style={{ padding: '6px 14px 10px', textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: '0.68rem' }}>
            Powered by Gemini AI · Smart fallback always active
          </div>
        </div>
      )}
    </>
  );
};

export default ChatBot;
