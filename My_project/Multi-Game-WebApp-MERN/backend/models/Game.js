const mongoose = require('mongoose');

const GameSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  description: { type: String },
  image_url: { type: String },
  video_url: { type: String, trim: true },
  game_file: { type: String },
  game_type: {
    type: String,
    enum: ['html5', 'java', 'python', '3d', 'download', 'external', 'unsupported', 'unknown'],
    default: 'unknown'
  },
  game_entry_point: { type: String },
  developer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  developer_email: { type: String },
  status: { type: String, enum: ['public', 'private', 'pending', 'rejected'], default: 'public' }
}, { timestamps: true });

module.exports = mongoose.model('Game', GameSchema);
