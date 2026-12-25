const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { generateCode } = require('../utils/codeGenerator');

const getSuppliers = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;
  let sql = 'SELECT * FROM suppliers WHERE is_active = TRUE';
  const params = [];
  if (search) {
    sql += ' AND (name LIKE ? OR contact_person LIKE ? OR email LIKE ? OR supplier_code LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }
  sql += ' ORDER BY created_at DESC';
  const [rows] = await pool.query(sql, params);
  res.json({ success: true, data: rows });
});

const getSupplierHistory = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, po_number, order_date, grand_total, paid_amount, status, payment_status FROM purchase_orders WHERE supplier_id = ? ORDER BY order_date DESC',
    [req.params.id]
  );
  res.json({ success: true, data: rows });
});

const createSupplier = asyncHandler(async (req, res) => {
  const { name, contact_person, email, phone, address, gst_number } = req.body;
  const supplier_code = await generateCode('suppliers', 'supplier_code', 'SUPP', 4);
  const [result] = await pool.query(
    'INSERT INTO suppliers (supplier_code, name, contact_person, email, phone, address, gst_number) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [supplier_code, name, contact_person || null, email || null, phone, address || null, gst_number || null]
  );
  res.status(201).json({ success: true, message: 'Supplier created successfully.', id: result.insertId });
});

const updateSupplier = asyncHandler(async (req, res) => {
  const { name, contact_person, email, phone, address, gst_number } = req.body;
  await pool.query(
    'UPDATE suppliers SET name = ?, contact_person = ?, email = ?, phone = ?, address = ?, gst_number = ? WHERE id = ?',
    [name, contact_person || null, email || null, phone, address || null, gst_number || null, req.params.id]
  );
  res.json({ success: true, message: 'Supplier updated successfully.' });
});

module.exports = { getSuppliers, getSupplierHistory, createSupplier, updateSupplier };
