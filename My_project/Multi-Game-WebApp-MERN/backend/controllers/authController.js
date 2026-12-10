const os = require('os');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { isValidEmail, isSafeAssetOrWebUrl } = require('../utils/validators');
const { sendPasswordResetEmail } = require('../utils/sendEmail');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

/** Finds an active Wi-Fi/Ethernet IPv4 LAN address so mobile devices on the same network can open links. */
const getPreferredLanIp = () => {
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const [name, addrs] of Object.entries(nets)) {
    if (/utun|tun|tap|vethernet|virtualbox|vmware|docker|wsl|loopback/i.test(name)) continue;
    for (const addr of addrs || []) {
      if (addr.family !== 'IPv4' || addr.internal) continue;
      if (addr.address.startsWith('192.168.56.') || addr.address.startsWith('169.254.')) continue;
      const priority = /wi-fi|wifi|wlan/i.test(name) ? 1 : (/ethernet/i.test(name) ? 2 : 3);
      candidates.push({ address: addr.address, priority });
    }
  }
  candidates.sort((a, b) => a.priority - b.priority);
  return candidates[0]?.address || null;
};

// Register User (Player or Developer)
const registerUser = async (req, res) => {
  try {
    const { name, email, password, role, studio_name, portfolio_url, specialization, bio } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    if (!password || String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    if (portfolio_url && !isSafeAssetOrWebUrl(portfolio_url)) {
      return res.status(400).json({ message: 'Portfolio URL must start with http:// or https://' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const requestedRole = role === 'developer' ? 'developer' : 'player';

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: requestedRole,
      studio_name: studio_name?.trim() || undefined,
      portfolio_url: portfolio_url?.trim() || undefined,
      specialization: specialization?.trim() || undefined,
      bio: bio?.trim() || undefined
    });

    if (user) {
      return res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar || '',
        coins: user.coins || 0,
        active_avatar_border: Boolean(user.active_avatar_border),
        vip_badge: Boolean(user.vip_badge),
        studio_name: user.studio_name,
        portfolio_url: user.portfolio_url,
        specialization: user.specialization,
        token: generateToken(user._id)
      });
    }
    return res.status(400).json({ message: 'Invalid user data' });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ message: 'Server error during registration' });
  }
};

// Login User
const authUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    if (!password) {
      return res.status(400).json({ message: 'Password is required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (user && (await user.matchPassword(password))) {
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar || '',
        coins: user.coins || 0,
        active_avatar_border: Boolean(user.active_avatar_border),
        vip_badge: Boolean(user.vip_badge),
        studio_name: user.studio_name,
        token: generateToken(user._id)
      });
    }
    return res.status(401).json({ message: 'Invalid email or password' });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Server error during login' });
  }
};

// POST /api/auth/forgot-password
const requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(200).json({ message: 'If that email exists, a reset link has been sent.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = token;
    user.resetPasswordExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();

    const railwayPublicUrl = process.env.RAILWAY_PUBLIC_DOMAIN
      ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN.replace(/^https?:\/\//, '').replace(/\/$/, '')}`
      : '';
    const envClientUrl = (process.env.CLIENT_URL || railwayPublicUrl || '').replace(/\/$/, '');
    const originHeader = (req.headers.origin || '').replace(/\/$/, '');
    const lanIp = getPreferredLanIp();

    const localBaseUrl = (originHeader && /localhost|127\.0\.0\.1/i.test(originHeader))
      ? originHeader
      : (envClientUrl || 'http://localhost:5173');

    const isDeployedUrl = envClientUrl && !/localhost|127\.0\.0\.1/i.test(envClientUrl);
    const lanBaseUrl = lanIp ? `http://${lanIp}:5173` : null;

    // If running locally and a LAN IP exists, prefer LAN IP so mobile & desktop on same Wi-Fi both connect cleanly
    const primaryBaseUrl = isDeployedUrl
      ? envClientUrl
      : (originHeader && !/localhost|127\.0\.0\.1/i.test(originHeader)
          ? originHeader
          : (lanBaseUrl || localBaseUrl));

    const primaryUrl = `${primaryBaseUrl}/reset-password/${token}`;
    const localUrl = localBaseUrl !== primaryBaseUrl ? `${localBaseUrl}/reset-password/${token}` : null;

    await sendPasswordResetEmail(user.email, token, { primaryUrl, localUrl });
    return res.status(200).json({ message: 'If that email exists, a reset link has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/reset/:token
const resetPassword = async (req, res) => {
  try {
    const { token } = req.params || {};
    const { password } = req.body || {};
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });
    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset link. Please request a new one.' });
    }
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    return res.status(200).json({ message: 'Password has been reset successfully. You can now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { registerUser, authUser, requestPasswordReset, resetPassword };
