const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User, Role } = require('../models');

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ 
      where: { username },
      include: [Role]
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const passwordIsValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordIsValid) {
      return res.status(401).json({ message: 'Invalid Password' });
    }

    const token = jwt.sign(
      { id: user.id, role_id: user.role_id, username: user.username },
      process.env.JWT_SECRET || 'fallback_secret_key',
      { expiresIn: '15m' } // 15 minutes strict expiration
    );

    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.JWT_REFRESH_SECRET || 'fallback_refresh_key',
      { expiresIn: '7d' } // 7 days
    );

    user.refresh_token = refreshToken;
    await user.save();

    // Instead of HTTP-only cookies which get dropped by CORS in dev, return it in payload.
    // We still save it to DB for revocation purposes.

    res.status(200).json({
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.Role.name,
      permissions: user.Role.permissions,
      accessToken: token,
      refreshToken: refreshToken,
      must_change_password: user.must_change_password
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const { verifyToken } = require('../middleware/auth');

router.post('/setup-password', verifyToken, async (req, res) => {
  try {
    const { newPassword } = req.body;
    const user = await User.findByPk(req.userId);
    
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    user.password_hash = await bcrypt.hash(newPassword, 10);
    user.must_change_password = false;
    await user.save();
    
    res.json({ message: 'Password setup successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ message: 'No refresh token' });

    const user = await User.findOne({ where: { refresh_token: refreshToken }, include: [Role] });
    if (!user) return res.status(403).json({ message: 'Invalid refresh token' });

    jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'fallback_refresh_key', async (err, decoded) => {
      if (err) return res.status(403).json({ message: 'Token expired or invalid' });
      
      const newAccessToken = jwt.sign(
        { id: user.id, role_id: user.role_id, username: user.username },
        process.env.JWT_SECRET || 'fallback_secret_key',
        { expiresIn: '15m' }
      );
      
      const newRefreshToken = jwt.sign(
        { id: user.id },
        process.env.JWT_REFRESH_SECRET || 'fallback_refresh_key',
        { expiresIn: '7d' }
      );
      
      user.refresh_token = newRefreshToken;
      await user.save();

      // We do not set cookie here anymore, we return it in JSON
      res.status(200).json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/logout', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      const user = await User.findOne({ where: { refresh_token: refreshToken } });
      if (user) {
        user.refresh_token = null;
        await user.save();
      }
    }
    res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
