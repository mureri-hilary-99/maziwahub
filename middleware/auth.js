// TEMPORARY stub. Task 4 replaces this with real JWT verification.
function requireLogin(req, res, next) {
  if (req.headers.authorization !== 'Bearer maziwa-token') {
    return res.status(401).json({ error: 'Login required' });
  }
  next();
}
module.exports = { requireLogin };
