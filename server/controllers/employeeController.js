const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { generateCode } = require('../utils/codeGenerator');
const { logAudit } = require('../utils/auditLogger');

const getEmployees = asyncHandler(async (req, res) => {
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
});

const getEmployeeById = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT e.*, d.name AS department_name
     FROM employees e
     LEFT JOIN departments d ON e.department_id = d.id
     WHERE e.id = ?`,
    [req.params.id]
  );
  if (rows.length === 0) {
    return res.status(404).json({ success: false, message: 'Employee not found.' });
  }
  res.json({ success: true, data: rows[0] });
});

const createEmployee = asyncHandler(async (req, res) => {
  const { first_name, last_name, email, phone, address, department_id, designation, joining_date, basic_salary, status } = req.body;
  const employee_code = await generateCode('employees', 'employee_code', 'EMP', 4);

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
    details: `Created employee ${first_name} ${last_name} (${employee_code})`,
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, message: 'Employee created successfully.', id: result.insertId, employee_code });
});

const updateEmployee = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { first_name, last_name, email, phone, address, department_id, designation, joining_date, basic_salary, status } = req.body;

  await pool.query(
    `UPDATE employees
     SET first_name = ?, last_name = ?, email = ?, phone = ?, address = ?, department_id = ?, designation = ?, joining_date = ?, basic_salary = ?, status = ?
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

  res.json({ success: true, message: 'Employee updated successfully.' });
});

module.exports = { getEmployees, getEmployeeById, createEmployee, updateEmployee };
