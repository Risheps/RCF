const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, async (req, res) => {
  res.json({ message: 'Performance module metrics' });
});

module.exports = router;
