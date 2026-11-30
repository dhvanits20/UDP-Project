const express = require('express');
const router = express.Router();
const {
  getGames,
  getGameById,
  getCategories,
  getPublicReviews,
  getGameReviews,
  createReview,
  toggleGameStatus,
  getNewsPosts,
  getPlatformHighlights
} = require('../controllers/gameController');
const { protect, developer } = require('../middleware/authMiddleware');

router.get('/categories', getCategories);
router.get('/reviews/all', getPublicReviews);
router.get('/news', getNewsPosts);
router.get('/highlights', getPlatformHighlights);
router.get('/', getGames);
router.patch('/:id/toggle-status', protect, developer, toggleGameStatus);
router.get('/:id', getGameById);

// Reviews for a specific game
router.route('/:id/reviews')
  .get(getGameReviews)
  .post(protect, createReview);

module.exports = router;

