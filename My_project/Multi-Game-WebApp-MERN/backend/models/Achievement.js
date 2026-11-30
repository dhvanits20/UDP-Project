const mongoose = require('mongoose');

const AchievementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, unique: true },
  description: { type: String, required: true, trim: true },
  icon: { type: String, default: '🏆' },
  criteria_type: {
    type: String,
    enum: ['games_played', 'chess_played', 'coins_earned', 'reviews_posted', 'high_score'],
    required: true
  },
  criteria_value: { type: Number, required: true, min: 1 },
  game_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Game' }
}, { timestamps: true });

module.exports = mongoose.model('Achievement', AchievementSchema);
