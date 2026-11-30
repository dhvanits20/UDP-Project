const mongoose = require('mongoose');

const NewsPostSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true, default: 'Platform Updates' },
  summary: { type: String, required: true, trim: true },
  content: { type: String, required: true, trim: true },
  image_url: { type: String, default: '/assets/img/blog/1.jpg' },
  author_name: { type: String, default: 'ENDGAME Team', trim: true },
  is_published: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('NewsPost', NewsPostSchema);
