'use strict';
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const { query }          = require('../config/database');
const { generateToken }  = require('../utils/helpers');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { username, email, password, first_name, last_name, role } = req.body;

    const exists = await query('SELECT user_id FROM users WHERE email=$1 OR username=$2', [email, username]);
    if (exists.rows.length)
      return res.status(400).json({ success: false, message: 'Email or username already taken' });

    const hash     = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS) || 10);
    const safeRole = ['admin','editor','author','subscriber'].includes(role) ? role : 'subscriber';

    const result = await query(
      `INSERT INTO users (username,email,password_hash,first_name,last_name,role,is_active,email_verified)
       VALUES ($1,$2,$3,$4,$5,$6,true,true) RETURNING *`,
      [username, email, hash, first_name || '', last_name || '', safeRole]
    );
    const { password_hash, ...user } = result.rows[0];
    const token = signToken(user.user_id);

    res.status(201).json({ success: true, token, user });
  } catch (err) { next(err); }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await query('SELECT * FROM users WHERE email=$1 AND is_active=true', [email]);
    if (!result.rows.length)
      return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const user  = result.rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match)
      return res.status(401).json({ success: false, message: 'Invalid credentials' });

    // Update last login
    await query('UPDATE users SET last_login=NOW() WHERE user_id=$1', [user.user_id]);

    const { password_hash, ...safeUser } = user;
    res.json({ success: true, token: signToken(user.user_id), user: safeUser });
  } catch (err) { next(err); }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// PUT /api/auth/profile
const updateProfile = async (req, res, next) => {
  try {
    const { first_name, last_name, bio, avatar } = req.body;
    const result = await query(
      `UPDATE users SET first_name=$1,last_name=$2,bio=$3,avatar=$4,updated_at=NOW()
       WHERE user_id=$5 RETURNING *`,
      [first_name, last_name, bio, avatar, req.user.user_id]
    );
    const { password_hash, ...user } = result.rows[0];
    res.json({ success: true, user });
  } catch (err) { next(err); }
};

// PUT /api/auth/password
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await query('SELECT password_hash FROM users WHERE user_id=$1', [req.user.user_id]);
    const match  = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!match) return res.status(400).json({ success: false, message: 'Current password incorrect' });

    const hash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE users SET password_hash=$1,updated_at=NOW() WHERE user_id=$2', [hash, req.user.user_id]);
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) { next(err); }
};

module.exports = { register, login, getMe, updateProfile, changePassword };
