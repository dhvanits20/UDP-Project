const fs = require('fs');
const mongoose = require('mongoose');
const GameSubmission = require('../models/GameSubmission');
const Game = require('../models/Game');
const User = require('../models/User');
const Score = require('../models/Score');
const Review = require('../models/Review');
const Category = require('../models/Category');
const Notification = require('../models/Notification');
const { isValidEmail, isSafeAssetOrWebUrl } = require('../utils/validators');
const { preparePlayableGame } = require('../utils/gameExtractor');

const cleanupUploadedFiles = (files) => {
  if (!files) return;
  Object.values(files).flat().forEach((f) => {
    if (f?.path && fs.existsSync(f.path)) {
      fs.unlink(f.path, () => { });
    }
  });
};

// Get Developer Dashboard
const getDeveloperDashboard = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'Developer not found' });
    }

    const myGamesDocs = await Game.find({
      $or: [
        { developer_id: req.user._id },
        { developer_email: user.email }
      ]
    }).populate('category_id', 'name').sort({ createdAt: -1 });

    const gameIds = myGamesDocs.map((g) => g._id);
    const [scoreCounts, reviewCounts] = await Promise.all([
      gameIds.length
        ? Score.aggregate([{ $match: { game_id: { $in: gameIds } } }, { $group: { _id: '$game_id', count: { $sum: 1 } } }])
        : [],
      gameIds.length
        ? Review.aggregate([{ $match: { game_id: { $in: gameIds } } }, { $group: { _id: '$game_id', count: { $sum: 1 } } }])
        : []
    ]);

    const playsByGame = new Map(scoreCounts.map((s) => [String(s._id), s.count]));
    const reviewsByGame = new Map(reviewCounts.map((r) => [String(r._id), r.count]));

    let totalPlays = 0;
    let totalReviews = 0;
    const myGames = myGamesDocs.map((doc) => {
      const obj = doc.toObject();
      const playsCount = playsByGame.get(String(doc._id)) || 0;
      const reviewsCount = reviewsByGame.get(String(doc._id)) || 0;
      totalPlays += playsCount;
      totalReviews += reviewsCount;
      return { ...obj, plays_count: playsCount, reviews_count: reviewsCount };
    });

    const mySubmissions = await GameSubmission.find({
      $or: [
        { developer_id: req.user._id },
        { developer_email: user.email }
      ]
    }).populate('category_id', 'name').sort({ createdAt: -1 });

    const notifications = await Notification.find({
      $or: [
        { recipient_id: req.user._id },
        { recipient_email: (user.email || '').trim().toLowerCase() }
      ]
    }).sort({ createdAt: -1 }).limit(30);

    const unreadNotificationsCount = notifications.filter((n) => !n.read).length;
    const totalGames = myGames.length;
    const pendingSubmissions = mySubmissions.filter((s) => s.status === 'pending').length;

    res.json({
      user,
      totalGames,
      totalPlays,
      totalReviews,
      pendingSubmissions,
      myGames,
      mySubmissions,
      notifications,
      unreadNotificationsCount
    });
  } catch (error) {
    console.error('Developer dashboard error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Mark a single notification or all developer notifications as read
const markNotificationsRead = async (req, res) => {
  try {
    const userEmail = (req.user?.email || '').trim().toLowerCase();
    const ownershipFilter = {
      $or: [
        { recipient_id: req.user._id },
        ...(userEmail ? [{ recipient_email: userEmail }] : [])
      ]
    };

    if (req.params.id && req.params.id !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(404).json({ message: 'Notification not found' });
      }
      await Notification.updateOne({ _id: req.params.id, ...ownershipFilter }, { $set: { read: true } });
    } else {
      await Notification.updateMany(ownershipFilter, { $set: { read: true } });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('markNotificationsRead error:', error);
    res.status(500).json({ message: 'Failed to update notifications' });
  }
};

// Submit a game
const submitGame = async (req, res) => {
  try {
    let { title, category_id, description, image_url, video_url, game_file, developer_name, developer_email } = req.body || {};

    if (!title || !String(title).trim()) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ message: 'Game title is required' });
    }
    if (!category_id || !mongoose.Types.ObjectId.isValid(category_id)) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ message: 'Valid category is required' });
    }
    const categoryExists = await Category.exists({ _id: category_id });
    if (!categoryExists) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ message: 'Selected category does not exist' });
    }
    if (!description || !String(description).trim()) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ message: 'Game description is required' });
    }

    let uploadedGameFilePath = null;
    if (req.files) {
      if (req.files.game_file && req.files.game_file[0]) {
        game_file = `/uploads/${req.files.game_file[0].filename}`;
        uploadedGameFilePath = req.files.game_file[0].path;
      }
      if (req.files.image_file && req.files.image_file[0]) {
        image_url = `/uploads/${req.files.image_file[0].filename}`;
      }
    }

    if (!game_file || !String(game_file).trim()) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ message: 'A game package (.zip, .html, .jar, .py, .obj) or valid game URL is required' });
    }
    if (!isSafeAssetOrWebUrl(game_file) || !isSafeAssetOrWebUrl(image_url) || !isSafeAssetOrWebUrl(video_url)) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ message: 'URLs must use http://, https://, or a valid local path' });
    }

    const finalDevName = (developer_name && String(developer_name).trim()) || req.user.name;
    const finalDevEmail = (developer_email && String(developer_email).trim().toLowerCase()) || req.user.email;
    if (!isValidEmail(finalDevEmail)) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ message: 'Valid contact email is required' });
    }

    if (!image_url || !String(image_url).trim()) {
      image_url = '/assets/img/games/1.jpg';
    }

    // Automatically unpack uploaded package & generate browser runner if needed
    const cleanTitle = String(title).trim();
    const { game_type, game_entry_point } = await preparePlayableGame({
      uploadedPath: uploadedGameFilePath,
      gameWebUrl: String(game_file).trim(),
      title: cleanTitle
    });

    const submission = await GameSubmission.create({
      title: cleanTitle,
      category_id,
      description: String(description).trim(),
      image_url: String(image_url).trim(),
      video_url: video_url ? String(video_url).trim() : undefined,
      game_file: String(game_file).trim(),
      game_type,
      game_entry_point,
      developer_id: req.user._id,
      developer_name: finalDevName,
      developer_email: finalDevEmail
    });

    res.status(201).json(submission);
  } catch (error) {
    cleanupUploadedFiles(req.files);
    console.error('Error submitting game:', error);
    res.status(500).json({ message: error.message || 'Server Error' });
  }
};

module.exports = { submitGame, getDeveloperDashboard, markNotificationsRead };
