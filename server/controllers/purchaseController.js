const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { generateCode } = require('../utils/codeGenerator');
const { logAudit } = require('../utils/auditLogger');

const getPurchaseOrders = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT po.*, s.name AS supplier_name
    FROM purchase_orders po
    JOIN suppliers s ON po.supplier_id = s.id
    ORDER BY po.created_at DESC
  `);
  res.json({ success: true, data: rows });
});

const createPurchaseOrder = asyncHandler(async (req, res) => {
  const { supplier_id, order_date, expected_date, items, tax_rate = 18, notes } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: 'At least one item is required.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let subtotal = 0;
    const processedItems = items.map((item) => {
      const qty = Number(item.quantity);
      const unitPrice = Number(item.unit_price);
      const totalPrice = qty * unitPrice;
      subtotal += totalPrice;
      return { product_id: item.product_id, qty, unitPrice, totalPrice };
    });

    const taxAmount = (subtotal * Number(tax_rate)) / 100;
    const grandTotal = subtotal + taxAmount;
    const poNumber = await generateCode('purchase_orders', 'po_number', 'PO', 4);

    const [poResult] = await conn.query(
      `INSERT INTO purchase_orders (po_number, supplier_id, order_date, expected_date, subtotal, tax_rate, tax_amount, grand_total, status, payment_status, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ordered', 'unpaid', ?, ?)`,
      [poNumber, supplier_id, order_date, expected_date || null, subtotal, tax_rate, taxAmount, grandTotal, notes || null, req.user.id]
    );
    const poId = poResult.insertId;

    for (const pi of processedItems) {
      await conn.query(
        'INSERT INTO purchase_items (purchase_order_id, product_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)',
        [poId, pi.product_id, pi.qty, pi.unitPrice, pi.totalPrice]
      );
    }

    await conn.query(
      `INSERT INTO notifications (target_role, type, title, message)
       VALUES ('Inventory Manager', 'purchase', ?, ?)`,
      [`New Purchase Order ${poNumber}`, `PO ${poNumber} created for ${grandTotal.toFixed(2)}.`]
    );

    await conn.commit();
    res.status(201).json({ success: true, message: 'Purchase order created.', id: poId, po_number: poNumber });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

const receivePurchaseOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [poRows] = await conn.query('SELECT * FROM purchase_orders WHERE id = ? FOR UPDATE', [id]);
    if (poRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Purchase order not found.' });
    }

    const po = poRows[0];
    if (po.status === 'received') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Purchase order is already marked as received.' });
    }

    const [items] = await conn.query('SELECT * FROM purchase_items WHERE purchase_order_id = ?', [id]);
    for (const item of items) {
      const [prodRows] = await conn.query('SELECT current_stock FROM products WHERE id = ? FOR UPDATE', [item.product_id]);
      if (prodRows.length > 0) {
        const prevStock = prodRows[0].current_stock;
        const newStock = prevStock + item.quantity;
        await conn.query('UPDATE products SET current_stock = ? WHERE id = ?', [newStock, item.product_id]);
        await conn.query(
          `INSERT INTO stock_movements (product_id, movement_type, quantity, previous_stock, new_stock, reference_type, reference_id, notes, created_by)
           VALUES (?, 'in', ?, ?, ?, 'purchase', ?, ?, ?)`,
          [item.product_id, item.quantity, prevStock, newStock, id, `Received PO ${po.po_number}`, req.user.id]
        );
      }
    }

    await conn.query("UPDATE purchase_orders SET status = 'received' WHERE id = ?", [id]);
    await conn.query('UPDATE suppliers SET outstanding_balance = outstanding_balance + ? WHERE id = ?', [
      po.grand_total - po.paid_amount,
      po.supplier_id,
    ]);

    await conn.commit();

    await logAudit({
      userId: req.user.id,
      action: 'RECEIVE_PURCHASE_ORDER',
      entityType: 'purchase_order',
      entityId: Number(id),
      details: `Received PO ${po.po_number} and updated inventory`,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Purchase order received and stock updated.' });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

module.exports = { getPurchaseOrders, createPurchaseOrder, receivePurchaseOrder };
