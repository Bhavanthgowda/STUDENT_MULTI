function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ success: false, message: 'Please log in first' });
  next();
}
function requireRole(role) {
  return (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ success: false, message: 'Please log in first' });
    if (req.session.user.role !== role) return res.status(403).json({ success: false, message: 'Access denied for this role' });
    next();
  };
}
module.exports = { requireLogin, requireRole };
