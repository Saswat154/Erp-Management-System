const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { generateCode } = require('../utils/codeGenerator');

const getCategories = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM categories WHERE is_active = TRUE ORDER BY name ASC');
  res.json({ success: true, data: rows });
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  const [result] = await pool.query('INSERT INTO categories (name, description) VALUES (?, ?)', [name, description || null]);
  res.status(201).json({ success: true, message: 'Category created.', id: result.insertId });
});

const getProducts = asyncHandler(async (req, res) => {
  const { search = '', category_id = '', low_stock = '' } = req.query;
  let sql = `
    SELECT p.*, c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.is_active = TRUE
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
  if (low_stock === 'true') {
    sql += ' AND p.current_stock <= p.min_stock_level';
  }

  sql += ' ORDER BY p.created_at DESC';
  const [rows] = await pool.query(sql, params);
  res.json({ success: true, data: rows });
});

const createProduct = asyncHandler(async (req, res) => {
  const { name, description, category_id, purchase_price, selling_price, current_stock, min_stock_level, unit } = req.body;
  const sku = req.body.sku || (await generateCode('products', 'sku', 'SKU', 4));
  const product_code = req.body.product_code || (await generateCode('products', 'product_code', 'PRD', 4));

  const [result] = await pool.query(
    `INSERT INTO products (sku, product_code, name, description, category_id, purchase_price, selling_price, current_stock, min_stock_level, unit)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [sku, product_code, name, description || null, category_id || null, purchase_price || 0, selling_price || 0, current_stock || 0, min_stock_level || 10, unit || 'pcs']
  );

  if (Number(current_stock) > 0) {
    await pool.query(
      `INSERT INTO stock_movements (product_id, movement_type, quantity, previous_stock, new_stock, reference_type, notes, created_by)
       VALUES (?, 'in', ?, 0, ?, 'manual', 'Initial stock', ?)`,
      [result.insertId, current_stock, current_stock, req.user.id]
    );
  }

  res.status(201).json({ success: true, message: 'Product created successfully.', id: result.insertId });
});

const updateProduct = asyncHandler(async (req, res) => {
  const { name, description, category_id, purchase_price, selling_price, min_stock_level, unit } = req.body;
  await pool.query(
    `UPDATE products SET name = ?, description = ?, category_id = ?, purchase_price = ?, selling_price = ?, min_stock_level = ?, unit = ? WHERE id = ?`,
    [name, description || null, category_id || null, purchase_price, selling_price, min_stock_level, unit || 'pcs', req.params.id]
  );
  res.json({ success: true, message: 'Product updated successfully.' });
});

const adjustStock = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { movement_type, quantity, notes } = req.body;
  const qty = Number(quantity);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT name, current_stock, min_stock_level FROM products WHERE id = ? FOR UPDATE', [id]);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const product = rows[0];
    const prevStock = product.current_stock;
    let newStock = prevStock;

    if (movement_type === 'in') {
      newStock = prevStock + qty;
    } else if (movement_type === 'out') {
      if (prevStock < qty) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: 'Insufficient stock. Stock cannot be negative.' });
      }
      newStock = prevStock - qty;
    } else {
      newStock = qty;
    }

    await conn.query('UPDATE products SET current_stock = ? WHERE id = ?', [newStock, id]);
    await conn.query(
      `INSERT INTO stock_movements (product_id, movement_type, quantity, previous_stock, new_stock, reference_type, notes, created_by)
       VALUES (?, ?, ?, ?, ?, 'manual', ?, ?)`,
      [id, movement_type, qty, prevStock, newStock, notes || 'Manual stock adjustment', req.user.id]
    );

    if (newStock <= product.min_stock_level) {
      await conn.query(
        `INSERT INTO notifications (target_role, type, title, message)
         VALUES ('Inventory Manager', 'low_stock', ?, ?)`,
        [`Low Stock: ${product.name}`, `Stock is ${newStock} (minimum: ${product.min_stock_level}).`]
      );
    }

    await conn.commit();
    res.json({ success: true, message: 'Stock adjusted successfully.', new_stock: newStock });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

const getStockMovements = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT sm.*, p.name AS product_name, p.sku, u.name AS created_by_name
    FROM stock_movements sm
    JOIN products p ON sm.product_id = p.id
    LEFT JOIN users u ON sm.created_by = u.id
    ORDER BY sm.created_at DESC
    LIMIT 100
  `);
  res.json({ success: true, data: rows });
});

module.exports = {
  getCategories,
  createCategory,
  getProducts,
  createProduct,
  updateProduct,
  adjustStock,
  getStockMovements,
};
