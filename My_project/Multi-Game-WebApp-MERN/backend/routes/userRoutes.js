const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const router = express.Router();
const {
  getUserProfile,
  updateUserProfile,
  uploadUserAvatar,
  getUserReviews,
  getUserDashboard,
  redeemReward,
  deleteUserReview
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const avatarsDir = path.join(__dirname, '../uploads/avatars');
if (!fs.existsSync(avatarsDir)) {
  fs.mkdirSync(avatarsDir, { recursive: true });
}

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, avatarsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, `avatar-${req.user._id}-${Date.now()}${ext}`);
  }
});

const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) {
      return cb(null, true);
    }
    return cb(new Error('Avatar must be a JPG, PNG, WebP, or GIF image'));
  }
});

router.route('/dashboard').get(protect, getUserDashboard);
router.route('/profile').get(protect, getUserProfile).put(protect, updateUserProfile);
router.route('/avatar').post(protect, uploadAvatar.single('avatar'), uploadUserAvatar);
router.route('/reviews').get(protect, getUserReviews);
router.route('/reviews/:id').delete(protect, deleteUserReview);
router.route('/rewards/:id/redeem').post(protect, redeemReward);

module.exports = router;
