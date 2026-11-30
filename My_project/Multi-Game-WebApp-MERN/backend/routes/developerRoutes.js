const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { submitGame, getDeveloperDashboard, markNotificationsRead } = require('../controllers/developerController');
const { protect, developer } = require('../middleware/authMiddleware');

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${Date.now()}-${cleanName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 150 * 1024 * 1024 }, // 150MB max
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (file.fieldname === 'image_file') {
      const allowedImages = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
      if (allowedImages.includes(ext)) return cb(null, true);
      return cb(new Error('Cover image must be JPG, PNG, WebP, or GIF'));
    }
    if (file.fieldname === 'game_file') {
      const allowedArchives = ['.zip', '.rar', '.7z', '.html', '.htm', '.exe', '.py', '.jar', '.obj', '.love'];
      if (allowedArchives.includes(ext)) return cb(null, true);
      return cb(new Error('Game package must be .zip, .html, .jar, .py, .obj, or supported build archive'));
    }
    return cb(new Error('Unexpected upload field'));
  }
});

router.route('/dashboard').get(protect, developer, getDeveloperDashboard);
router.route('/notifications/:id/read').patch(protect, developer, markNotificationsRead);
router.route('/submit-game').post(
  protect, 
  developer, 
  upload.fields([
    { name: 'game_file', maxCount: 1 },
    { name: 'image_file', maxCount: 1 }
  ]), 
  submitGame
);

module.exports = router;
