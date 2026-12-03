const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['player', 'admin', 'developer'], default: 'player' },
  avatar: { type: String, default: '', trim: true },
  coins: { type: Number, default: 0 },
  active_avatar_border: { type: Boolean, default: false },
  vip_badge: { type: Boolean, default: false },
  booster_expires_at: { type: Date },
  purchased_rewards: [{
    reward_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Reward' },
    title: { type: String },
    reward_type: { type: String },
    purchased_at: { type: Date, default: Date.now }
  }],
  studio_name: { type: String, trim: true },
  portfolio_url: { type: String, trim: true },
  specialization: { type: String, trim: true },
  bio: { type: String, trim: true },
  resetPasswordToken: { type: String },
  resetPasswordExpires: { type: Date },
}, { timestamps: true });

UserSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

UserSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
