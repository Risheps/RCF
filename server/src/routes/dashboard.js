const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { sequelize, ProductionEntry, Shop, Product, Machine, Employee } = require('../models');
const { Op } = require('sequelize');

// Target vs Achievement Summary (KPIs)
router.get('/kpi', verifyToken, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    // Today's Production
    const todaysProd = await ProductionEntry.findAll({
      where: { date: today },
      attributes: [
        [sequelize.fn('sum', sequelize.col('target_qty')), 'total_target'],
        [sequelize.fn('sum', sequelize.col('achieved_qty')), 'total_achieved']
      ]
    });

    // Active Machines
    const activeMachinesCount = await Machine.count({ where: { status: 'Active' } });
    const totalMachinesCount = await Machine.count();

    // Workforce Present
    // For simplicity, we just count all employees in the system for this metric
    const totalEmployees = await Employee.count();

    res.status(200).json({
      todaysTarget: todaysProd[0].dataValues.total_target || 0,
      todaysAchieved: todaysProd[0].dataValues.total_achieved || 0,
      activeMachines: activeMachinesCount,
      totalMachines: totalMachinesCount,
      workforcePresent: Math.floor(totalEmployees * 0.9) // Mocking attendance %
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Shop-wise Production for Charts
router.get('/shop-production', verifyToken, async (req, res) => {
  try {
    const data = await ProductionEntry.findAll({
      attributes: [
        'shop_id',
        [sequelize.fn('sum', sequelize.col('target_qty')), 'target'],
        [sequelize.fn('sum', sequelize.col('achieved_qty')), 'achieved']
      ],
      include: [{ model: Shop, attributes: ['name'] }],
      group: ['shop_id', 'Shop.id']
    });

    const formatted = data.map(item => ({
      shop: item.Shop.name,
      target: item.dataValues.target || 0,
      achieved: item.dataValues.achieved || 0
    }));

    res.status(200).json(formatted);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Production Trend (Last 30 days)
router.get('/trend', verifyToken, async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const data = await ProductionEntry.findAll({
      attributes: [
        'date',
        [sequelize.fn('sum', sequelize.col('target_qty')), 'target'],
        [sequelize.fn('sum', sequelize.col('achieved_qty')), 'achieved']
      ],
      where: {
        date: { [Op.gte]: thirtyDaysAgo.toISOString().split('T')[0] }
      },
      group: ['date'],
      order: [['date', 'ASC']]
    });

    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
