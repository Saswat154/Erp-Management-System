const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');

const getDashboardData = asyncHandler(async (req, res) => {
  const [[empCount]] = await pool.query("SELECT COUNT(*) AS total FROM employees WHERE status = 'active'");
  const [[custCount]] = await pool.query('SELECT COUNT(*) AS total FROM customers WHERE is_active = TRUE');
  const [[prodCount]] = await pool.query('SELECT COUNT(*) AS total FROM products WHERE is_active = TRUE');
  const [[salesStats]] = await pool.query(
    "SELECT COUNT(*) AS total_orders, COALESCE(SUM(grand_total), 0) AS total_revenue FROM sales_orders WHERE status != 'cancelled'"
  );
  const [[purchaseStats]] = await pool.query(
    "SELECT COUNT(*) AS total_orders, COALESCE(SUM(grand_total), 0) AS total_purchases FROM purchase_orders WHERE status != 'cancelled'"
  );
  const [[expenseStats]] = await pool.query('SELECT COALESCE(SUM(amount), 0) AS total_expenses FROM expenses');
  const [[pendingInv]] = await pool.query(
    "SELECT COUNT(*) AS total FROM invoices WHERE status IN ('unpaid', 'partial', 'overdue')"
  );
  const [lowStockProducts] = await pool.query(
    `SELECT p.id, p.sku, p.name, p.current_stock, p.min_stock_level, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.is_active = TRUE AND p.current_stock <= p.min_stock_level
     ORDER BY p.current_stock ASC
     LIMIT 10`
  );

  // Monthly sales & revenue vs expenses (last 6 months)
  const [monthlySales] = await pool.query(
    `SELECT DATE_FORMAT(order_date, '%Y-%m') AS month,
            COALESCE(SUM(grand_total), 0) AS revenue,
            COUNT(*) AS orders
     FROM sales_orders
     WHERE status != 'cancelled' AND order_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
     GROUP BY DATE_FORMAT(order_date, '%Y-%m')
     ORDER BY month ASC`
  );

  const [monthlyExpenses] = await pool.query(
    `SELECT DATE_FORMAT(expense_date, '%Y-%m') AS month,
            COALESCE(SUM(amount), 0) AS expenses
     FROM expenses
     WHERE expense_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
     GROUP BY DATE_FORMAT(expense_date, '%Y-%m')
     ORDER BY month ASC`
  );

  // Sales by category
  const [salesByCategory] = await pool.query(
    `SELECT COALESCE(c.name, 'Uncategorized') AS name,
            COALESCE(SUM(si.total_price), 0) AS value
     FROM sales_items si
     JOIN sales_orders so ON si.sales_order_id = so.id
     JOIN products p ON si.product_id = p.id
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE so.status != 'cancelled'
     GROUP BY c.id, c.name
     ORDER BY value DESC`
  );

  // Attendance overview (today)
  const [attendanceOverview] = await pool.query(
    `SELECT status, COUNT(*) AS count
     FROM attendance
     WHERE attendance_date = CURDATE()
     GROUP BY status`
  );

  // Recent transactions
  const [recentTransactions] = await pool.query(
    `SELECT p.id, p.payment_type, p.reference_type, p.amount, p.payment_date, p.payment_method, p.transaction_ref
     FROM payments p
     ORDER BY p.created_at DESC
     LIMIT 6`
  );

  // Recent activities (audit logs)
  const [recentActivities] = await pool.query(
    `SELECT a.id, a.action, a.entity_type, a.details, a.created_at, u.name AS user_name
     FROM audit_logs a
     LEFT JOIN users u ON a.user_id = u.id
     ORDER BY a.created_at DESC
     LIMIT 8`
  );

  const totalRevenue = Number(salesStats.total_revenue || 0);
  const totalExpenses = Number(expenseStats.total_expenses || 0) + Number(purchaseStats.total_purchases || 0);
  const netProfit = totalRevenue - totalExpenses;

  res.json({
    success: true,
    data: {
      kpis: {
        totalEmployees: empCount.total,
        totalCustomers: custCount.total,
        totalProducts: prodCount.total,
        totalSales: salesStats.total_orders,
        totalPurchases: purchaseStats.total_orders,
        totalRevenue,
        totalExpenses,
        netProfit,
        pendingInvoices: pendingInv.total,
        lowStockCount: lowStockProducts.length,
      },
      lowStockProducts,
      monthlySales,
      monthlyExpenses,
      salesByCategory,
      attendanceOverview,
      recentTransactions,
      recentActivities,
    },
  });
});

module.exports = { getDashboardData };
