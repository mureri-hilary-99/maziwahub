const router = require('express').Router();
const db = require('../db');
const { requireLogin, requireRole, ownDataOrStaff } = require('../middleware/auth');

// DATE_FORMAT keeps the date as plain text like 2026-10-01.
// Without it, Node turns the date into a timestamp that shifts by our UTC+3 time zone.
const COLS = `delivery_id, farmer_id, centre_id,
  DATE_FORMAT(delivery_date, '%Y-%m-%d') AS delivery_date,
  litres, rate, amount`;

function validLitres(v) {
  return v !== undefined && v !== null && v !== '' && !isNaN(v) && Number(v) > 0;
}

// 1. Add a farmer -> POST /api/farmers -> 201
router.post('/farmers', requireLogin, requireRole('clerk', 'manager'), async (req, res, next) => {
  try {
    const { farmer_no, name, phone } = req.body || {};
    if (!farmer_no || !name || !phone) {
      return res.status(400).json({ error: 'farmer_no, name and phone are required' });
    }
    const [r] = await db.query(
      'INSERT INTO farmers (farmer_no, name, phone) VALUES (?, ?, ?)',
      [farmer_no, name, phone]);
    res.status(201).json({ farmer_id: r.insertId, farmer_no, name, phone });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Farmer number or phone already exists' });
    }
    next(err);
  }
});

// 2. Record a delivery -> POST /api/farmers/:id/deliveries -> 201
// Only a clerk or manager may record a delivery; a farmer may not (Task 4c).
router.post('/farmers/:id/deliveries', requireLogin, requireRole('clerk', 'manager'), async (req, res, next) => {
  try {
    const { litres, centre_id, rate, delivery_date } = req.body || {};
    if (!validLitres(litres)) {
      return res.status(400).json({ error: 'litres is required and must be a positive number' });
    }
    const [f] = await db.query('SELECT farmer_id FROM farmers WHERE farmer_id = ?', [req.params.id]);
    if (f.length === 0) return res.status(404).json({ error: 'Farmer not found' });

    const useRate = rate || 52;
    const date = delivery_date || new Date().toISOString().slice(0, 10);
    const [r] = await db.query(
      `INSERT INTO deliveries (delivery_date, farmer_id, centre_id, litres, rate, amount)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [date, req.params.id, centre_id || 1, litres, useRate, litres * useRate]);
    res.status(201).json({ delivery_id: r.insertId, farmer_id: Number(req.params.id), litres: Number(litres) });
  } catch (err) { next(err); }
});

// 3. List one farmer's deliveries -> GET /api/farmers/:id/deliveries?page=1&limit=5 -> 200
router.get('/farmers/:id/deliveries', requireLogin, ownDataOrStaff, async (req, res, next) => {
  try {
    const farmerId = Number(req.params.id);
    if (!Number.isSafeInteger(farmerId) || farmerId < 1) {
      return res.status(400).json({ error: 'Farmer ID must be a positive number' });
    }
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 5, 1), 50);
    const offset = (page - 1) * limit;

    const [[{ total }]] = await db.query(
      'SELECT COUNT(*) AS total FROM deliveries WHERE farmer_id = ?', [farmerId]);
    const [items] = await db.query(
      `SELECT ${COLS} FROM deliveries WHERE farmer_id = ?
       ORDER BY delivery_date DESC, delivery_id DESC LIMIT ? OFFSET ?`,
      [farmerId, limit, offset]);
    res.json({ page, limit, total, items });
  } catch (err) { next(err); }
});

// Get one delivery (used to prove 404)
router.get('/deliveries/:id', requireLogin, requireRole('farmer', 'clerk', 'manager'), async (req, res, next) => {
  try {
    const [rows] = await db.query(`SELECT ${COLS} FROM deliveries WHERE delivery_id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Delivery not found' });
    if (req.user.role === 'farmer' && Number(req.user.farmer_id) !== Number(rows[0].farmer_id)) {
      return res.status(403).json({ error: 'You may only view your own farmer data' });
    }
    if (!['farmer', 'clerk', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission' });
    }
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// 4. Correct litres -> PATCH /api/deliveries/:id -> 200
router.patch('/deliveries/:id', requireLogin, requireRole('clerk', 'manager'), async (req, res, next) => {
  try {
    const { litres } = req.body || {};
    if (!validLitres(litres)) {
      return res.status(400).json({ error: 'litres is required and must be a positive number' });
    }
    const [r] = await db.query(
      'UPDATE deliveries SET litres = ?, amount = ? * rate WHERE delivery_id = ?',
      [litres, litres, req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'Delivery not found' });
    const [rows] = await db.query(`SELECT ${COLS} FROM deliveries WHERE delivery_id = ?`, [req.params.id]);
    res.status(200).json(rows[0]);
  } catch (err) { next(err); }
});

// 5. Remove a delivery -> DELETE /api/deliveries/:id -> 204
router.delete('/deliveries/:id', requireLogin, requireRole('clerk', 'manager'), async (req, res, next) => {
  try {
    const [r] = await db.query('DELETE FROM deliveries WHERE delivery_id = ?', [req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'Delivery not found' });
    res.status(204).send();
  } catch (err) { next(err); }
});

module.exports = router;