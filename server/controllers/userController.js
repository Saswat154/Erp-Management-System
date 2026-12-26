const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { logAudit } = require('../utils/auditLogger');

exports.getRoles = async (req, res, next) => {
  try {
    const [roles] = await pool.query('SELECT id, name, description FROM roles ORDER BY id ASC');
    res.json({ success: true, data: roles });
  } catch (err) {
    next(err);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { search = '', role_id = '', status = '' } = req.query;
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
    if (role_id) {
      sql += ' AND u.role_id = ?';
      params.push(role_id);
    }
    if (status !== '') {
      sql += ' AND u.is_active = ?';
      params.push(status === 'active' || status === '1' ? 1 : 0);
    }

    sql += ' ORDER BY u.created_at DESC';
    const [users] = await pool.query(sql, params);
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const { name, email, password, role_id } = req.body;
    if (!name || !email || !password || !role_id) {
      return res.status(400).json({ success: false, message: 'Name, email, password, and role are required' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Email already in use' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash, role_id, is_active) VALUES (?, ?, ?, ?, 1)',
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

    res.status(201).json({ success: true, message: 'User created successfully', id: result.insertId });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, role_id, is_active } = req.body;

    await pool.query(
      'UPDATE users SET name = ?, email = ?, role_id = ?, is_active = ? WHERE id = ?',
      [name, email, role_id, is_active ? 1 : 0, id]
    );

    await logAudit({
      userId: req.user.id,
      action: 'UPDATE_USER',
      entityType: 'user',
      entityId: Number(id),
      details: `Updated user ${email}`,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'User updated successfully' });
  } catch (err) {
    next(err);
  }
};

exports.resetUserPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id]);

    await logAudit({
      userId: req.user.id,
      action: 'RESET_PASSWORD',
      entityType: 'user',
      entityId: Number(id),
      details: `Admin reset password for user ID ${id}`,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (err) {
    next(err);
  }
};

exports.deactivateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (Number(id) === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own account' });
    }
    await pool.query('UPDATE users SET is_active = 0 WHERE id = ?', [id]);
    await logAudit({
      userId: req.user.id,
      action: 'DEACTIVATE_USER',
      entityType: 'user',
      entityId: Number(id),
      details: `Deactivated user ID ${id}`,
      ipAddress: req.ip,
    });
    res.json({ success: true, message: 'User deactivated' });
  } catch (err) {
    next(err);
  }
};
