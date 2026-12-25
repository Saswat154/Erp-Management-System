const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');

const getPayroll = asyncHandler(async (req, res) => {
  const { month = '' } = req.query;
  let sql = `
    SELECT s.*, e.employee_code, CONCAT(e.first_name, ' ', e.last_name) AS employee_name, d.name AS department_name
    FROM salaries s
    JOIN employees e ON s.employee_id = e.id
    LEFT JOIN departments d ON e.department_id = d.id
    WHERE 1=1
  `;
  const params = [];
  if (month) {
    sql += ' AND s.pay_month = ?';
    params.push(month);
  }
  sql += ' ORDER BY s.pay_month DESC, e.first_name ASC';
  const [rows] = await pool.query(sql, params);
  res.json({ success: true, data: rows });
});

const createPayroll = asyncHandler(async (req, res) => {
  const { employee_id, pay_month, basic_salary, allowances = 0, deductions = 0, notes } = req.body;
  const basic = Number(basic_salary);
  const allow = Number(allowances);
  const ded = Number(deductions);
  const netSalary = basic + allow - ded;

  const [result] = await pool.query(
    `INSERT INTO salaries (employee_id, pay_month, basic_salary, allowances, deductions, net_salary, payment_status, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
    [employee_id, pay_month, basic, allow, ded, netSalary, notes || null, req.user.id]
  );

  res.status(201).json({ success: true, message: 'Payroll record created.', id: result.insertId, net_salary: netSalary });
});

const markPayrollPaid = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM salaries WHERE id = ? FOR UPDATE', [id]);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Payroll record not found.' });
    }
    const sal = rows[0];
    if (sal.payment_status === 'paid') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Salary already paid.' });
    }

    const today = new Date().toISOString().slice(0, 10);
    await conn.query("UPDATE salaries SET payment_status = 'paid', payment_date = ? WHERE id = ?", [today, id]);
    await conn.query(
      `INSERT INTO payments (payment_type, reference_type, reference_id, amount, payment_date, payment_method, notes, created_by)
       VALUES ('outgoing', 'salary', ?, ?, ?, 'bank_transfer', ?, ?)`,
      [id, sal.net_salary, today, `Salary for ${sal.pay_month}`, req.user.id]
    );

    await conn.commit();
    res.json({ success: true, message: 'Salary marked as paid.' });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

module.exports = { getPayroll, createPayroll, markPayrollPaid };
