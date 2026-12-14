// Replace the in-memory array with your group's real model/database call.
const express = require('express');
const { requireLogin, requireRole } = require('../middleware/auth');
const router = express.Router();

const deliveries = [];

router.post('/', requireLogin, requireRole('clerk', 'manager'), (req, res) => {
  const { farmerId, centreId, quantityLitres, fatPercentage } = req.body || {};

  if (!farmerId || typeof farmerId !== 'string') {
    return res.status(400).json({ error: 'farmerId is required' });
  }
  if (!centreId || typeof centreId !== 'string') {
    return res.status(400).json({ error: 'centreId is required' });
  }
  if (typeof quantityLitres !== 'number' || !(quantityLitres > 0)) {
    return res.status(400).json({ error: 'quantityLitres must be a number greater than 0' });
  }
  if (fatPercentage !== undefined && (typeof fatPercentage !== 'number' || fatPercentage < 0 || fatPercentage > 100)) {
    return res.status(400).json({ error: 'fatPercentage must be a number between 0 and 100' });
  }

  const delivery = {
    id: deliveries.length + 1,
    farmerId,
    centreId,
    quantityLitres,
    fatPercentage,
    createdAt: new Date().toISOString(),
  };
  deliveries.push(delivery);
  res.status(201).json(delivery);
});

module.exports = router;