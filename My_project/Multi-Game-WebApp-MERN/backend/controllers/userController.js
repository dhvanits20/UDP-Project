const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');
const Review = require('../models/Review');
const Score = require('../models/Score');
const Reward = require('../models/Reward');
const Achievement = require('../models/Achievement');
const UserAchievement = require('../models/UserAchievement');
const { isValidEmail } = require('../utils/validators');
const { syncUserAchievements } = require('../utils/checkAchievements');

// Get User Profile
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar || '',
      coins: user.coins || 0,
      active_avatar_border: Boolean(user.active_avatar_border),
      vip_badge: Boolean(user.vip_badge),
      booster_expires_at: user.booster_expires_at || null,
      createdAt: user.createdAt
    });
  } catch (error) {
    console.error('getUserProfile error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Update User Profile
const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name, email, password, avatar } = req.body || {};

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: 'Name cannot be empty' });
      }
      user.name = String(name).trim();
    }

    if (avatar !== undefined) {
      const cleanAvatar = String(avatar).trim();
      if (cleanAvatar === '') {
        user.avatar = '';
      } else if (/^\/(assets\/avatars|uploads\/avatars)\/[a-zA-Z0-9._-]+$/.test(cleanAvatar)) {
        user.avatar = cleanAvatar;
      } else {
        return res.status(400).json({ message: 'Invalid avatar selection' });
      }
    }

    if (email !== undefined) {
      if (!isValidEmail(email)) {
        return res.status(400).json({ message: 'Please provide a valid email address' });
      }
      const normalizedEmail = String(email).trim().toLowerCase();
      if (normalizedEmail !== user.email) {
        const existing = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
        if (existing) {
          return res.status(400).json({ message: 'Email is already in use' });
        }
        user.email = normalizedEmail;
      }
    }

    if (password !== undefined && String(password).length > 0) {
      if (String(password).length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters long' });
      }
      user.password = String(password);
    }

    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      avatar: updatedUser.avatar || '',
      coins: updatedUser.coins || 0,
      active_avatar_border: Boolean(updatedUser.active_avatar_border),
      vip_badge: Boolean(updatedUser.vip_badge)
    });
  } catch (error) {
    console.error('updateUserProfile error:', error);
    res.status(500).json({ message: 'Failed to update profile' });
  }
};

// Upload Custom User Avatar Image
const uploadUserAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please select an image file to upload' });
    }
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Delete old custom uploaded avatar from disk if present
    if (user.avatar && user.avatar.startsWith('/uploads/avatars/')) {
      const oldPath = path.resolve(__dirname, '..', user.avatar.replace(/^\/+/, ''));
      const avatarsDir = path.resolve(__dirname, '../uploads/avatars');
      if (oldPath.startsWith(avatarsDir + path.sep) && fs.existsSync(oldPath)) {
        fs.unlink(oldPath, () => {});
      }
    }

    user.avatar = `/uploads/avatars/${req.file.filename}`;
    await user.save();

    res.json({
      message: 'Avatar uploaded successfully!',
      avatar: user.avatar,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        coins: user.coins || 0,
        active_avatar_border: Boolean(user.active_avatar_border),
        vip_badge: Boolean(user.vip_badge)
      }
    });
  } catch (error) {
    console.error('uploadUserAvatar error:', error);
    res.status(500).json({ message: 'Failed to upload avatar' });
  }
};

// Get User Reviews
const getUserReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ user_id: req.user._id }).populate('game_id', 'title');
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get User Dashboard Data
const getUserDashboard = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'User not found. Please log in again.' });
    }

    await syncUserAchievements(req.user._id);

    const [user, scores, reviews, achievements, userAchievements, rewards] = await Promise.all([
      User.findById(req.user._id).select('-password'),
      Score.find({ user_id: req.user._id }).populate('game_id', 'title').sort({ createdAt: -1 }),
      Review.find({ user_id: req.user._id }).populate('game_id', 'title').sort({ createdAt: -1 }),
      Achievement.find({}).sort({ criteria_value: 1 }),
      UserAchievement.find({ user_id: req.user._id }).sort({ earned_at: -1 }),
      Reward.find({ is_active: true }).sort({ cost: 1 })
    ]);

    if (!user) {
      return res.status(401).json({ message: 'User profile not found. Please log in again.' });
    }
    
    res.json({
      user,
      scores: scores || [],
      reviews: reviews || [],
      achievements: achievements || [],
      userAchievements: userAchievements || [],
      rewards: rewards || []
    });
  } catch (error) {
    console.error('getUserDashboard error:', error);
    res.status(500).json({ message: 'Server Error: ' + error.message });
  }
};

// Redeem a reward from the Rewards Shop using earned Gamer Coins
const redeemReward = async (req, res) => {
  try {
    const rewardId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(rewardId)) {
      return res.status(404).json({ message: 'Reward not found' });
    }

    const reward = await Reward.findOne({ _id: rewardId, is_active: true });
    if (!reward) {
      return res.status(404).json({ message: 'Reward not found or unavailable' });
    }

    const existingUser = await User.findById(req.user._id).select('-password');
    if (!existingUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (reward.reward_type === 'avatar_border' && existingUser.active_avatar_border) {
      return res.status(400).json({ message: 'You already unlocked the Neon Gamer Avatar border!' });
    }
    if (reward.reward_type === 'vip_badge' && existingUser.vip_badge) {
      return res.status(400).json({ message: 'You already own the VIP Player Badge!' });
    }
    if ((existingUser.coins || 0) < reward.cost) {
      return res.status(400).json({ message: `Need ${reward.cost - (existingUser.coins || 0)} more coins to redeem ${reward.title}.` });
    }

    const filter = { _id: req.user._id, coins: { $gte: reward.cost } };
    const updateOps = {
      $inc: { coins: -reward.cost },
      $push: {
        purchased_rewards: {
          reward_id: reward._id,
          title: reward.title,
          reward_type: reward.reward_type,
          purchased_at: new Date()
        }
      }
    };

    if (reward.reward_type === 'avatar_border') {
      filter.active_avatar_border = { $ne: true };
      updateOps.$set = { active_avatar_border: true };
    } else if (reward.reward_type === 'vip_badge') {
      filter.vip_badge = { $ne: true };
      updateOps.$set = { vip_badge: true };
    } else if (reward.reward_type === 'coin_booster') {
      const baseTime = (existingUser.booster_expires_at && new Date(existingUser.booster_expires_at) > new Date())
        ? new Date(existingUser.booster_expires_at).getTime()
        : Date.now();
      updateOps.$set = { booster_expires_at: new Date(baseTime + 24 * 60 * 60 * 1000) };
    }

    const updatedUser = await User.findOneAndUpdate(filter, updateOps, { returnDocument: 'after' }).select('-password');
    if (!updatedUser) {
      return res.status(400).json({ message: 'Could not redeem reward. Please check your coin balance or ownership.' });
    }

    res.json({
      message: `${reward.title} redeemed successfully!`,
      reward,
      user: updatedUser
    });
  } catch (error) {
    console.error('redeemReward error:', error);
    res.status(500).json({ message: 'Failed to redeem reward' });
  }
};

// Delete one of the current user's own reviews
const deleteUserReview = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Review not found' });
    }
    const review = await Review.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }
    await review.deleteOne();
    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    console.error('deleteUserReview error:', error);
    res.status(500).json({ message: 'Failed to delete review' });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  uploadUserAvatar,
  getUserReviews,
  getUserDashboard,
  redeemReward,
  deleteUserReview
};
