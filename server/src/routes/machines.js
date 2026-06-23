const express = require('express');
const router = express.Router();
const { verifyToken, checkRole } = require('../middleware/auth');
const { Machine, MachineLog, Shop } = require('../models');

router.get('/', verifyToken, async (req, res) => {
  try {
    const machines = await Machine.findAll({ include: [Shop] });
    res.json(machines);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/logs', verifyToken, async (req, res) => {
  try {
    const logs = await MachineLog.findAll({
      include: [{ model: Machine, include: [Shop] }],
      order: [['date', 'DESC']],
      limit: 100
    });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id/status', verifyToken, checkRole('machines'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Under Maintenance', 'Broken'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    const machine = await Machine.findByPk(req.params.id);
    if (!machine) return res.status(404).json({ message: 'Machine not found' });
    
    machine.status = status;
    await machine.save();
    res.json(machine);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/logs', verifyToken, checkRole('machines'), async (req, res) => {
  try {
    const { machine_id, date, available_hours, operating_hours, maintenance_hours, breakdown_hours, root_cause } = req.body;
    
    const log = await MachineLog.create({
      machine_id,
      date,
      available_hours: available_hours || 24,
      operating_hours: operating_hours || 0,
      maintenance_hours: maintenance_hours || 0,
      breakdown_hours: breakdown_hours || 0,
      root_cause
    });
    
    const completeLog = await MachineLog.findByPk(log.id, {
      include: [{ model: Machine, include: [Shop] }]
    });
    
    res.status(201).json(completeLog);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
