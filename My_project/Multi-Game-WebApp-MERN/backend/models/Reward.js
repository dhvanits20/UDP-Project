const mongoose = require('mongoose');

const RewardSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  icon: { type: String, default: '🎁' },
  cost: { type: Number, required: true, min: 1 },
  reward_type: {
    type: String,
    enum: ['avatar_border', 'coin_booster', 'vip_badge', 'other'],
    default: 'other'
  },
  is_active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Reward', RewardSchema);
