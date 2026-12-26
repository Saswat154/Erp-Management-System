const { pool } = require('../config/db');
const { logAudit, createNotification } = require('../utils/auditLogger');

// --- EMPLOYEES ---
exports.getEmployees = async (req, res, next) => {
  try {
    const { search = '', department_id = '', status = '' } = req.query;
    let sql = `
      SELECT e.*, d.name AS department_name
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      sql += ' AND (e.first_name LIKE ? OR e.last_name LIKE ? OR e.email LIKE ? OR e.employee_code LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (department_id) {
      sql += ' AND e.department_id = ?';
      params.push(department_id);
    }
    if (status) {
      sql += ' AND e.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY e.created_at DESC';
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createEmployee = async (req, res, next) => {
  try {
    const { first_name, last_name, email, phone, address, department_id, designation, joining_date, basic_salary, status } = req.body;
    if (!first_name || !last_name || !email || !designation || !joining_date) {
      return res.status(400).json({ success: false, message: 'First name, last name, email, designation, and joining date are required' });
    }

    const [[{ maxId }]] = await pool.query('SELECT COALESCE(MAX(id), 0) AS maxId FROM employees');
    const employee_code = `EMP-${String(maxId + 1).padStart(4, '0')}`;

    const [result] = await pool.query(
      `INSERT INTO employees (employee_code, first_name, last_name, email, phone, address, department_id, designation, joining_date, basic_salary, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [employee_code, first_name, last_name, email, phone || null, address || null, department_id || null, designation, joining_date, basic_salary || 0, status || 'active']
    );

    await logAudit({
      userId: req.user.id,
      action: 'CREATE_EMPLOYEE',
      entityType: 'employee',
      entityId: result.insertId,
      details: `Added employee ${employee_code} (${first_name} ${last_name})`,
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, message: 'Employee created', id: result.insertId, employee_code });
  } catch (err) {
    next(err);
  }
};

exports.updateEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { first_name, last_name, email, phone, address, department_id, designation, joining_date, basic_salary, status } = req.body;

    await pool.query(
      `UPDATE employees SET first_name = ?, last_name = ?, email = ?, phone = ?, address = ?, department_id = ?, designation = ?, joining_date = ?, basic_salary = ?, status = ?
       WHERE id = ?`,
      [first_name, last_name, email, phone || null, address || null, department_id || null, designation, joining_date, basic_salary || 0, status || 'active', id]
    );

    await logAudit({
      userId: req.user.id,
      action: 'UPDATE_EMPLOYEE',
      entityType: 'employee',
      entityId: Number(id),
      details: `Updated employee ID ${id}`,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Employee updated' });
  } catch (err) {
    next(err);
  }
};

// --- DEPARTMENTS ---
exports.getDepartments = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT d.*,
             CONCAT(e.first_name, ' ', e.last_name) AS head_name,
             (SELECT COUNT(*) FROM employees emp WHERE emp.department_id = d.id AND emp.status = 'active') AS employee_count
      FROM departments d
      LEFT JOIN employees e ON d.head_employee_id = e.id
      ORDER BY d.name ASC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createDepartment = async (req, res, next) => {
  try {
    const { name, code, description, head_employee_id } = req.body;
    if (!name || !code) {
      return res.status(400).json({ success: false, message: 'Department name and code are required' });
    }
    const [result] = await pool.query(
      'INSERT INTO departments (name, code, description, head_employee_id) VALUES (?, ?, ?, ?)',
      [name, code.toUpperCase(), description || null, head_employee_id || null]
    );
    res.status(201).json({ success: true, message: 'Department created', id: result.insertId });
  } catch (err) {
    next(err);
  }
};

exports.updateDepartment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, code, description, head_employee_id, is_active } = req.body;
    await pool.query(
      'UPDATE departments SET name = ?, code = ?, description = ?, head_employee_id = ?, is_active = ? WHERE id = ?',
      [name, code.toUpperCase(), description || null, head_employee_id || null, is_active !== undefined ? (is_active ? 1 : 0) : 1, id]
    );
    res.json({ success: true, message: 'Department updated' });
  } catch (err) {
    next(err);
  }
};

// --- ATTENDANCE ---
exports.getAttendance = async (req, res, next) => {
  try {
    const { date = '', month = '', employee_id = '' } = req.query;
    let sql = `
      SELECT a.*, CONCAT(e.first_name, ' ', e.last_name) AS employee_name, e.employee_code, d.name AS department_name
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
      sql += ' AND DATE_FORMAT(a.attendance_date, "%Y-%m") = ?';
      params.push(month);
    }
    if (employee_id) {
      sql += ' AND a.employee_id = ?';
      params.push(employee_id);
    }

    sql += ' ORDER BY a.attendance_date DESC, e.first_name ASC';
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.markAttendance = async (req, res, next) => {
  try {
    const { employee_id, attendance_date, status, check_in, check_out, notes } = req.body;
    if (!employee_id || !attendance_date || !status) {
      return res.status(400).json({ success: false, message: 'Employee, date, and status are required' });
    }

    await pool.query(
      `INSERT INTO attendance (employee_id, attendance_date, status, check_in, check_out, notes)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status), check_in = VALUES(check_in), check_out = VALUES(check_out), notes = VALUES(notes)`,
      [employee_id, attendance_date, status, check_in || null, check_out || null, notes || null]
    );

    res.json({ success: true, message: 'Attendance recorded' });
  } catch (err) {
    next(err);
  }
};

// --- LEAVES ---
exports.getLeaves = async (req, res, next) => {
  try {
    const { status = '', employee_id = '' } = req.query;
    let sql = `
      SELECT l.*, CONCAT(e.first_name, ' ', e.last_name) AS employee_name, e.employee_code, u.name AS reviewer_name
      FROM leaves l
      JOIN employees e ON l.employee_id = e.id
      LEFT JOIN users u ON l.reviewed_by = u.id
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
  } catch (err) {
    next(err);
  }
};

exports.applyLeave = async (req, res, next) => {
  try {
    const { employee_id, leave_type, start_date, end_date, reason } = req.body;
    if (!employee_id || !leave_type || !start_date || !end_date || !reason) {
      return res.status(400).json({ success: false, message: 'All leave fields are required' });
    }

    const start = new Date(start_date);
    const end = new Date(end_date);
    const days_count = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1);

    const [result] = await pool.query(
      'INSERT INTO leaves (employee_id, leave_type, start_date, end_date, days_count, reason, status) VALUES (?, ?, ?, ?, ?, ?, "pending")',
      [employee_id, leave_type, start_date, end_date, days_count, reason]
    );

    await createNotification({
      roleTarget: 'HR Manager',
      type: 'leave',
      title: 'New Leave Request',
      message: `Employee #${employee_id} applied for ${days_count} day(s) of ${leave_type} leave.`,
    });

    res.status(201).json({ success: true, message: 'Leave application submitted', id: result.insertId });
  } catch (err) {
    next(err);
  }
};

exports.reviewLeave = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, review_notes } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected' });
    }

    await pool.query(
      'UPDATE leaves SET status = ?, reviewed_by = ?, review_notes = ? WHERE id = ?',
      [status, req.user.id, review_notes || null, id]
    );

    await createNotification({
      roleTarget: 'HR Manager',
      type: 'leave',
      title: `Leave ${status.toUpperCase()}`,
      message: `Leave request #${id} was ${status} by ${req.user.name}.`,
    });

    res.json({ success: true, message: `Leave ${status}` });
  } catch (err) {
    next(err);
  }
};
