const pool = require('../config/db');

async function logAudit({ userId, action, entityType, entityId = null, details = null, ipAddress = null }) {
  try {
    await pool.query(
      'INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
      [userId || null, action, entityType, entityId, details, ipAddress]
    );
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}

module.exports = { logAudit };
