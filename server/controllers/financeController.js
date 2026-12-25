const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');

const getFinanceSummary = asyncHandler(async (req, res) => {
  const [[salesRev]] = await pool.query(
    "SELECT COALESCE(SUM(grand_total), 0) AS total_sales, COALESCE(SUM(paid_amount), 0) AS collected_revenue FROM sales_orders WHERE status != 'cancelled'"
  );
  const [[purchaseCost]] = await pool.query(
    "SELECT COALESCE(SUM(grand_total), 0) AS total_purchases FROM purchase_orders WHERE status != 'cancelled'"
  );
  const [[expTotal]] = await pool.query('SELECT COALESCE(SUM(amount), 0) AS total_expenses FROM expenses');
  const [[payrollTotal]] = await pool.query(
    "SELECT COALESCE(SUM(net_salary), 0) AS total_payroll FROM salaries WHERE payment_status = 'paid'"
  );
  const [[custOutstanding]] = await pool.query('SELECT COALESCE(SUM(outstanding_balance), 0) AS total FROM customers');
  const [[suppOutstanding]] = await pool.query('SELECT COALESCE(SUM(outstanding_balance), 0) AS total FROM suppliers');

  const totalRevenue = Number(salesRev.total_sales || 0);
  const totalExpenses =
    Number(expTotal.total_expenses || 0) +
    Number(purchaseCost.total_purchases || 0) +
    Number(payrollTotal.total_payroll || 0);
  const netProfit = totalRevenue - totalExpenses;

  res.json({
    success: true,
    data: {
      totalRevenue,
      collectedRevenue: Number(salesRev.collected_revenue || 0),
      totalPurchases: Number(purchaseCost.total_purchases || 0),
      totalOperatingExpenses: Number(expTotal.total_expenses || 0),
      totalPayroll: Number(payrollTotal.total_payroll || 0),
      totalExpenses,
      netProfit,
      receivables: Number(custOutstanding.total || 0),
      payables: Number(suppOutstanding.total || 0),
    },
  });
});

const getExpenses = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC');
  res.json({ success: true, data: rows });
});

const createExpense = asyncHandler(async (req, res) => {
  const { title, category, amount, expense_date, payment_method, reference_no, description } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      `INSERT INTO expenses (title, category, amount, expense_date, payment_method, reference_no, description, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, category, amount, expense_date, payment_method || 'bank_transfer', reference_no || null, description || null, req.user.id]
    );

    await conn.query(
      `INSERT INTO payments (payment_type, reference_type, reference_id, amount, payment_date, payment_method, transaction_ref, notes, created_by)
       VALUES ('outgoing', 'expense', ?, ?, ?, ?, ?, ?, ?)`,
      [result.insertId, amount, expense_date, payment_method || 'bank_transfer', reference_no || null, title, req.user.id]
    );

    await conn.commit();
    res.status(201).json({ success: true, message: 'Expense recorded successfully.', id: result.insertId });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

const getPayments = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM payments ORDER BY payment_date DESC, created_at DESC LIMIT 100');
  res.json({ success: true, data: rows });
});

module.exports = { getFinanceSummary, getExpenses, createExpense, getPayments };
