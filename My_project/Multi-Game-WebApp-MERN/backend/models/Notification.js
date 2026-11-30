const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  recipient_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  recipient_email: { type: String, required: true, trim: true, lowercase: true, index: true },
  type: { type: String, enum: ['approved', 'rejected', 'removed', 'info'], default: 'info' },
  title: { type: String, required: true },
  message: { type: String, required: true },
  game_title: { type: String },
  read: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Notification', NotificationSchema);
