const { pool } = require('../config/db');
const { createNotification } = require('../utils/auditLogger');

// --- CATEGORIES ---
exports.getCategories = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY name ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Category name is required' });
    const [result] = await pool.query('INSERT INTO categories (name, description) VALUES (?, ?)', [name, description || null]);
    res.status(201).json({ success: true, message: 'Category created', id: result.insertId });
  } catch (err) {
    next(err);
  }
};

// --- PRODUCTS ---
exports.getProducts = async (req, res, next) => {
  try {
    const { search = '', category_id = '', low_stock = '' } = req.query;
    let sql = `
      SELECT p.*, c.name AS category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      sql += ' AND (p.name LIKE ? OR p.sku LIKE ? OR p.product_code LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (category_id) {
      sql += ' AND p.category_id = ?';
      params.push(category_id);
    }
    if (low_stock === 'true' || low_stock === '1') {
      sql += ' AND p.current_stock <= p.min_stock_level';
    }

    sql += ' ORDER BY p.created_at DESC';
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createProduct = async (req, res, next) => {
  try {
    const { name, sku, product_code, category_id, description, purchase_price, selling_price, current_stock, min_stock_level, unit } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Product name is required' });

    const [[{ maxId }]] = await pool.query('SELECT COALESCE(MAX(id), 0) AS maxId FROM products');
    const finalSku = sku || `SKU-${String(maxId + 1).padStart(5, '0')}`;
    const finalCode = product_code || `PRD-${String(maxId + 1).padStart(4, '0')}`;

    const [result] = await pool.query(
      `INSERT INTO products (sku, product_code, name, category_id, description, purchase_price, selling_price, current_stock, min_stock_level, unit)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [finalSku, finalCode, name, category_id || null, description || null, purchase_price || 0, selling_price || 0, current_stock || 0, min_stock_level || 10, unit || 'pcs']
    );

    res.status(201).json({ success: true, message: 'Product created', id: result.insertId, sku: finalSku });
  } catch (err) {
    next(err);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, category_id, description, purchase_price, selling_price, min_stock_level, unit, is_active } = req.body;
    await pool.query(
      `UPDATE products SET name = ?, category_id = ?, description = ?, purchase_price = ?, selling_price = ?, min_stock_level = ?, unit = ?, is_active = ?
       WHERE id = ?`,
      [name, category_id || null, description || null, purchase_price || 0, selling_price || 0, min_stock_level || 10, unit || 'pcs', is_active !== undefined ? (is_active ? 1 : 0) : 1, id]
    );
    res.json({ success: true, message: 'Product updated' });
  } catch (err) {
    next(err);
  }
};

exports.adjustStock = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { movement_type, quantity, notes } = req.body;
    const qty = Number(quantity);

    if (!['in', 'out', 'adjustment'].includes(movement_type) || !qty || qty <= 0) {
      return res.status(400).json({ success: false, message: 'Valid movement_type and positive quantity required' });
    }

    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT id, name, current_stock, min_stock_level FROM products WHERE id = ? FOR UPDATE', [id]);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const product = rows[0];
    const prevStock = product.current_stock;
    let newStock = prevStock;

    if (movement_type === 'in') newStock = prevStock + qty;
    else if (movement_type === 'out') newStock = prevStock - qty;
    else newStock = qty; // adjustment sets absolute or delta; here absolute

    if (newStock < 0) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Stock cannot become negative' });
    }

    await conn.query('UPDATE products SET current_stock = ? WHERE id = ?', [newStock, id]);
    await conn.query(
      `INSERT INTO stock_movements (product_id, movement_type, quantity, previous_stock, new_stock, reference_type, notes, created_by)
       VALUES (?, ?, ?, ?, ?, 'manual', ?, ?)`,
      [id, movement_type, qty, prevStock, newStock, notes || 'Manual stock adjustment', req.user.id]
    );

    await conn.commit();

    if (newStock <= product.min_stock_level) {
      await createNotification({
        roleTarget: 'Inventory Manager',
        type: 'low_stock',
        title: `Low Stock Alert: ${product.name}`,
        message: `Current stock (${newStock}) is at or below minimum level (${product.min_stock_level}).`,
      });
    }

    res.json({ success: true, message: 'Stock updated', previous_stock: prevStock, new_stock: newStock });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.getStockMovements = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT sm.*, p.name AS product_name, p.sku, u.name AS created_by_name
      FROM stock_movements sm
      JOIN products p ON sm.product_id = p.id
      LEFT JOIN users u ON sm.created_by = u.id
      ORDER BY sm.created_at DESC
      LIMIT 200
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};
