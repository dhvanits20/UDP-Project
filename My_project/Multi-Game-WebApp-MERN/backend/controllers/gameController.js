const mongoose = require('mongoose');
const Game = require('../models/Game');
const Category = require('../models/Category');
const Review = require('../models/Review');
const User = require('../models/User');
const NewsPost = require('../models/NewsPost');
const { escapeRegex } = require('../utils/validators');
const { syncUserAchievements } = require('../utils/checkAchievements');

const ARCHIVE_OR_BINARY_RE = /\.(zip|rar|7z|tar|gz|exe|bat|cmd|msi|sh|dmg)(\?.*)?$/i;

// Strip raw archive/binary file paths so public clients never get downloadable ZIP links
const sanitizePublicGame = (gameDoc) => {
  const obj = typeof gameDoc.toObject === 'function' ? gameDoc.toObject() : { ...gameDoc };
  if (obj.game_file && ARCHIVE_OR_BINARY_RE.test(obj.game_file.trim())) {
    delete obj.game_file;
  }
  return obj;
};

// Get all public games (supports optional ?search= and ?category= filters)
const getGames = async (req, res) => {
  try {
    const filter = { status: 'public' };
    if (req.query.search && String(req.query.search).trim()) {
      const term = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      filter.$or = [{ title: term }, { description: term }];
    }
    if (req.query.category && mongoose.Types.ObjectId.isValid(req.query.category)) {
      filter.category_id = req.query.category;
    }

    const games = await Game.find(filter)
      .populate('category_id', 'name slug')
      .populate('developer_id', 'name studio_name')
      .sort({ createdAt: -1 });
    res.json(games.map(sanitizePublicGame));
  } catch (error) {
    console.error('getGames error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get single public game by ID
const getGameById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Game not found' });
    }
    const game = await Game.findOne({ _id: req.params.id, status: 'public' })
      .populate('category_id', 'name slug')
      .populate('developer_id', 'name studio_name');
    if (game) {
      res.json(sanitizePublicGame(game));
    } else {
      res.status(404).json({ message: 'Game not found' });
    }
  } catch (error) {
    console.error('getGameById error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get categories
const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({});
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get public reviews across all public games (strips private emails)
const getPublicReviews = async (req, res) => {
  try {
    const reviews = await Review.find({})
      .populate('user_id', 'name avatar vip_badge active_avatar_border')
      .populate({
        path: 'game_id',
        select: 'title image_url category_id status',
        populate: { path: 'category_id', select: 'name slug' }
      })
      .sort({ createdAt: -1 });
    const visibleReviews = reviews.filter((r) => r.game_id && r.game_id.status === 'public');
    res.json(visibleReviews);
  } catch (error) {
    console.error('Error fetching public reviews:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get reviews for a specific game
const getGameReviews = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Game not found' });
    }
    const reviews = await Review.find({ game_id: req.params.id })
      .populate('user_id', 'name avatar vip_badge active_avatar_border')
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    console.error('Error fetching game reviews:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Create or update a review for a game (with 15 coin reward)
const createReview = async (req, res) => {
  try {
    const { rating, comment } = req.body || {};
    const gameId = req.params.id;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(gameId)) {
      return res.status(404).json({ message: 'Game not found' });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be an integer between 1 and 5' });
    }

    const game = await Game.findById(gameId);
    if (!game || game.status !== 'public') {
      return res.status(404).json({ message: 'Game not found' });
    }

    let review = await Review.findOne({ game_id: gameId, user_id: userId });
    let isNewReview = false;

    if (review) {
      // Update existing review
      review.rating = numericRating;
      review.comment = comment ? String(comment).trim() : '';
      await review.save();
    } else {
      // Create new review
      review = await Review.create({
        game_id: gameId,
        user_id: userId,
        rating: numericRating,
        comment: comment ? String(comment).trim() : ''
      });
      isNewReview = true;

      // Award 15 coins for sharing their first review for this game
      await User.findByIdAndUpdate(userId, { $inc: { coins: 15 } });
    }

    await review.populate('user_id', 'name avatar vip_badge active_avatar_border');

    const [updatedUser, newlyUnlocked] = await Promise.all([
      User.findById(userId).select('coins'),
      syncUserAchievements(userId)
    ]);

    res.status(201).json({
      message: isNewReview ? 'Review submitted! +15 Coins awarded 🪙' : 'Review updated successfully',
      review,
      coinsAwarded: isNewReview ? 15 : 0,
      totalCoins: updatedUser ? updatedUser.coins : 0,
      newlyUnlocked: newlyUnlocked.map((a) => ({ _id: a._id, title: a.title, icon: a.icon }))
    });
  } catch (error) {
    console.error('Error submitting review:', error);
    res.status(500).json({ message: 'Failed to submit review' });
  }
};

// Toggle public/private status for a developer's own game (or any game as admin)
const toggleGameStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Game not found' });
    }
    const game = await Game.findById(req.params.id);
    if (!game) {
      return res.status(404).json({ message: 'Game not found' });
    }

    const isOwner =
      (game.developer_id && game.developer_id.toString() === req.user._id.toString()) ||
      (game.developer_email && game.developer_email.toLowerCase() === req.user.email.toLowerCase());
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ message: 'You can only update your own games' });
    }

    if (game.status !== 'public' && game.status !== 'private') {
      return res.status(400).json({ message: `Cannot toggle a game with status "${game.status}"` });
    }

    game.status = game.status === 'public' ? 'private' : 'public';
    await game.save();
    res.json({ _id: game._id, status: game.status, message: `Game visibility set to ${game.status}` });
  } catch (error) {
    console.error('Error toggling game status:', error);
    res.status(500).json({ message: 'Failed to update game status' });
  }
};

// Get published news posts (optionally filtered by ?category=)
const getNewsPosts = async (req, res) => {
  try {
    const filter = { is_published: true };
    if (req.query.category && String(req.query.category).trim()) {
      filter.category = new RegExp(`^${escapeRegex(String(req.query.category).trim())}$`, 'i');
    }
    const posts = await NewsPost.find(filter).sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    console.error('Error fetching news posts:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get public platform highlights (latest news + real developer counts) for Home page
const getPlatformHighlights = async (req, res) => {
  try {
    const [news, devs] = await Promise.all([
      NewsPost.find({ is_published: true }).sort({ createdAt: -1 }).limit(3),
      User.find({ role: 'developer' }).select('name studio_name specialization createdAt').limit(6)
    ]);

    const gameCounts = await Game.aggregate([
      { $match: { status: 'public', developer_id: { $ne: null } } },
      { $group: { _id: '$developer_id', count: { $sum: 1 } } }
    ]);
    const countMap = new Map(gameCounts.map((c) => [String(c._id), c.count]));

    const topDevelopers = devs
      .map((d) => ({
        _id: d._id,
        name: d.studio_name || d.name,
        specialization: d.specialization || 'HTML5 & Browser Games',
        gamesCount: countMap.get(String(d._id)) || 0
      }))
      .sort((a, b) => b.gamesCount - a.gamesCount)
      .slice(0, 3);

    res.json({ news, topDevelopers });
  } catch (error) {
    console.error('Error fetching highlights:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  getGames,
  getGameById,
  getCategories,
  getPublicReviews,
  getGameReviews,
  createReview,
  toggleGameStatus,
  getNewsPosts,
  getPlatformHighlights
};

