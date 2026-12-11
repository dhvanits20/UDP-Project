const Game = require('../models/Game');

// ─── Mood → Genre/Category keyword map ──────────────────────────────────────
const MOOD_MAP = {
  happy:      ['casual', 'party', 'arcade', 'puzzle', 'adventure'],
  excited:    ['action', 'racing', 'fighting', 'shooter', 'sports'],
  bored:      ['puzzle', 'strategy', 'simulation', 'rpg', 'adventure'],
  stressed:   ['casual', 'puzzle', 'relaxing', 'simulation', 'arcade'],
  sad:        ['adventure', 'story', 'rpg', 'casual', 'puzzle'],
  competitive:['multiplayer', 'sports', 'fighting', 'racing', 'strategy'],
  curious:    ['strategy', 'rpg', 'simulation', 'puzzle', 'adventure'],
  tired:      ['casual', 'puzzle', 'relaxing', 'arcade'],
  angry:      ['action', 'fighting', 'shooter', 'racing', 'sports'],
  lonely:     ['rpg', 'adventure', 'story', 'simulation', 'casual'],
  chill:      ['casual', 'puzzle', 'simulation', 'arcade', 'relaxing'],
};

// ─── Simple keyword → mood detector (fallback) ──────────────────────────────
function detectMoodFromText(text) {
  const t = text.toLowerCase();
  if (/happy|joy|great|good|cheerful|fun/.test(t))             return 'happy';
  if (/excit|hyper|energy|thrilled|pumped/.test(t))            return 'excited';
  if (/bored|nothing|dull|slow|meh/.test(t))                   return 'bored';
  if (/stress|anxious|worried|overwhelm|pressure/.test(t))     return 'stressed';
  if (/sad|depress|unhappy|down|lonely|miss/.test(t))          return 'sad';
  if (/competi|win|beat|challenge|versus/.test(t))             return 'competitive';
  if (/curious|learn|explore|discover|think/.test(t))          return 'curious';
  if (/tired|exhaust|sleepy|lazy|rest/.test(t))                return 'tired';
  if (/angry|frustrat|mad|annoyed|rage/.test(t))               return 'angry';
  if (/chill|relax|calm|peace|quiet/.test(t))                  return 'chill';
  return 'bored'; // default fallback
}

// ─── Recommend games from DB based on mood ──────────────────────────────────
async function recommendGames(mood) {
  const keywords = MOOD_MAP[mood] || MOOD_MAP['bored'];
  try {
    // Try to find games whose category name or game title matches mood keywords
    const games = await Game.find({ status: 'public' })
      .populate('category_id', 'name slug')
      .lean();

    // Score each game by how many mood keywords match its category/title
    const scored = games.map((g) => {
      const catName = (g.category_id?.name || '').toLowerCase();
      const catSlug = (g.category_id?.slug || '').toLowerCase();
      const title   = (g.title || '').toLowerCase();
      const desc    = (g.description || '').toLowerCase();
      let score = 0;
      keywords.forEach((kw) => {
        if (catName.includes(kw) || catSlug.includes(kw)) score += 2;
        if (title.includes(kw) || desc.includes(kw))      score += 1;
      });
      return { ...g, _score: score };
    });

    // Sort by score desc, return top 3-5 (at least 3 even if score=0)
    const sorted = scored.sort((a, b) => b._score - a._score);
    return sorted.slice(0, 5);
  } catch (err) {
    console.error('Game fetch error:', err.message);
    return [];
  }
}

// ─── Build a friendly text summary of recommended games ─────────────────────
function buildRecommendationText(games, mood) {
  if (!games.length) {
    return "I couldn't find any games right now. Check back soon — the library is growing! 🎮";
  }
  const list = games
    .map((g, i) => `${i + 1}. **${g.title}** — ${g.description ? g.description.slice(0, 80) + '…' : 'A great game to try!'}`)
    .join('\n');
  return `Based on your **${mood}** mood, here are some games I'd recommend:\n\n${list}\n\nHappy gaming! 🎮`;
}

// ─── Gemini-powered chat ─────────────────────────────────────────────────────
let genAI = null;
function getGeminiClient() {
  if (genAI) return genAI;
  if (!process.env.GEMINI_API_KEY) return null;
  try {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    return genAI;
  } catch {
    return null;
  }
}

async function askGemini(userMessage, games) {
  const client = getGeminiClient();
  if (!client) return null;

  const catalogText = games.length
    ? games.map((g) => `- ${g.title}: ${g.description || 'A fun game'} (category: ${g.category_id?.name || 'General'})`).join('\n')
    : 'No games currently available.';

  const systemPrompt = `You are ENDGAME Bot, a friendly AI game recommender on the ENDGAME Gaming Platform.
Your job is to understand the user's mood from their message and recommend games from the catalog below.
Keep your response short (3-5 sentences), warm, and encouraging.
Always end with a fun gaming emoji like 🎮, 🕹️, or 🏆.

Available games:
${catalogText}

User message: "${userMessage}"

Respond with a personalized game recommendation based on their mood.`;

  for (const modelName of ['gemini-3.5-flash-lite', 'gemini-3.8-flash']) {
    try {
      const model = client.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(systemPrompt);
      const text = result?.response?.text?.();
      if (text && text.trim()) return text;
    } catch (err) {
      console.warn(`Gemini (${modelName}) error:`, err.message);
    }
  }
  return null;
}

// ─── Main controller ─────────────────────────────────────────────────────────
/**
 * POST /api/chat
 * Body: { message: string, history?: Array<{role, text}> }
 */
const chatWithBot = async (req, res) => {
  try {
    const { message } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ reply: 'Please send a message so I can help you! 😊' });
    }

    const userText = String(message).trim().slice(0, 500); // cap input length

    // 1. Detect mood
    const mood = detectMoodFromText(userText);

    // 2. Fetch relevant games from catalog
    const games = await recommendGames(mood);

    // 3. Try Gemini first, fall back to local
    let reply = await askGemini(userText, games);
    if (!reply) {
      reply = buildRecommendationText(games, mood);
    }

    return res.json({
      reply,
      mood,
      games: games.map((g) => ({
        _id: g._id,
        title: g.title,
        description: g.description,
        image_url: g.image_url,
        category: g.category_id?.name || 'General',
      })),
    });
  } catch (err) {
    console.error('Chat error:', err);
    return res.status(500).json({ reply: 'Oops, something went wrong. Try again in a moment! 🕹️' });
  }
};

module.exports = { chatWithBot };
