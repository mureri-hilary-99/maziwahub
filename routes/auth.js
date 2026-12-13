// Load environment settings so this router can read the JWT secret.
require('dotenv').config();

// Use bcrypt for password hashing, with bcryptjs as a compatible fallback.
let bcrypt;
try {
  bcrypt = require('bcrypt');
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND' && error.code !== 'ERR_DLOPEN_FAILED') throw error;
  bcrypt = require('bcryptjs');
}

// Load the router, database pool, and access-control middleware.
const router = require('express').Router();
const db = require('../db');
const jwt = require('jsonwebtoken');
const { requireLogin, requireRole, ownDataOrStaff } = require('../middleware/auth');

// Create a farmer account after proving the phone belongs to a farmer.
router.post('/register', async (req, res, next) => {
  try {
    const body = req.body || {};
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const password = body.password;

    if (!phone || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        error: 'A phone and a password of at least 8 characters are required'
      });
    }

    const [farmers] = await db.query(
      'SELECT farmer_id FROM farmers WHERE phone = ?',
      [phone]
    );
    if (farmers.length === 0) {
      return res.status(404).json({ error: 'No farmer has that phone number' });
    }

    const [existingUsers] = await db.query(
      'SELECT user_id FROM users WHERE phone = ?',
      [phone]
    );
    if (existingUsers.length > 0) {
      return res.status(409).json({ error: 'Phone is already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const farmerId = farmers[0].farmer_id;

    // The role is always farmer; request data cannot grant staff access.
    const [result] = await db.query(
      'INSERT INTO users (phone, password_hash, role, farmer_id) VALUES (?, ?, ?, ?)',
      [phone, passwordHash, 'farmer', farmerId]
    );

    return res.status(201).json({
      user: {
        user_id: result.insertId,
        phone,
        role: 'farmer',
        farmer_id: farmerId
      }
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Phone is already registered' });
    }
    return next(error);
  }
});

// Check the submitted password and return a one-hour signed access token.
router.post('/login', async (req, res, next) => {
  try {
    const body = req.body || {};
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const password = body.password;

    const [users] = await db.query(
      'SELECT user_id, phone, password_hash, role, farmer_id FROM users WHERE phone = ?',
      [phone]
    );
    const user = users[0];

    if (
      !user ||
      typeof password !== 'string' ||
      !(await bcrypt.compare(password, user.password_hash))
    ) {
      return res.status(401).json({ error: 'Wrong phone or password' });
    }

    if (!process.env.JWT_SECRET) {
      return next(new Error('JWT_SECRET is not configured'));
    }

    const token = jwt.sign(
      {
        id: user.user_id,
        role: user.role,
        farmer_id: user.farmer_id
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      token,
      user: {
        user_id: user.user_id,
        phone: user.phone,
        role: user.role,
        farmer_id: user.farmer_id
      }
    });
  } catch (error) {
    return next(error);
  }
});

// Return month-by-month delivery litres and payment totals for an allowed farmer.
router.get('/farmers/:id/payments', requireLogin, ownDataOrStaff, async (req, res, next) => {
  try {
    const farmerId = Number(req.params.id);
    if (!Number.isSafeInteger(farmerId) || farmerId < 1) {
      return res.status(400).json({ error: 'Farmer ID must be a positive number' });
    }

    const [months] = await db.query(
      `SELECT DATE_FORMAT(delivery_date, '%Y-%m') AS month,
              COALESCE(SUM(litres), 0) AS litres,
              COALESCE(SUM(amount), 0) AS amount
       FROM deliveries
       WHERE farmer_id = ?
       GROUP BY DATE_FORMAT(delivery_date, '%Y-%m')
       ORDER BY month DESC`,
      [farmerId]
    );

    return res.status(200).json({ farmer_id: farmerId, months });
  } catch (error) {
    return next(error);
  }
});

// Allow only a manager to approve the monthly payout.
router.post('/payouts/approve', requireLogin, requireRole('manager'), async (req, res, next) => {
  try {
    return res.status(200).json({
      message: 'Monthly payout approval authorized; no payout record is stored by this project'
    });
  } catch (error) {
    return next(error);
  }
});

// Make these routes available to the Express application.
module.exports = router;
