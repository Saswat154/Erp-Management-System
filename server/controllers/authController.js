const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { logAudit } = require('../utils/auditLogger');

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.password_hash, u.role_id, u.is_active, r.name AS role_name
     FROM users u
     JOIN roles r ON u.role_id = r.id
     WHERE u.email = ?`,
    [email]
  );

  if (rows.length === 0) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  const user = rows[0];
  if (!user.is_active) {
    return res.status(403).json({ success: false, message: 'Your account has been deactivated.' });
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  await pool.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

  const token = jwt.sign(
    { id: user.id, role: user.role_name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

  await logAudit({
    userId: user.id,
    action: 'LOGIN',
    entityType: 'user',
    entityId: user.id,
    details: `User ${user.email} logged in`,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role_id: user.role_id,
      role_name: user.role_name,
    },
  });
});

const getMe = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.role_id, r.name AS role_name, u.is_active, u.last_login, u.created_at
     FROM users u
     JOIN roles r ON u.role_id = r.id
     WHERE u.id = ?`,
    [req.user.id]
  );
  res.json({ success: true, data: rows[0] });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name } = req.body;
  await pool.query('UPDATE users SET name = ? WHERE id = ?', [name, req.user.id]);
  res.json({ success: true, message: 'Profile updated successfully.' });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);

  const isMatch = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!isMatch) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

  await logAudit({
    userId: req.user.id,
    action: 'CHANGE_PASSWORD',
    entityType: 'user',
    entityId: req.user.id,
    details: 'User changed their password',
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Password changed successfully.' });
});

const logout = asyncHandler(async (req, res) => {
  await logAudit({
    userId: req.user.id,
    action: 'LOGOUT',
    entityType: 'user',
    entityId: req.user.id,
    details: `User ${req.user.email} logged out`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Logged out successfully.' });
});

module.exports = { login, getMe, updateProfile, changePassword, logout };
