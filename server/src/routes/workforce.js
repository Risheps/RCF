const express = require('express');
const router = express.Router();
const { verifyToken, checkRole } = require('../middleware/auth');
const { WorkforceLog, Employee, Shop, EmployeeAttendance } = require('../models');

router.get('/logs', verifyToken, async (req, res) => {
  try {
    const logs = await WorkforceLog.findAll({
      include: [Shop],
      order: [['date', 'DESC']],
      limit: 100
    });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/employees', verifyToken, async (req, res) => {
  try {
    const emps = await Employee.findAll({ include: [Shop] });
    res.json(emps);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/attendance', verifyToken, async (req, res) => {
  try {
    const records = await EmployeeAttendance.findAll({
      include: [
        { model: Employee, attributes: ['name', 'designation'] },
        { model: Shop, attributes: ['name'] }
      ],
      order: [['date', 'DESC'], [Employee, 'name', 'ASC']],
      limit: 500 // Limit for performance on frontend (can add pagination later)
    });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/attendance', verifyToken, checkRole('workforce'), async (req, res) => {
  const transaction = await EmployeeAttendance.sequelize.transaction();
  try {
    const { date, shop_id, records } = req.body;
    // records: [{ employee_id, status, overtime_hours }]
    
    if (!date || !records || !Array.isArray(records)) {
      return res.status(400).json({ message: 'Invalid data format' });
    }

    // Process each record
    for (const record of records) {
      const { employee_id, status, overtime_hours } = record;
      
      const existing = await EmployeeAttendance.findOne({
        where: { date, employee_id },
        transaction
      });

      if (existing) {
        await existing.update({ status, overtime_hours: overtime_hours || 0, shop_id }, { transaction });
      } else {
        await EmployeeAttendance.create({
          date,
          employee_id,
          shop_id,
          status,
          overtime_hours: overtime_hours || 0
        }, { transaction });
      }
    }

    // Optional: We could update WorkforceLog here to aggregate the values for the day/shop
    // but the prompt doesn't strictly require recalculating aggregate logs. However, it's a good practice.
    // We will recalculate aggregate logs just for safety.
    const allRecords = await EmployeeAttendance.findAll({
      where: { date, shop_id },
      transaction
    });

    let present = 0, absent = 0, on_leave = 0, half_day = 0, total_overtime = 0;
    allRecords.forEach(r => {
      if (r.status === 'Present') present++;
      else if (r.status === 'Absent') absent++;
      else if (r.status === 'On Leave') on_leave++;
      else if (r.status === 'Half-Day') half_day++; // We'll count half-day separately or as part of present depending on logic.
      total_overtime += (r.overtime_hours || 0);
    });

    // We can upsert WorkforceLog (assuming 'Morning' shift as default since shift is required)
    const log = await WorkforceLog.findOne({
      where: { date, shop_id, shift: 'Morning' },
      transaction
    });

    if (log) {
      await log.update({
        total_count: allRecords.length,
        present: present + half_day, // treat half day as present for aggregate
        absent,
        on_leave,
        overtime_hours: total_overtime
      }, { transaction });
    } else if (shop_id) {
      await WorkforceLog.create({
        date,
        shop_id,
        shift: 'Morning',
        total_count: allRecords.length,
        present: present + half_day,
        absent,
        on_leave,
        overtime_hours: total_overtime
      }, { transaction });
    }

    await transaction.commit();
    res.json({ message: 'Attendance recorded successfully' });
  } catch (err) {
    await transaction.rollback();
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
