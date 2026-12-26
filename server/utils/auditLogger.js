const { pool } = require('../config/db');

const logAudit = async ({ userId, action, entityType, entityId = null, details = '', ipAddress = null }) => {
  try {
    await pool.query(
      'INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
      [userId || null, action, entityType, entityId, details, ipAddress]
    );
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
};

const createNotification = async ({ userId = null, roleTarget = null, type = 'system', title, message }) => {
  try {
    await pool.query(
      'INSERT INTO notifications (user_id, role_target, type, title, message) VALUES (?, ?, ?, ?, ?)',
      [userId, roleTarget, type, title, message]
    );
  } catch (err) {
    console.error('Notification error:', err.message);
  }
};

module.exports = { logAudit, createNotification };
