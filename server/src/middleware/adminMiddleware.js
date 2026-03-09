const db = require('../db');

const adminMiddleware = (req, res, next) => {
  const user = db.prepare('SELECT role FROM users WHERE id=?').get(req.userId);
  if (!user || user.role !== 'admin')
    return res.status(403).json({ error: '관리자 권한이 필요합니다' });
  next();
};

module.exports = adminMiddleware;
