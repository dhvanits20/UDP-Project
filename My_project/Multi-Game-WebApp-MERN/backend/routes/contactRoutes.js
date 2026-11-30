const express = require('express');
const router = express.Router();
const {
  submitContact,
  getContactMessages,
  replyContact,
  deleteContactMessage,
  subscribeNewsletter
} = require('../controllers/contactController');
const { protect, admin } = require('../middleware/authMiddleware');
const { createRateLimiter } = require('../middleware/rateLimiter');

const contactLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many submissions. Please wait a few minutes before trying again.'
});

router.route('/').post(protect, contactLimiter, submitContact);
router.route('/newsletter').post(contactLimiter, subscribeNewsletter);
router.route('/all').get(protect, admin, getContactMessages);
router.route('/reply').post(protect, admin, replyContact);
router.route('/:id').delete(protect, admin, deleteContactMessage);

module.exports = router;
