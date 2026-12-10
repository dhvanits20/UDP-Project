const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');

// Load env vars
dotenv.config();

const app = express();

const path = require('path');
const fs = require('fs');

// Body parser
app.use(express.json());

// Enable CORS
app.use(cors());

// Block direct public download/access of uploaded archive & raw package files, then serve extracted builds/assets
app.use('/uploads', (req, res, next) => {
  if (/\.(zip|rar|7z|tar|gz|exe|msi|bat|cmd|sh|dmg)$/i.test(req.path)) {
    return res.status(403).json({ message: 'Direct access to game archive files is disabled.' });
  }
  const normalized = req.path.replace(/^\/+/, '');
  if (!normalized.startsWith('games/') && !/\.(png|jpe?g|webp|gif|svg|ico)$/i.test(normalized)) {
    return res.status(403).json({ message: 'Direct access to raw package files is disabled.' });
  }
  next();
}, express.static(path.join(__dirname, 'uploads')));

const authRoutes = require('./routes/authRoutes');
const gameRoutes = require('./routes/gameRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const developerRoutes = require('./routes/developerRoutes');
const contactRoutes = require('./routes/contactRoutes');
const scoreRoutes = require('./routes/scoreRoutes');
const chatRoutes = require('./routes/chatRoutes');

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/developer', developerRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/scores', scoreRoutes);
app.use('/api/chat', chatRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', env: process.env.NODE_ENV || 'development' });
});

const frontendDistPath = path.resolve(__dirname, '../frontend/dist');
if (fs.existsSync(path.join(frontendDistPath, 'index.html'))) {
  app.use(express.static(frontendDistPath, {
    maxAge: '7d',
    etag: true,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (/[\\/]+assets[\\/]+/.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
      }
    }
  }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('API is running...');
  });
}

// Centralized JSON error handler (Express 5 forwards async errors and Multer errors here)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err && err.name === 'MulterError') {
    const msg = err.code === 'LIMIT_FILE_SIZE'
      ? 'Uploaded file exceeds the 150MB limit.'
      : err.message;
    return res.status(400).json({ message: msg });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON request body' });
  }
  const status = err?.status || err?.statusCode || 500;
  console.error('Unhandled API Error:', err?.message || err);
  return res.status(status).json({ message: status < 500 ? err.message : 'Internal server error' });
});

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));
});
