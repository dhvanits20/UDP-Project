const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');
const GameSubmission = require('../models/GameSubmission');
const Game = require('../models/Game');
const Score = require('../models/Score');
const Review = require('../models/Review');
const Category = require('../models/Category');
const UserAchievement = require('../models/UserAchievement');
const NewsPost = require('../models/NewsPost');
const Notification = require('../models/Notification');
const { preparePlayableGame, UPLOADS_DIR } = require('../utils/gameExtractor');
const { sendDeveloperStatusEmail } = require('../utils/sendEmail');
const { isSafeAssetOrWebUrl } = require('../utils/validators');

const VALID_GAME_STATUSES = ['public', 'private', 'pending', 'rejected'];

/** Ensures a submission has an unpacked browser entry point so Admin can play/test before approving. */
const ensureSubmissionPrepared = async (submission) => {
  if (!submission) return submission;

  let hasValidLocalEntry = false;
  if (submission.game_entry_point && submission.game_entry_point.startsWith('/uploads/games/')) {
    const entryDiskPath = path.resolve(UPLOADS_DIR, submission.game_entry_point.replace(/^\/uploads\//, ''));
    if (entryDiskPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(entryDiskPath)) {
      hasValidLocalEntry = true;
    }
  } else if (submission.game_entry_point && /^https?:\/\//i.test(submission.game_entry_point)) {
    hasValidLocalEntry = true;
  }

  if (!hasValidLocalEntry && submission.game_file) {
    try {
      const prepared = await preparePlayableGame({
        gameWebUrl: submission.game_file,
        title: submission.title
      });
      submission.game_type = prepared.game_type;
      submission.game_entry_point = prepared.game_entry_point;
      await submission.save();
    } catch (err) {
      console.warn('Could not prepare submission preview:', err.message);
    }
  }
  return submission;
};

/** Stores an in-app developer notification and dispatches an email alert. */
const notifyDeveloper = async ({ devUserId, devEmail, devName, gameTitle, type, title, message, reason }) => {
  let resolvedUser = null;
  if (devUserId && mongoose.Types.ObjectId.isValid(devUserId)) {
    resolvedUser = await User.findById(devUserId).select('_id name email').catch(() => null);
  }
  const normalizedEmail = (devEmail || resolvedUser?.email || '').trim().toLowerCase();
  if (!resolvedUser && normalizedEmail) {
    resolvedUser = await User.findOne({ email: normalizedEmail }).select('_id name email').catch(() => null);
  }

  if (!resolvedUser && !normalizedEmail) return null;

  const notification = await Notification.create({
    recipient_id: resolvedUser?._id || devUserId || undefined,
    recipient_email: normalizedEmail || resolvedUser?.email,
    type,
    title,
    message,
    game_title: gameTitle
  });

  const targetEmail = normalizedEmail || resolvedUser?.email;
  if (targetEmail) {
    sendDeveloperStatusEmail({
      to: targetEmail,
      developerName: devName || resolvedUser?.name,
      gameTitle,
      type,
      reason
    }).catch((err) => console.warn('Developer status email skipped/failed:', err.message));
  }

  return notification;
};

// Get Admin Dashboard Stats
const getAdminDashboard = async (req, res) => {
  try {
    const totalGames = await Game.countDocuments();
    const totalPlayers = await User.countDocuments({ role: { $in: ['player', 'user'] } });
    const totalDevelopers = await User.countDocuments({ role: 'developer' });
    const pendingSubmissions = await GameSubmission.countDocuments({ status: 'pending' });

    const totalRevenue = (totalPlayers * 50) + (totalGames * 100);
    const grossRevenue = Math.round(totalRevenue * 1.3);
    const totalLoss = grossRevenue - totalRevenue;

    const recentGames = await Game.find().populate('category_id', 'name').sort({ createdAt: -1 }).limit(5);
    const topScores = await Score.find().populate('user_id', 'name').populate('game_id', 'title').sort({ score: -1 }).limit(10);

    res.json({
      user: req.user,
      totalGames,
      totalPlayers,
      totalDevelopers,
      pendingSubmissions,
      totalRevenue,
      grossRevenue,
      totalLoss,
      recentGames,
      topScores
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get all users
const getUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get all submissions
const getSubmissions = async (req, res) => {
  try {
    const submissions = await GameSubmission.find({}).populate('category_id', 'name').sort({ createdAt: -1 });
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// Prepare a submission's playable build so Admin can test-play it inside Review modal
const prepareSubmissionPreview = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Submission not found' });
    }
    const submission = await GameSubmission.findById(req.params.id).populate('category_id', 'name');
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }
    await ensureSubmissionPrepared(submission);
    res.json(submission);
  } catch (error) {
    console.error('Error preparing submission preview:', error);
    res.status(500).json({ message: 'Failed to prepare submission preview' });
  }
};

// Approve submission
const approveSubmission = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Submission not found' });
    }
    const submission = await GameSubmission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }
    if (submission.status === 'approved') {
      return res.status(400).json({ message: 'Submission is already approved' });
    }

    await ensureSubmissionPrepared(submission);

    const feedback = String(req.body?.feedback || req.body?.admin_feedback || '').trim();
    const playableGameFile = submission.game_entry_point || submission.game_file;

    const devUser = submission.developer_id
      ? await User.findById(submission.developer_id).select('_id')
      : await User.findOne({ email: submission.developer_email?.trim().toLowerCase() }).select('_id');

    const createdGame = await Game.create({
      title: submission.title,
      category_id: submission.category_id,
      description: submission.description,
      image_url: submission.image_url,
      video_url: submission.video_url,
      game_file: playableGameFile,
      game_type: submission.game_type || 'unknown',
      game_entry_point: submission.game_entry_point || null,
      developer_id: devUser ? devUser._id : undefined,
      developer_email: submission.developer_email,
      status: 'public'
    });

    submission.status = 'approved';
    if (feedback) submission.admin_feedback = feedback;
    await submission.save();

    await notifyDeveloper({
      devUserId: devUser?._id || submission.developer_id,
      devEmail: submission.developer_email,
      devName: submission.developer_name,
      gameTitle: submission.title,
      type: 'approved',
      title: `Game Approved: "${submission.title}"`,
      message: feedback
        ? `Your game "${submission.title}" has been approved and is now live! Admin review: ${feedback}`
        : `Great news! Your game "${submission.title}" has been approved by an administrator and is now live on ENDGAME.`,
      reason: feedback
    });

    res.json({ message: 'Submission approved and developer notified', game: createdGame, submission });
  } catch (error) {
    console.error('Error approving submission:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Reject submission
const rejectSubmission = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Submission not found' });
    }
    const submission = await GameSubmission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }
    if (submission.status === 'approved') {
      return res.status(400).json({ message: 'Cannot reject an already approved submission' });
    }

    const reason = String(req.body?.feedback || req.body?.reason || req.body?.admin_feedback || '').trim();
    submission.status = 'rejected';
    if (reason) submission.admin_feedback = reason;
    await submission.save();

    await notifyDeveloper({
      devUserId: submission.developer_id,
      devEmail: submission.developer_email,
      devName: submission.developer_name,
      gameTitle: submission.title,
      type: 'rejected',
      title: `Submission Rejected: "${submission.title}"`,
      message: reason
        ? `Your game submission "${submission.title}" was rejected. Admin feedback: ${reason}`
        : `Your game submission "${submission.title}" was rejected by an administrator.`,
      reason
    });

    res.json({ message: 'Submission rejected and developer notified', submission });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get all reviews with deep population for title, image, category (Admin view)
const getAllReviews = async (req, res) => {
  try {
    const reviews = await Review.find({})
      .populate('user_id', 'name email')
      .populate({
        path: 'game_id',
        select: 'title image_url category_id status',
        populate: { path: 'category_id', select: 'name slug' }
      })
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    console.error('Error in getAllReviews:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Delete a review
const deleteReview = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Review not found' });
    }
    const review = await Review.findById(req.params.id);
    if (review) {
      await review.deleteOne();
      res.json({ message: 'Review removed' });
    } else {
      res.status(404).json({ message: 'Review not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get all games for Admin
const getAllGamesAdmin = async (req, res) => {
  try {
    const games = await Game.find({}).populate('category_id', 'name slug').sort({ createdAt: -1 });
    res.json(games);
  } catch (error) {
    console.error('Error fetching all games for admin:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Delete a Game (and instantly notify the developer)
const deleteGame = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Game not found' });
    }
    const game = await Game.findById(req.params.id);
    if (!game) {
      return res.status(404).json({ message: 'Game not found' });
    }

    const reason = String(req.body?.reason || '').trim();
    const { developer_id: devUserId, developer_email: devEmail, title: gameTitle } = game;

    await Review.deleteMany({ game_id: game._id });
    await Score.deleteMany({ game_id: game._id });
    await game.deleteOne();

    if (devUserId || devEmail) {
      await notifyDeveloper({
        devUserId,
        devEmail,
        gameTitle,
        type: 'removed',
        title: `Game Removed: "${gameTitle}"`,
        message: reason
          ? `Your game "${gameTitle}" has been removed from ENDGAME by an administrator. Reason: ${reason}`
          : `Your game "${gameTitle}" has been removed from ENDGAME by an administrator.`,
        reason
      });
    }

    res.json({ message: 'Game removed and developer notified' });
  } catch (error) {
    console.error('Error deleting game:', error);
    res.status(500).json({ message: 'Failed to delete game' });
  }
};

// Delete a User (with protection against self-deletion)
const deleteUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({ message: 'Cannot delete your own admin account' });
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await Review.deleteMany({ user_id: user._id });
    await Score.deleteMany({ user_id: user._id });
    await UserAchievement.deleteMany({ user_id: user._id });
    await user.deleteOne();

    res.json({ message: 'User account removed successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Failed to delete user' });
  }
};

// Update Game (Admin)
const updateGame = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Game not found' });
    }
    const { title, status, description, category_id, video_url } = req.body || {};
    const game = await Game.findById(req.params.id);

    if (!game) {
      return res.status(404).json({ message: 'Game not found' });
    }

    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ message: 'Game title cannot be empty' });
      }
      game.title = String(title).trim();
    }
    if (description !== undefined) {
      game.description = String(description).trim();
    }
    if (category_id !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(category_id) || !(await Category.exists({ _id: category_id }))) {
        return res.status(400).json({ message: 'Invalid category selected' });
      }
      game.category_id = category_id;
    }
    if (video_url !== undefined) {
      if (!isSafeAssetOrWebUrl(video_url)) {
        return res.status(400).json({ message: 'Video URL must use http:// or https://' });
      }
      game.video_url = String(video_url).trim();
    }
    if (status !== undefined) {
      if (!VALID_GAME_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Invalid game status value' });
      }
      game.status = status;
    }

    const updatedGame = await game.save();
    await updatedGame.populate('category_id', 'name');
    res.json(updatedGame);
  } catch (error) {
    console.error('Error updating game:', error);
    res.status(500).json({ message: error.message || 'Failed to update game' });
  }
};

