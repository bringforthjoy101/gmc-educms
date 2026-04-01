// ─────────────────────────────────────────────────────────────────────────────
// middleware/auth.js
// JWT authentication + role-based access control
// ─────────────────────────────────────────────────────────────────────────────
'use strict';
const jwt   = require('jsonwebtoken');
const { query } = require('../config/database');

// Verify JWT and attach user to req
const protect = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer '))
    return res.status(401).json({ success: false, message: 'Not authenticated' });

  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result  = await query('SELECT * FROM users WHERE user_id=$1 AND is_active=true', [decoded.id]);
    if (!result.rows.length)
      return res.status(401).json({ success: false, message: 'User not found or inactive' });

    const { password_hash, ...user } = result.rows[0];
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

// Role hierarchy: admin > editor > author > subscriber
const ROLE_RANK = { admin: 4, editor: 3, author: 2, subscriber: 1 };

// Require minimum role level
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, message: 'Not authenticated' });
  const userRank    = ROLE_RANK[req.user.role] || 0;
  const minRequired = Math.min(...roles.map((r) => ROLE_RANK[r] || 99));
  if (userRank < minRequired)
    return res.status(403).json({ success: false, message: 'Insufficient permissions' });
  next();
};

const isAdmin    = requireRole('admin');
const isEditor   = requireRole('editor');
const isAuthor   = requireRole('author');

// Optional auth — attaches user if token present, doesn't fail if not
const optionalAuth = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next();
  try {
    const token   = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result  = await query('SELECT * FROM users WHERE user_id=$1', [decoded.id]);
    if (result.rows.length) {
      const { password_hash, ...user } = result.rows[0];
      req.user = user;
    }
  } catch {}
  next();
};

module.exports = { protect, requireRole, isAdmin, isEditor, isAuthor, optionalAuth };
