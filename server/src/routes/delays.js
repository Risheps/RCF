const express = require('express');
const router = express.Router();
const { verifyToken, checkRole } = require('../middleware/auth');
const { Delay, Shop } = require('../models');

router.get('/', verifyToken, async (req, res) => {
  try {
    const delays = await Delay.findAll({
      include: [Shop],
      order: [['date', 'DESC']],
      limit: 100
    });
    res.json(delays);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', verifyToken, checkRole('delays'), async (req, res) => {
  try {
    const { shop_id, date, delay_type, duration_hours, notes } = req.body;
    const newDelay = await Delay.create({
      shop_id,
      date,
      delay_type,
      duration_hours,
      notes
    });
    const createdDelay = await Delay.findByPk(newDelay.id, {
      include: [Shop]
    });
    res.status(201).json(createdDelay);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
