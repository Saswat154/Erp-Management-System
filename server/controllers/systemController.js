const { pool } = require('../config/db');
const { exportToExcel } = require('../services/excelService');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const [[{ totalEmployees }]] = await pool.query('SELECT COUNT(*) AS totalEmployees FROM employees WHERE status = "active"');
    const [[{ totalCustomers }]] = await pool.query('SELECT COUNT(*) AS totalCustomers FROM customers WHERE is_active = 1');
    const [[{ totalProducts }]] = await pool.query('SELECT COUNT(*) AS totalProducts FROM products WHERE is_active = 1');
    const [[{ totalSales }]] = await pool.query('SELECT COUNT(*) AS totalSales FROM sales_orders WHERE order_status != "cancelled"');
    const [[{ totalPurchases }]] = await pool.query('SELECT COUNT(*) AS totalPurchases FROM purchase_orders WHERE status != "cancelled"');
    const [[{ totalRevenue }]] = await pool.query('SELECT COALESCE(SUM(grand_total), 0) AS totalRevenue FROM sales_orders WHERE order_status != "cancelled"');
    const [[{ totalExpenses }]] = await pool.query('SELECT COALESCE(SUM(amount), 0) AS totalExpenses FROM expenses');
    const [[{ pendingInvoices }]] = await pool.query('SELECT COUNT(*) AS pendingInvoices FROM invoices WHERE status IN ("unpaid", "partial")');
    const [[{ lowStockCount }]] = await pool.query('SELECT COUNT(*) AS lowStockCount FROM products WHERE current_stock <= min_stock_level AND is_active = 1');

    const [lowStockProducts] = await pool.query(
      'SELECT id, sku, name, current_stock, min_stock_level FROM products WHERE current_stock <= min_stock_level AND is_active = 1 ORDER BY current_stock ASC LIMIT 5'
    );

    const [recentSales] = await pool.query(`
      SELECT so.id, so.order_number, so.grand_total, so.payment_status, so.order_date, c.name AS customer_name
      FROM sales_orders so
      JOIN customers c ON so.customer_id = c.id
      ORDER BY so.created_at DESC LIMIT 5
    `);

    const [recentActivities] = await pool.query(`
      SELECT al.id, al.action, al.entity_type, al.details, al.created_at, u.name AS user_name
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.created_at DESC LIMIT 6
    `);

    const [monthlySales] = await pool.query(`
      SELECT DATE_FORMAT(order_date, '%b %Y') AS month, COALESCE(SUM(grand_total), 0) AS sales
      FROM sales_orders
      WHERE order_status != 'cancelled'
      GROUP BY DATE_FORMAT(order_date, '%Y-%m'), DATE_FORMAT(order_date, '%b %Y')
      ORDER BY DATE_FORMAT(order_date, '%Y-%m') ASC
      LIMIT 6
    `);

    const [salesByCategory] = await pool.query(`
      SELECT COALESCE(c.name, 'Uncategorized') AS name, COALESCE(SUM(si.total_price), 0) AS value
      FROM sales_items si
      JOIN products p ON si.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      GROUP BY c.name
    `);

    const [attendanceOverview] = await pool.query(`
      SELECT status, COUNT(*) AS count
      FROM attendance
      WHERE attendance_date = CURDATE()
      GROUP BY status
    `);

    res.json({
      success: true,
      data: {
        kpis: {
          totalEmployees,
          totalCustomers,
          totalProducts,
          totalSales,
          totalPurchases,
          totalRevenue,
          totalExpenses,
          netProfit: Number(totalRevenue) - Number(totalExpenses),
          pendingInvoices,
          lowStockCount,
        },
        lowStockProducts,
        recentSales,
        recentActivities,
        monthlySales,
        salesByCategory,
        attendanceOverview,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.exportReportExcel = async (req, res, next) => {
  try {
    const { type } = req.params;
    let title = 'Report';
    let columns = [];
    let rows = [];

    if (type === 'employees') {
      title = 'Employees Report';
      columns = [
        { header: 'Code', key: 'employee_code', width: 15 },
        { header: 'First Name', key: 'first_name', width: 18 },
        { header: 'Last Name', key: 'last_name', width: 18 },
        { header: 'Email', key: 'email', width: 28 },
        { header: 'Designation', key: 'designation', width: 22 },
        { header: 'Salary', key: 'basic_salary', width: 15 },
        { header: 'Status', key: 'status', width: 12 },
      ];
      [rows] = await pool.query('SELECT employee_code, first_name, last_name, email, designation, basic_salary, status FROM employees');
    } else if (type === 'inventory') {
      title = 'Inventory Report';
      columns = [
        { header: 'SKU', key: 'sku', width: 18 },
        { header: 'Name', key: 'name', width: 28 },
        { header: 'Purchase Price', key: 'purchase_price', width: 15 },
        { header: 'Selling Price', key: 'selling_price', width: 15 },
        { header: 'Current Stock', key: 'current_stock', width: 15 },
        { header: 'Min Stock', key: 'min_stock_level', width: 15 },
      ];
      [rows] = await pool.query('SELECT sku, name, purchase_price, selling_price, current_stock, min_stock_level FROM products');
    } else if (type === 'sales') {
      title = 'Sales Report';
      columns = [
        { header: 'Order #', key: 'order_number', width: 18 },
        { header: 'Customer', key: 'customer_name', width: 25 },
        { header: 'Date', key: 'order_date', width: 15 },
        { header: 'Grand Total', key: 'grand_total', width: 15 },
        { header: 'Payment Status', key: 'payment_status', width: 15 },
      ];
      [rows] = await pool.query(`
        SELECT so.order_number, c.name AS customer_name, so.order_date, so.grand_total, so.payment_status
        FROM sales_orders so JOIN customers c ON so.customer_id = c.id
      `);
    } else if (type === 'expenses') {
      title = 'Expenses Report';
      columns = [
        { header: 'Title', key: 'title', width: 25 },
        { header: 'Category', key: 'category', width: 18 },
        { header: 'Amount', key: 'amount', width: 15 },
        { header: 'Date', key: 'expense_date', width: 15 },
        { header: 'Method', key: 'payment_method', width: 15 },
      ];
      [rows] = await pool.query('SELECT title, category, amount, expense_date, payment_method FROM expenses');
    } else {
      return res.status(400).json({ success: false, message: 'Invalid report type' });
    }

    await exportToExcel({ title, columns, rows, res, filename: `nexora_${type}_report.xlsx` });
  } catch (err) {
    next(err);
  }
};

exports.getNotifications = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT * FROM notifications
       WHERE user_id = ? OR role_target = ? OR (user_id IS NULL AND role_target IS NULL)
       ORDER BY created_at DESC LIMIT 30`,
      [req.user.id, req.user.role]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.markNotificationRead = async (req, res, next) => {
  try {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (err) {
    next(err);
  }
};

exports.getAuditLogs = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT al.*, u.name AS user_name, u.email AS user_email
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.created_at DESC
      LIMIT 100
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};
