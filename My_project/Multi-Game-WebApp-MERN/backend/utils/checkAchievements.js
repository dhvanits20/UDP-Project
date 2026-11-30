const Achievement = require('../models/Achievement');
const UserAchievement = require('../models/UserAchievement');
const Score = require('../models/Score');
const Review = require('../models/Review');
const User = require('../models/User');

/**
 * Evaluates all Achievement rules for a user and records any newly unlocked milestones.
 * Returns the array of newly unlocked Achievement documents.
 */
const syncUserAchievements = async (userId) => {
  if (!userId) return [];

  const [user, achievements, existingUnlocks, scores, reviewsCount] = await Promise.all([
    User.findById(userId).select('coins'),
    Achievement.find({}).populate('game_id', 'title'),
    UserAchievement.find({ user_id: userId }).select('achievement_id'),
    Score.find({ user_id: userId }).populate('game_id', 'title'),
    Review.countDocuments({ user_id: userId })
  ]);

  if (!user || achievements.length === 0) return [];

  const unlockedIds = new Set(existingUnlocks.map((u) => String(u.achievement_id)));
  const gamesPlayedCount = scores.length;
  const chessPlayed = scores.some((s) => (s.game_id?.title || '').toLowerCase() === 'chess');
  const maxScore = scores.reduce((max, s) => Math.max(max, s.score || 0), 0);
  const coins = user.coins || 0;

  const newlyUnlocked = [];
  for (const ach of achievements) {
    if (unlockedIds.has(String(ach._id))) continue;

    let qualified = false;
    switch (ach.criteria_type) {
      case 'games_played':
        qualified = gamesPlayedCount >= ach.criteria_value;
        break;
      case 'chess_played':
        qualified = chessPlayed;
        break;
      case 'coins_earned':
        qualified = coins >= ach.criteria_value;
        break;
      case 'reviews_posted':
        qualified = reviewsCount >= ach.criteria_value;
        break;
      case 'high_score':
        qualified = maxScore >= ach.criteria_value;
        break;
      default:
        qualified = false;
    }

    if (qualified) {
      try {
        await UserAchievement.create({ user_id: userId, achievement_id: ach._id });
        newlyUnlocked.push(ach);
      } catch (err) {
        if (err.code !== 11000) throw err;
      }
    }
  }

  return newlyUnlocked;
};

module.exports = { syncUserAchievements };
