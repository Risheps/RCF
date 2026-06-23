const jwt = require('jsonwebtoken');
const { Role } = require('../models');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(403).json({ message: 'No token provided' });

  const token = authHeader.split(' ')[1]; // Bearer TOKEN

  jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_key', (err, decoded) => {
    if (err) return res.status(401).json({ message: 'Unauthorized' });
    req.userId = decoded.id;
    req.roleId = decoded.role_id;
    next();
  });
};

const checkRole = (moduleName) => {
  return async (req, res, next) => {
    try {
      const role = await Role.findByPk(req.roleId);
      if (!role) return res.status(403).json({ message: 'Role not found' });
      
      const perms = role.permissions;
      if (perms.all === true || (perms.modules && perms.modules.includes(moduleName))) {
        return next();
      }
      return res.status(403).json({ message: 'Forbidden: Insufficient Permissions' });
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  };
};

module.exports = { verifyToken, checkRole };
