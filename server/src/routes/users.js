const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { verifyToken } = require('../middleware/auth');
const { User, Role } = require('../models');

// GET all users
router.get('/', verifyToken, async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'name', 'username'],
      include: [Role],
      order: [['id', 'DESC']]
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET all roles (for the dropdown)
router.get('/roles', verifyToken, async (req, res) => {
  try {
    const roles = await Role.findAll();
    res.json(roles);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST new user
router.post('/', verifyToken, async (req, res) => {
  try {
    const { name, username, password, role_id } = req.body;
    
    // Check if username exists
    const existing = await User.findOne({ where: { username } });
    if (existing) {
      return res.status(400).json({ message: 'Username already taken' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    
    const newUser = await User.create({
      name,
      username,
      password_hash,
      role_id
    });
    
    res.status(201).json({ message: 'User created successfully', user: { id: newUser.id, name: newUser.name } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT change password
router.put('/:id/password', verifyToken, async (req, res) => {
  try {
    const { password } = req.body;
    const userId = req.params.id;
    
    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    const password_hash = await bcrypt.hash(password, 10);
    user.password_hash = password_hash;
    user.must_change_password = true; // Force employee to reset again
    await user.save();
    
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE user
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const userId = req.params.id;
    
    // Optional: Prevent deleting self
    if (parseInt(userId) === req.userId) {
      return res.status(400).json({ message: 'Cannot delete your own active account' });
    }
    
    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    await user.destroy();
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
