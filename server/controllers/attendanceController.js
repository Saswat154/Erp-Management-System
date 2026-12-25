const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');

const getAttendance = asyncHandler(async (req, res) => {
  const { date = '', month = '', employee_id = '' } = req.query;
  let sql = `
    SELECT a.*, e.employee_code, CONCAT(e.first_name, ' ', e.last_name) AS employee_name, d.name AS department_name
    FROM attendance a
    JOIN employees e ON a.employee_id = e.id
    LEFT JOIN departments d ON e.department_id = d.id
    WHERE 1=1
  `;
  const params = [];

  if (date) {
    sql += ' AND a.attendance_date = ?';
    params.push(date);
  }
  if (month) {
    sql += " AND DATE_FORMAT(a.attendance_date, '%Y-%m') = ?";
    params.push(month);
  }
  if (employee_id) {
    sql += ' AND a.employee_id = ?';
    params.push(employee_id);
  }

  sql += ' ORDER BY a.attendance_date DESC, e.first_name ASC';
  const [rows] = await pool.query(sql, params);
  res.json({ success: true, data: rows });
});

const markAttendance = asyncHandler(async (req, res) => {
  const { employee_id, attendance_date, status, check_in, check_out, notes } = req.body;

  await pool.query(
    `INSERT INTO attendance (employee_id, attendance_date, status, check_in, check_out, notes)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE status = VALUES(status), check_in = VALUES(check_in), check_out = VALUES(check_out), notes = VALUES(notes)`,
    [employee_id, attendance_date, status, check_in || null, check_out || null, notes || null]
  );

  res.status(201).json({ success: true, message: 'Attendance recorded successfully.' });
});

const getAttendanceSummary = asyncHandler(async (req, res) => {
  const { month } = req.query;
  const targetMonth = month || new Date().toISOString().slice(0, 7);

  const [rows] = await pool.query(
    `SELECT e.id AS employee_id, e.employee_code, CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
            SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) AS present_days,
            SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) AS absent_days,
            SUM(CASE WHEN a.status = 'late' THEN 1 ELSE 0 END) AS late_days,
            SUM(CASE WHEN a.status = 'half_day' THEN 1 ELSE 0 END) AS half_days
     FROM employees e
     LEFT JOIN attendance a ON e.id = a.employee_id AND DATE_FORMAT(a.attendance_date, '%Y-%m') = ?
     WHERE e.status = 'active'
     GROUP BY e.id, e.employee_code, e.first_name, e.last_name
     ORDER BY e.first_name ASC`,
    [targetMonth]
  );
  res.json({ success: true, data: rows });
});

module.exports = { getAttendance, markAttendance, getAttendanceSummary };
