const express = require('express');
const router = express.Router();
const { registerUser, authUser, requestPasswordReset, resetPassword } = require('../controllers/authController');
const { createRateLimiter } = require('../middleware/rateLimiter');

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many authentication attempts. Please wait a few minutes and try again.'
});

router.post('/register', authLimiter, registerUser);
router.post('/login', authLimiter, authUser);
router.post('/forgot-password', authLimiter, requestPasswordReset);
router.post('/reset/:token', resetPassword);

module.exports = router;
