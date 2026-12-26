const { pool } = require('../config/db');
const { logAudit, createNotification } = require('../utils/auditLogger');

exports.getFinanceSummary = async (req, res, next) => {
  try {
    const [[{ totalRevenue }]] = await pool.query(
      'SELECT COALESCE(SUM(grand_total), 0) AS totalRevenue FROM sales_orders WHERE order_status != "cancelled"'
    );
    const [[{ totalExpenses }]] = await pool.query(
      'SELECT COALESCE(SUM(amount), 0) AS totalExpenses FROM expenses'
    );
    const [[{ totalPurchases }]] = await pool.query(
      'SELECT COALESCE(SUM(grand_total), 0) AS totalPurchases FROM purchase_orders WHERE status != "cancelled"'
    );
    const [[{ totalPayroll }]] = await pool.query(
      'SELECT COALESCE(SUM(net_salary), 0) AS totalPayroll FROM salaries WHERE payment_status = "paid"'
    );
    const [[{ customerReceivables }]] = await pool.query(
      'SELECT COALESCE(SUM(outstanding_balance), 0) AS customerReceivables FROM customers'
    );
    const [[{ supplierPayables }]] = await pool.query(
      'SELECT COALESCE(SUM(outstanding_balance), 0) AS supplierPayables FROM suppliers'
    );

    const netProfit = Number(totalRevenue) - (Number(totalExpenses) + Number(totalPurchases) + Number(totalPayroll));

    res.json({
      success: true,
      data: {
        totalRevenue,
        totalExpenses,
        totalPurchases,
        totalPayroll,
        netProfit,
        customerReceivables,
        supplierPayables,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getExpenses = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createExpense = async (req, res, next) => {
  try {
    const { title, category, amount, expense_date, payment_method, reference_no, description } = req.body;
    if (!title || !category || !amount || !expense_date) {
      return res.status(400).json({ success: false, message: 'Title, category, amount, and date are required' });
    }
    const [result] = await pool.query(
      'INSERT INTO expenses (title, category, amount, expense_date, payment_method, reference_no, description, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [title, category, amount, expense_date, payment_method || 'bank_transfer', reference_no || null, description || null, req.user.id]
    );
    res.status(201).json({ success: true, message: 'Expense recorded', id: result.insertId });
  } catch (err) {
    next(err);
  }
};

exports.getPayments = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM payments ORDER BY payment_date DESC, created_at DESC');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

// --- PAYROLL ---
exports.getPayroll = async (req, res, next) => {
  try {
    const { pay_month = '' } = req.query;
    let sql = `
      SELECT s.*, CONCAT(e.first_name, ' ', e.last_name) AS employee_name, e.employee_code, d.name AS department_name
      FROM salaries s
      JOIN employees e ON s.employee_id = e.id
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE 1=1
    `;
    const params = [];
    if (pay_month) {
      sql += ' AND s.pay_month = ?';
      params.push(pay_month);
    }
    sql += ' ORDER BY s.pay_month DESC, e.first_name ASC';
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createPayroll = async (req, res, next) => {
  try {
    const { employee_id, pay_month, basic_salary, allowances = 0, deductions = 0, notes = '' } = req.body;
    if (!employee_id || !pay_month || basic_salary === undefined) {
      return res.status(400).json({ success: false, message: 'Employee, pay_month (YYYY-MM), and basic_salary are required' });
    }

    const net_salary = Number(basic_salary) + Number(allowances) - Number(deductions);

    const [result] = await pool.query(
      `INSERT INTO salaries (employee_id, pay_month, basic_salary, allowances, deductions, net_salary, payment_status, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [employee_id, pay_month, basic_salary, allowances, deductions, net_salary, notes, req.user.id]
    );

    res.status(201).json({ success: true, message: 'Payroll record created', id: result.insertId, net_salary });
  } catch (err) {
    next(err);
  }
};

exports.markPayrollPaid = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    await conn.beginTransaction();

    const [rows] = await conn.query('SELECT * FROM salaries WHERE id = ? FOR UPDATE', [id]);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Payroll record not found' });
    }
    const salary = rows[0];
    if (salary.payment_status === 'paid') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Salary already paid' });
    }

    await conn.query('UPDATE salaries SET payment_status = "paid", payment_date = CURDATE() WHERE id = ?', [id]);
    await conn.query(
      `INSERT INTO payments (payment_number, payment_type, reference_type, reference_id, amount, payment_date, payment_method, notes, created_by)
       VALUES (?, 'outgoing', 'salary', ?, ?, CURDATE(), 'bank_transfer', ?, ?)`,
      [`PAY-SAL-${id}-${Date.now()}`, id, salary.net_salary, `Salary for ${salary.pay_month}`, req.user.id]
    );

    await conn.commit();

    await logAudit({
      userId: req.user.id,
      action: 'PAY_SALARY',
      entityType: 'salary',
      entityId: Number(id),
      details: `Paid salary ID ${id} (${salary.net_salary})`,
      ipAddress: req.ip,
    });

    await createNotification({
      roleTarget: 'HR Manager',
      type: 'payment',
      title: 'Salary Paid',
      message: `Payroll #${id} (${salary.net_salary}) marked as paid.`,
    });

    res.json({ success: true, message: 'Salary marked as paid' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};
