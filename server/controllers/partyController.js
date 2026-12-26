const { pool } = require('../config/db');

// --- CUSTOMERS ---
exports.getCustomers = async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    let sql = 'SELECT * FROM customers WHERE 1=1';
    const params = [];
    if (search) {
      sql += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ? OR customer_code LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY created_at DESC';
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createCustomer = async (req, res, next) => {
  try {
    const { name, email, phone, address, gst_number } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Customer name is required' });

    const [[{ maxId }]] = await pool.query('SELECT COALESCE(MAX(id), 0) AS maxId FROM customers');
    const customer_code = `CUST-${String(maxId + 1).padStart(4, '0')}`;

    const [result] = await pool.query(
      'INSERT INTO customers (customer_code, name, email, phone, address, gst_number) VALUES (?, ?, ?, ?, ?, ?)',
      [customer_code, name, email || null, phone || null, address || null, gst_number || null]
    );
    res.status(201).json({ success: true, message: 'Customer created', id: result.insertId, customer_code });
  } catch (err) {
    next(err);
  }
};

exports.updateCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, phone, address, gst_number, is_active } = req.body;
    await pool.query(
      'UPDATE customers SET name = ?, email = ?, phone = ?, address = ?, gst_number = ?, is_active = ? WHERE id = ?',
      [name, email || null, phone || null, address || null, gst_number || null, is_active !== undefined ? (is_active ? 1 : 0) : 1, id]
    );
    res.json({ success: true, message: 'Customer updated' });
  } catch (err) {
    next(err);
  }
};

// --- SUPPLIERS ---
exports.getSuppliers = async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    let sql = 'SELECT * FROM suppliers WHERE 1=1';
    const params = [];
    if (search) {
      sql += ' AND (name LIKE ? OR contact_person LIKE ? OR email LIKE ? OR supplier_code LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY created_at DESC';
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createSupplier = async (req, res, next) => {
  try {
    const { name, contact_person, email, phone, address, gst_number } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Supplier name is required' });

    const [[{ maxId }]] = await pool.query('SELECT COALESCE(MAX(id), 0) AS maxId FROM suppliers');
    const supplier_code = `SUP-${String(maxId + 1).padStart(4, '0')}`;

    const [result] = await pool.query(
      'INSERT INTO suppliers (supplier_code, name, contact_person, email, phone, address, gst_number) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [supplier_code, name, contact_person || null, email || null, phone || null, address || null, gst_number || null]
    );
    res.status(201).json({ success: true, message: 'Supplier created', id: result.insertId, supplier_code });
  } catch (err) {
    next(err);
  }
};

exports.updateSupplier = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, contact_person, email, phone, address, gst_number, is_active } = req.body;
    await pool.query(
      'UPDATE suppliers SET name = ?, contact_person = ?, email = ?, phone = ?, address = ?, gst_number = ?, is_active = ? WHERE id = ?',
      [name, contact_person || null, email || null, phone || null, address || null, gst_number || null, is_active !== undefined ? (is_active ? 1 : 0) : 1, id]
    );
    res.json({ success: true, message: 'Supplier updated' });
  } catch (err) {
    next(err);
  }
};
