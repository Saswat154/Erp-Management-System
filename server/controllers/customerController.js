const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { generateCode } = require('../utils/codeGenerator');

const getCustomers = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;
  let sql = 'SELECT * FROM customers WHERE is_active = TRUE';
  const params = [];
  if (search) {
    sql += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ? OR customer_code LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }
  sql += ' ORDER BY created_at DESC';
  const [rows] = await pool.query(sql, params);
  res.json({ success: true, data: rows });
});

const getCustomerHistory = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, order_number, order_date, grand_total, paid_amount, status, payment_status FROM sales_orders WHERE customer_id = ? ORDER BY order_date DESC',
    [req.params.id]
  );
  res.json({ success: true, data: rows });
});

const createCustomer = asyncHandler(async (req, res) => {
  const { name, email, phone, address, gst_number } = req.body;
  const customer_code = await generateCode('customers', 'customer_code', 'CUST', 4);
  const [result] = await pool.query(
    'INSERT INTO customers (customer_code, name, email, phone, address, gst_number) VALUES (?, ?, ?, ?, ?, ?)',
    [customer_code, name, email || null, phone, address || null, gst_number || null]
  );
  res.status(201).json({ success: true, message: 'Customer created successfully.', id: result.insertId });
});

const updateCustomer = asyncHandler(async (req, res) => {
  const { name, email, phone, address, gst_number } = req.body;
  await pool.query(
    'UPDATE customers SET name = ?, email = ?, phone = ?, address = ?, gst_number = ? WHERE id = ?',
    [name, email || null, phone, address || null, gst_number || null, req.params.id]
  );
  res.json({ success: true, message: 'Customer updated successfully.' });
});

module.exports = { getCustomers, getCustomerHistory, createCustomer, updateCustomer };
