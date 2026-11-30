const express = require('express');
const router = express.Router();
const {
  getUsers,
  getSubmissions,
  prepareSubmissionPreview,
  approveSubmission,
  rejectSubmission,
  getAdminDashboard,
  getAllReviews,
  deleteReview,
  getAllGamesAdmin,
  deleteGame,
  deleteUser,
  updateGame,
  createCategory,
  deleteCategory,
  getAllNewsAdmin,
  createNewsPost,
  deleteNewsPost
} = require('../controllers/adminController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/dashboard').get(protect, admin, getAdminDashboard);
router.route('/users').get(protect, admin, getUsers);
router.route('/users/:id').delete(protect, admin, deleteUser);
router.route('/submissions').get(protect, admin, getSubmissions);
router.route('/submissions/:id/prepare').post(protect, admin, prepareSubmissionPreview);
router.route('/submissions/:id/approve').post(protect, admin, approveSubmission);
router.route('/submissions/:id/reject').post(protect, admin, rejectSubmission);
router.route('/reviews').get(protect, admin, getAllReviews);
router.route('/reviews/:id').delete(protect, admin, deleteReview);
router.route('/games/all').get(protect, admin, getAllGamesAdmin);
router.route('/games/:id').put(protect, admin, updateGame).delete(protect, admin, deleteGame);
router.route('/categories').post(protect, admin, createCategory);
router.route('/categories/:id').delete(protect, admin, deleteCategory);
router.route('/news').get(protect, admin, getAllNewsAdmin).post(protect, admin, createNewsPost);
router.route('/news/:id').delete(protect, admin, deleteNewsPost);

module.exports = router;

