const express = require('express');
const router = express.Router();
const { verifyToken, checkRole } = require('../middleware/auth');
const { ProductionEntry, Shop, Product, User } = require('../models');

const { Op } = require('sequelize');

// Get all production entries
router.get('/', verifyToken, async (req, res) => {
  try {
    let whereClause = {};
    if (req.query.startDate || req.query.endDate) {
      whereClause.date = {};
      if (req.query.startDate) whereClause.date[Op.gte] = req.query.startDate;
      if (req.query.endDate) whereClause.date[Op.lte] = req.query.endDate;
    }

    const entries = await ProductionEntry.findAll({
      where: whereClause,
      include: [Shop, Product],
      order: [['date', 'DESC']],
      limit: (req.query.startDate || req.query.endDate) ? undefined : 100
    });
    res.json(entries);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create entry
router.post('/', verifyToken, checkRole('production'), async (req, res) => {
  try {
    const { date, shop_id, product_id, target_qty, achieved_qty, rejected_qty } = req.body;
    
    const t = parseInt(target_qty) || 0;
    const a = parseInt(achieved_qty) || 0;
    const r = parseInt(rejected_qty) || 0;

    if (a + r > t) {
      return res.status(400).json({ message: `Backend received - Target: '${target_qty}' (parsed as ${t}), Achieved: '${achieved_qty}' (parsed as ${a}), Rejected: '${rejected_qty}' (parsed as ${r}). Math: ${a} + ${r} > ${t} is true.` });
    }
    const entry = await ProductionEntry.create({
      date, shop_id, product_id, target_qty: t, achieved_qty: a, rejected_qty: r, entered_by: req.userId
    });
    res.status(201).json(entry);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Bulk Create entries (Excel Upload)
router.post('/bulk', verifyToken, checkRole('production'), async (req, res) => {
  try {
    const { records } = req.body;
    if (!Array.isArray(records)) return res.status(400).json({ message: 'Invalid payload format.' });
    if (records.length === 0) return res.status(400).json({ message: 'No records provided.' });
    if (records.length > 500) return res.status(400).json({ message: 'Exceeded maximum 500 records per upload.' });

    const cleanRecords = records.map(r => {
      const target = parseInt(r.target_qty) || 0;
      const achieved = parseInt(r.achieved_qty) || 0;
      const rejected = parseInt(r.rejected_qty) || 0;
      
      if (achieved + rejected > target) {
        throw new Error(`Row validation failed: Achieved + Rejected cannot exceed Target for Date ${r.date}`);
      }
      
      return {
        date: r.date,
        shop_id: parseInt(r.shop_id) || 1,
        product_id: parseInt(r.product_id) || 1,
        target_qty: target,
        achieved_qty: achieved,
        rejected_qty: rejected,
        entered_by: req.userId
      };
    });

    const entries = await ProductionEntry.bulkCreate(cleanRecords);
    res.status(201).json({ message: `Successfully inserted ${entries.length} records.`, count: entries.length });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
