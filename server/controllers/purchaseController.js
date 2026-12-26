const { pool } = require('../config/db');
const { logAudit, createNotification } = require('../utils/auditLogger');

exports.getPurchaseOrders = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT po.*, s.name AS supplier_name
      FROM purchase_orders po
      JOIN suppliers s ON po.supplier_id = s.id
      ORDER BY po.created_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createPurchaseOrder = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { supplier_id, items, tax_rate = 18, expected_date = null, notes = '' } = req.body;
    if (!supplier_id || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Supplier and at least one item are required' });
    }

    await conn.beginTransaction();

    let subtotal = 0;
    const processedItems = items.map((item) => {
      const qty = Number(item.quantity);
      const unitPrice = Number(item.unit_price);
      const total = qty * unitPrice;
      subtotal += total;
      return { product_id: item.product_id, quantity: qty, unit_price: unitPrice, total_price: total };
    });

    const taxAmount = Number(((subtotal * Number(tax_rate)) / 100).toFixed(2));
    const grandTotal = Number((subtotal + taxAmount).toFixed(2));

    const [[{ maxId }]] = await conn.query('SELECT COALESCE(MAX(id), 0) AS maxId FROM purchase_orders');
    const poNumber = `PO-${new Date().getFullYear()}-${String(maxId + 1).padStart(4, '0')}`;

    const [poResult] = await conn.query(
      `INSERT INTO purchase_orders (po_number, supplier_id, order_date, expected_date, subtotal, tax_rate, tax_amount, grand_total, status, payment_status, notes, created_by)
       VALUES (?, ?, CURDATE(), ?, ?, ?, ?, ?, 'ordered', 'unpaid', ?, ?)`,
      [poNumber, supplier_id, expected_date, subtotal, tax_rate, taxAmount, grandTotal, notes, req.user.id]
    );
    const poId = poResult.insertId;

    for (const item of processedItems) {
      await conn.query(
        'INSERT INTO purchase_items (purchase_order_id, product_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)',
        [poId, item.product_id, item.quantity, item.unit_price, item.total_price]
      );
    }

    await conn.query('UPDATE suppliers SET outstanding_balance = outstanding_balance + ? WHERE id = ?', [grandTotal, supplier_id]);

    await conn.commit();

    await createNotification({
      roleTarget: 'Inventory Manager',
      type: 'purchase',
      title: `New Purchase Order: ${poNumber}`,
      message: `Purchase order ${poNumber} created for ${grandTotal}.`,
    });

    res.status(201).json({ success: true, message: 'Purchase order created', id: poId, po_number: poNumber });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.receivePurchaseOrder = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    await conn.beginTransaction();

    const [poRows] = await conn.query('SELECT * FROM purchase_orders WHERE id = ? FOR UPDATE', [id]);
    if (poRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Purchase order not found' });
    }
    const po = poRows[0];
    if (po.status === 'received') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Purchase order already received' });
    }

    const [items] = await conn.query('SELECT * FROM purchase_items WHERE purchase_order_id = ?', [id]);
    for (const item of items) {
      const [prodRows] = await conn.query('SELECT current_stock FROM products WHERE id = ? FOR UPDATE', [item.product_id]);
      const prevStock = prodRows[0].current_stock;
      const newStock = prevStock + item.quantity;

      await conn.query('UPDATE products SET current_stock = ? WHERE id = ?', [newStock, item.product_id]);
      await conn.query(
        `INSERT INTO stock_movements (product_id, movement_type, quantity, previous_stock, new_stock, reference_type, reference_id, notes, created_by)
         VALUES (?, 'in', ?, ?, ?, 'purchase', ?, ?, ?)`,
        [item.product_id, item.quantity, prevStock, newStock, id, `Received ${po.po_number}`, req.user.id]
      );
    }

    await conn.query('UPDATE purchase_orders SET status = "received" WHERE id = ?', [id]);
    await conn.commit();

    await logAudit({
      userId: req.user.id,
      action: 'RECEIVE_PURCHASE_ORDER',
      entityType: 'purchase_order',
      entityId: Number(id),
      details: `Received ${po.po_number} and updated stock`,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Purchase order received and stock updated' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};
