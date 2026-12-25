const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { logAudit } = require('../utils/auditLogger');

const getRoles = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT id, name, description FROM roles ORDER BY id');
  res.json({ success: true, data: rows });
});

const getUsers = asyncHandler(async (req, res) => {
  const { search = '', role = '', status = '' } = req.query;
  let sql = `
    SELECT u.id, u.name, u.email, u.role_id, r.name AS role_name, u.is_active, u.last_login, u.created_at
    FROM users u
    JOIN roles r ON u.role_id = r.id
    WHERE 1=1
  `;
  const params = [];

  if (search) {
    sql += ' AND (u.name LIKE ? OR u.email LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (role) {
    sql += ' AND r.name = ?';
    params.push(role);
  }
  if (status === 'active') {
    sql += ' AND u.is_active = TRUE';
  } else if (status === 'inactive') {
    sql += ' AND u.is_active = FALSE';
  }

  sql += ' ORDER BY u.created_at DESC';
  const [rows] = await pool.query(sql, params);
  res.json({ success: true, data: rows });
});

const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role_id } = req.body;
  const passwordHash = await bcrypt.hash(password, 12);

  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash, role_id, is_active) VALUES (?, ?, ?, ?, TRUE)',
    [name, email, passwordHash, role_id]
  );

  await logAudit({
    userId: req.user.id,
    action: 'CREATE_USER',
    entityType: 'user',
    entityId: result.insertId,
    details: `Created user ${email}`,
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, message: 'User created successfully.', id: result.insertId });
});

const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, role_id, is_active } = req.body;

  await pool.query(
    'UPDATE users SET name = ?, email = ?, role_id = ?, is_active = ? WHERE id = ?',
    [name, email, role_id, is_active !== undefined ? is_active : true, id]
  );

  await logAudit({
    userId: req.user.id,
    action: 'UPDATE_USER',
    entityType: 'user',
    entityId: Number(id),
    details: `Updated user ${email}`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'User updated successfully.' });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (Number(id) === req.user.id) {
    return res.status(400).json({ success: false, message: 'You cannot deactivate your own account.' });
  }

  const [rows] = await pool.query('SELECT is_active FROM users WHERE id = ?', [id]);
  if (rows.length === 0) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  const newStatus = !rows[0].is_active;
  await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [newStatus, id]);

  await logAudit({
    userId: req.user.id,
    action: newStatus ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
    entityType: 'user',
    entityId: Number(id),
    details: `User status set to ${newStatus ? 'active' : 'inactive'}`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: `User ${newStatus ? 'activated' : 'deactivated'} successfully.` });
});

const resetUserPassword = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { newPassword } = req.body;
  const passwordHash = await bcrypt.hash(newPassword, 12);

  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id]);

  await logAudit({
    userId: req.user.id,
    action: 'RESET_PASSWORD',
    entityType: 'user',
    entityId: Number(id),
    details: 'Admin reset user password',
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Password reset successfully.' });
});

module.exports = { getRoles, getUsers, createUser, updateUser, toggleUserStatus, resetUserPassword };
