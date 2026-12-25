const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { generateExcelBuffer } = require('../services/excelService');

async function fetchReportData(type, { startDate, endDate }) {
  const dateFilter = (col) => (startDate && endDate ? ` WHERE ${col} BETWEEN ? AND ?` : '');
  const dateParams = startDate && endDate ? [startDate, endDate] : [];

  switch (type) {
    case 'employees': {
      const [rows] = await pool.query(
        `SELECT e.employee_code, CONCAT(e.first_name, ' ', e.last_name) AS name, e.email, d.name AS department, e.designation, e.joining_date, e.basic_salary, e.status
         FROM employees e LEFT JOIN departments d ON e.department_id = d.id ORDER BY e.first_name`
      );
      return {
        columns: [
          { header: 'Code', key: 'employee_code', width: 15 },
          { header: 'Name', key: 'name', width: 25 },
          { header: 'Email', key: 'email', width: 28 },
          { header: 'Department', key: 'department', width: 20 },
          { header: 'Designation', key: 'designation', width: 22 },
          { header: 'Joining Date', key: 'joining_date', width: 15 },
          { header: 'Basic Salary', key: 'basic_salary', width: 15 },
          { header: 'Status', key: 'status', width: 12 },
        ],
        rows,
      };
    }
    case 'inventory':
    case 'low-stock': {
      const where = type === 'low-stock' ? 'WHERE p.is_active = TRUE AND p.current_stock <= p.min_stock_level' : 'WHERE p.is_active = TRUE';
      const [rows] = await pool.query(
        `SELECT p.sku, p.name, c.name AS category, p.purchase_price, p.selling_price, p.current_stock, p.min_stock_level, p.unit
         FROM products p LEFT JOIN categories c ON p.category_id = c.id ${where} ORDER BY p.name`
      );
      return {
        columns: [
          { header: 'SKU', key: 'sku', width: 16 },
          { header: 'Product', key: 'name', width: 28 },
          { header: 'Category', key: 'category', width: 18 },
          { header: 'Purchase Price', key: 'purchase_price', width: 15 },
          { header: 'Selling Price', key: 'selling_price', width: 15 },
          { header: 'Stock', key: 'current_stock', width: 12 },
          { header: 'Min Level', key: 'min_stock_level', width: 12 },
        ],
        rows,
      };
    }
    case 'sales': {
      const [rows] = await pool.query(
        `SELECT so.order_number, c.name AS customer, so.order_date, so.subtotal, so.discount_amount, so.tax_amount, so.grand_total, so.status, so.payment_status
         FROM sales_orders so JOIN customers c ON so.customer_id = c.id ${dateFilter('so.order_date')} ORDER BY so.order_date DESC`,
        dateParams
      );
      return {
        columns: [
          { header: 'Order #', key: 'order_number', width: 15 },
          { header: 'Customer', key: 'customer', width: 25 },
          { header: 'Date', key: 'order_date', width: 14 },
          { header: 'Subtotal', key: 'subtotal', width: 14 },
          { header: 'Discount', key: 'discount_amount', width: 12 },
          { header: 'Tax', key: 'tax_amount', width: 12 },
          { header: 'Grand Total', key: 'grand_total', width: 15 },
          { header: 'Payment', key: 'payment_status', width: 12 },
        ],
        rows,
      };
    }
    case 'purchases': {
      const [rows] = await pool.query(
        `SELECT po.po_number, s.name AS supplier, po.order_date, po.subtotal, po.tax_amount, po.grand_total, po.status, po.payment_status
         FROM purchase_orders po JOIN suppliers s ON po.supplier_id = s.id ${dateFilter('po.order_date')} ORDER BY po.order_date DESC`,
        dateParams
      );
      return {
        columns: [
          { header: 'PO #', key: 'po_number', width: 15 },
          { header: 'Supplier', key: 'supplier', width: 25 },
          { header: 'Date', key: 'order_date', width: 14 },
          { header: 'Subtotal', key: 'subtotal', width: 14 },
          { header: 'Tax', key: 'tax_amount', width: 12 },
          { header: 'Grand Total', key: 'grand_total', width: 15 },
          { header: 'Status', key: 'status', width: 12 },
        ],
        rows,
      };
    }
    case 'expenses': {
      const [rows] = await pool.query(
        `SELECT title, category, amount, expense_date, payment_method, reference_no FROM expenses ${dateFilter('expense_date')} ORDER BY expense_date DESC`,
        dateParams
      );
      return {
        columns: [
          { header: 'Title', key: 'title', width: 28 },
          { header: 'Category', key: 'category', width: 18 },
          { header: 'Amount', key: 'amount', width: 15 },
          { header: 'Date', key: 'expense_date', width: 14 },
          { header: 'Method', key: 'payment_method', width: 15 },
          { header: 'Reference', key: 'reference_no', width: 18 },
        ],
        rows,
      };
    }
    case 'payroll': {
      const [rows] = await pool.query(
        `SELECT e.employee_code, CONCAT(e.first_name, ' ', e.last_name) AS employee, s.pay_month, s.basic_salary, s.allowances, s.deductions, s.net_salary, s.payment_status
         FROM salaries s JOIN employees e ON s.employee_id = e.id ORDER BY s.pay_month DESC`
      );
      return {
        columns: [
          { header: 'Code', key: 'employee_code', width: 14 },
          { header: 'Employee', key: 'employee', width: 25 },
          { header: 'Month', key: 'pay_month', width: 12 },
          { header: 'Basic', key: 'basic_salary', width: 14 },
          { header: 'Allowances', key: 'allowances', width: 14 },
          { header: 'Deductions', key: 'deductions', width: 14 },
          { header: 'Net Salary', key: 'net_salary', width: 15 },
          { header: 'Status', key: 'payment_status', width: 12 },
        ],
        rows,
      };
    }
    default:
      throw Object.assign(new Error('Unsupported report type'), { statusCode: 400 });
  }
}

const getReport = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const { startDate, endDate } = req.query;
  const data = await fetchReportData(type, { startDate, endDate });
  res.json({ success: true, data: data.rows, columns: data.columns });
});

const exportReportExcel = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const { startDate, endDate } = req.query;
  const { columns, rows } = await fetchReportData(type, { startDate, endDate });

  const buffer = await generateExcelBuffer(`${type.toUpperCase()} Report`, columns, rows);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=nexora-${type}-report.xlsx`);
  res.send(buffer);
});

module.exports = { getReport, exportReportExcel };
