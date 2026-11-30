const express = require('express');
const router = express.Router();
const { chatWithBot } = require('../controllers/chatController');
const { createRateLimiter } = require('../middleware/rateLimiter');

// Rate limit: max 20 messages per minute per IP
const chatLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: 'Too many messages. Please slow down and try again in a minute.',
});

// POST /api/chat
router.post('/', chatLimiter, chatWithBot);

module.exports = router;