// Create a game category (Admin)
const createCategory = async (req, res) => {
  try {
    const rawName = String(req.body?.name || '').trim();
    if (!rawName) {
      return res.status(400).json({ message: 'Category name is required' });
    }
    const slug = rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!slug) {
      return res.status(400).json({ message: 'Category name must contain alphanumeric characters' });
    }
    const existing = await Category.findOne({
      $or: [{ slug }, { name: new RegExp(`^${rawName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }]
    });
    if (existing) {
      return res.status(400).json({ message: 'Category already exists' });
    }
    const category = await Category.create({ name: rawName, slug });
    res.status(201).json(category);
  } catch (error) {
    console.error('createCategory error:', error);
    res.status(500).json({ message: 'Failed to create category' });
  }
};

// Delete a game category if unused (Admin)
const deleteCategory = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Category not found' });
    }
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    const [usedInGames, usedInSubs] = await Promise.all([
      Game.countDocuments({ category_id: category._id }),
      GameSubmission.countDocuments({ category_id: category._id })
    ]);
    if (usedInGames > 0 || usedInSubs > 0) {
      return res.status(400).json({ message: 'Cannot delete a category that is assigned to existing games or submissions' });
    }
    await category.deleteOne();
    res.json({ message: 'Category removed successfully' });
  } catch (error) {
    console.error('deleteCategory error:', error);
    res.status(500).json({ message: 'Failed to delete category' });
  }
};

// Admin News Management
const getAllNewsAdmin = async (req, res) => {
  try {
    const posts = await NewsPost.find({}).sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch news posts' });
  }
};

const createNewsPost = async (req, res) => {
  try {
    const { title, category, summary, content, image_url } = req.body || {};
    if (!title || !String(title).trim() || !content || !String(content).trim()) {
      return res.status(400).json({ message: 'Title and content are required' });
    }
    if (image_url && !isSafeAssetOrWebUrl(image_url)) {
      return res.status(400).json({ message: 'Image URL must use http://, https://, or a valid local path' });
    }
    const cleanContent = String(content).trim();
    const post = await NewsPost.create({
      title: String(title).trim(),
      category: String(category || 'Platform Updates').trim(),
      summary: String(summary || cleanContent.slice(0, 140)).trim(),
      content: cleanContent,
      image_url: image_url ? String(image_url).trim() : '/assets/img/blog/1.jpg',
      author_name: req.user?.name || 'ENDGAME Admin'
    });
    res.status(201).json(post);
  } catch (error) {
    console.error('createNewsPost error:', error);
    res.status(500).json({ message: 'Failed to create news post' });
  }
};

const deleteNewsPost = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'News post not found' });
    }
    const post = await NewsPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'News post not found' });
    }
    await post.deleteOne();
    res.json({ message: 'News post deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete news post' });
  }
};

module.exports = {
  getUsers,
  getSubmissions,
  prepareSubmissionPreview,
  approveSubmission,
  rejectSubmission,
  getAdminDashboard,
  getAllReviews,
  deleteReview,
  getAllGamesAdmin,
  deleteGame,
  deleteUser,
  updateGame,
  createCategory,
  deleteCategory,
  getAllNewsAdmin,
  createNewsPost,
  deleteNewsPost
};
