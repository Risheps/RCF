const express = require('express');
const router = express.Router();
const { verifyToken, checkRole } = require('../middleware/auth');
const { Material, MaterialStock } = require('../models');

router.get('/', verifyToken, async (req, res) => {
  try {
    const data = await Material.findAll();
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/stock', verifyToken, async (req, res) => {
  try {
    const data = await MaterialStock.findAll({
      include: [Material],
      order: [['date', 'DESC'], ['id', 'DESC']],
      limit: 100
    });
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/stock', verifyToken, async (req, res) => {
  try {
    const { material_id, type, amount } = req.body;
    if (!material_id || !type || !amount || amount <= 0) {
      return res.status(400).json({ message: 'Invalid input data' });
    }

    const lastStock = await MaterialStock.findOne({
      where: { material_id },
      order: [['date', 'DESC'], ['id', 'DESC']]
    });

    const prevStock = lastStock ? lastStock.current_stock : 0;
    let newCurrent = prevStock;
    let newConsumed = 0;

    if (type === 'consume') {
      newCurrent = prevStock - Number(amount);
      newConsumed = Number(amount);
    } else if (type === 'receive') {
      newCurrent = prevStock + Number(amount);
    } else {
      return res.status(400).json({ message: 'Invalid type' });
    }

    const newStock = await MaterialStock.create({
      material_id,
      date: new Date().toISOString().split('T')[0], // yyyy-mm-dd
      opening_stock: prevStock,
      consumed: newConsumed,
      current_stock: newCurrent
    });

    res.status(201).json(newStock);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
