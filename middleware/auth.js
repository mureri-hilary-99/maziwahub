// Load JWT tools and environment settings used to check signed login tokens.
require('dotenv').config();
const jwt = require('jsonwebtoken');

// Require a valid Bearer token and attach its signed claims to the request.
function requireLogin(req, res, next) {
  const authorization = req.headers.authorization;
  if (typeof authorization !== 'string' || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Login required' });
  }

  if (!process.env.JWT_SECRET) {
    return next(new Error('JWT_SECRET is not configured'));
  }

  const token = authorization.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Login required' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (error) {
    if (
      error.name === 'TokenExpiredError' ||
      error.name === 'JsonWebTokenError' ||
      error.name === 'NotBeforeError'
    ) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    return next(error);
  }
}

// Allow only signed-in users whose role is listed for this route.
function requireRole(...roles) {
  return function checkRole(req, res, next) {
    if (!req.user) {
      return res.status(401).json({ error: 'Login required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission' });
    }
    return next();
  };
}

// Let staff see any farmer's data, but restrict farmers to their own ID.
function ownDataOrStaff(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Login required' });
  }

  if (req.user.role === 'clerk' || req.user.role === 'manager') {
    return next();
  }

  const requestedFarmerId = Number(req.params.id);
  const loggedInFarmerId = Number(req.user.farmer_id);
  if (
    req.user.role === 'farmer' &&
    Number.isSafeInteger(requestedFarmerId) &&
    Number.isSafeInteger(loggedInFarmerId) &&
    requestedFarmerId > 0 &&
    loggedInFarmerId > 0 &&
    requestedFarmerId === loggedInFarmerId
  ) {
    return next();
  }

  return res.status(403).json({ error: 'You may only view your own payments' });
}

// Keep the required login export and expose the role and ownership checks.
module.exports = { requireLogin, requireRole, ownDataOrStaff };
