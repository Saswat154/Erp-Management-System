const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');

const getNotifications = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT * FROM notifications
     WHERE user_id = ? OR target_role = ? OR target_role IS NULL
     ORDER BY created_at DESC
     LIMIT 30`,
    [req.user.id, req.user.role_name]
  );
  res.json({ success: true, data: rows });
});

const markAsRead = asyncHandler(async (req, res) => {
  await pool.query('UPDATE notifications SET is_read = TRUE WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Notification marked as read.' });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await pool.query(
    'UPDATE notifications SET is_read = TRUE WHERE user_id = ? OR target_role = ? OR target_role IS NULL',
    [req.user.id, req.user.role_name]
  );
  res.json({ success: true, message: 'All notifications marked as read.' });
});

const getAuditLogs = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT a.*, u.name AS user_name, u.email AS user_email
     FROM audit_logs a
     LEFT JOIN users u ON a.user_id = u.id
     ORDER BY a.created_at DESC
     LIMIT 100`
  );
  res.json({ success: true, data: rows });
});

module.exports = { getNotifications, markAsRead, markAllAsRead, getAuditLogs };
