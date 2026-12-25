const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');

const getDepartments = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT d.*,
           CONCAT(e.first_name, ' ', e.last_name) AS head_name,
           (SELECT COUNT(*) FROM employees emp WHERE emp.department_id = d.id AND emp.status = 'active') AS employee_count
    FROM departments d
    LEFT JOIN employees e ON d.head_employee_id = e.id
    ORDER BY d.name ASC
  `);
  res.json({ success: true, data: rows });
});

const getDepartmentEmployees = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, employee_code, first_name, last_name, email, designation, status FROM employees WHERE department_id = ?',
    [req.params.id]
  );
  res.json({ success: true, data: rows });
});

const createDepartment = asyncHandler(async (req, res) => {
  const { name, code, description, head_employee_id } = req.body;
  const [result] = await pool.query(
    'INSERT INTO departments (name, code, description, head_employee_id) VALUES (?, ?, ?, ?)',
    [name, code.toUpperCase(), description || null, head_employee_id || null]
  );
  res.status(201).json({ success: true, message: 'Department created successfully.', id: result.insertId });
});

const updateDepartment = asyncHandler(async (req, res) => {
  const { name, code, description, head_employee_id, is_active } = req.body;
  await pool.query(
    'UPDATE departments SET name = ?, code = ?, description = ?, head_employee_id = ?, is_active = ? WHERE id = ?',
    [name, code.toUpperCase(), description || null, head_employee_id || null, is_active !== undefined ? is_active : true, req.params.id]
  );
  res.json({ success: true, message: 'Department updated successfully.' });
});

module.exports = { getDepartments, getDepartmentEmployees, createDepartment, updateDepartment };
