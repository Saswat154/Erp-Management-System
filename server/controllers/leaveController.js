const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');

const getLeaves = asyncHandler(async (req, res) => {
  const { status = '', employee_id = '' } = req.query;
  let sql = `
    SELECT l.*, e.employee_code, CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
           u.name AS approved_by_name
    FROM leaves l
    JOIN employees e ON l.employee_id = e.id
    LEFT JOIN users u ON l.approved_by = u.id
    WHERE 1=1
  `;
  const params = [];
  if (status) {
    sql += ' AND l.status = ?';
    params.push(status);
  }
  if (employee_id) {
    sql += ' AND l.employee_id = ?';
    params.push(employee_id);
  }
  sql += ' ORDER BY l.created_at DESC';
  const [rows] = await pool.query(sql, params);
  res.json({ success: true, data: rows });
});

const applyLeave = asyncHandler(async (req, res) => {
  const { employee_id, leave_type, start_date, end_date, reason } = req.body;
  const start = new Date(start_date);
  const end = new Date(end_date);
  const days_count = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1);

  const [result] = await pool.query(
    `INSERT INTO leaves (employee_id, leave_type, start_date, end_date, days_count, reason, status)
     VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
    [employee_id, leave_type, start_date, end_date, days_count, reason]
  );

  await pool.query(
    `INSERT INTO notifications (target_role, type, title, message)
     VALUES ('HR Manager', 'leave_request', 'New Leave Request', ?)`,
    [`Leave request #${result.insertId} submitted for ${days_count} day(s).`]
  );

  res.status(201).json({ success: true, message: 'Leave application submitted.', id: result.insertId });
});

const updateLeaveStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, rejection_reason } = req.body;

  await pool.query(
    `UPDATE leaves SET status = ?, approved_by = ?, approved_at = NOW(), rejection_reason = ? WHERE id = ?`,
    [status, req.user.id, rejection_reason || null, id]
  );

  await pool.query(
    `INSERT INTO notifications (target_role, type, title, message)
     VALUES ('HR Manager', 'leave_status', ?, ?)`,
    [`Leave Request ${status.toUpperCase()}`, `Leave request #${id} has been ${status}.`]
  );

  res.json({ success: true, message: `Leave ${status} successfully.` });
});

module.exports = { getLeaves, applyLeave, updateLeaveStatus };
