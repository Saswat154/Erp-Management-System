const { pool } = require('../config/db');
const { logAudit, createNotification } = require('../utils/auditLogger');
const { generateInvoicePDF } = require('../services/invoiceService');
const { sendEmail } = require('../services/emailService');

exports.getSalesOrders = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT so.*, c.name AS customer_name, c.email AS customer_email, i.id AS invoice_id, i.invoice_number
      FROM sales_orders so
      JOIN customers c ON so.customer_id = c.id
      LEFT JOIN invoices i ON i.sales_order_id = so.id
      ORDER BY so.created_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createSalesOrder = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { customer_id, items, discount_amount = 0, tax_rate = 18, paid_amount = 0, notes = '' } = req.body;
    if (!customer_id || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Customer and at least one product item are required' });
    }

    await conn.beginTransaction();

    let subtotal = 0;
    const processedItems = [];

    for (const item of items) {
      const qty = Number(item.quantity);
      if (!item.product_id || qty <= 0) {
        throw new Error('Invalid product or quantity');
      }

      const [prodRows] = await conn.query(
        'SELECT id, name, selling_price, current_stock, min_stock_level FROM products WHERE id = ? FOR UPDATE',
        [item.product_id]
      );
      if (prodRows.length === 0) {
        throw new Error(`Product ID ${item.product_id} not found`);
      }

      const product = prodRows[0];
      if (product.current_stock < qty) {
        throw new Error(`Insufficient stock for ${product.name}. Available: ${product.current_stock}, Requested: ${qty}`);
      }

      const unitPrice = item.unit_price !== undefined ? Number(item.unit_price) : Number(product.selling_price);
      const totalPrice = unitPrice * qty;
      subtotal += totalPrice;

      processedItems.push({
        product_id: product.id,
        product_name: product.name,
        quantity: qty,
        unit_price: unitPrice,
        total_price: totalPrice,
        prev_stock: product.current_stock,
        new_stock: product.current_stock - qty,
        min_stock_level: product.min_stock_level,
      });
    }

    const discount = Number(discount_amount) || 0;
    const taxable = Math.max(0, subtotal - discount);
    const taxAmount = Number(((taxable * Number(tax_rate)) / 100).toFixed(2));
    const grandTotal = Number((taxable + taxAmount).toFixed(2));
    const paid = Number(paid_amount) || 0;
    const paymentStatus = paid >= grandTotal ? 'paid' : paid > 0 ? 'partial' : 'unpaid';

    const [[{ maxId }]] = await conn.query('SELECT COALESCE(MAX(id), 0) AS maxId FROM sales_orders');
    const orderNumber = `SO-${new Date().getFullYear()}-${String(maxId + 1).padStart(4, '0')}`;
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(maxId + 1).padStart(4, '0')}`;

    const [soResult] = await conn.query(
      `INSERT INTO sales_orders (order_number, customer_id, order_date, subtotal, discount_amount, tax_rate, tax_amount, grand_total, paid_amount, order_status, payment_status, notes, created_by)
       VALUES (?, ?, CURDATE(), ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?)`,
      [orderNumber, customer_id, subtotal, discount, tax_rate, taxAmount, grandTotal, paid, paymentStatus, notes, req.user.id]
    );
    const salesOrderId = soResult.insertId;

    for (const pi of processedItems) {
      await conn.query(
        'INSERT INTO sales_items (sales_order_id, product_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)',
        [salesOrderId, pi.product_id, pi.quantity, pi.unit_price, pi.total_price]
      );

      await conn.query('UPDATE products SET current_stock = ? WHERE id = ?', [pi.new_stock, pi.product_id]);

      await conn.query(
        `INSERT INTO stock_movements (product_id, movement_type, quantity, previous_stock, new_stock, reference_type, reference_id, notes, created_by)
         VALUES (?, 'out', ?, ?, ?, 'sale', ?, ?, ?)`,
        [pi.product_id, pi.quantity, pi.prev_stock, pi.new_stock, salesOrderId, `Sales Order ${orderNumber}`, req.user.id]
      );

      if (pi.new_stock <= pi.min_stock_level) {
        await createNotification({
          roleTarget: 'Inventory Manager',
          type: 'low_stock',
          title: `Low Stock Alert: ${pi.product_name}`,
          message: `Stock dropped to ${pi.new_stock} after ${orderNumber}.`,
        });
      }
    }

    const [invResult] = await conn.query(
      `INSERT INTO invoices (invoice_number, sales_order_id, customer_id, invoice_date, due_date, subtotal, discount_amount, tax_amount, grand_total, status)
       VALUES (?, ?, ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 15 DAY), ?, ?, ?, ?, ?)`,
      [invoiceNumber, salesOrderId, customer_id, subtotal, discount, taxAmount, grandTotal, paymentStatus]
    );

    const balanceDue = Math.max(0, grandTotal - paid);
    if (balanceDue > 0) {
      await conn.query('UPDATE customers SET outstanding_balance = outstanding_balance + ? WHERE id = ?', [balanceDue, customer_id]);
    }

    if (paid > 0) {
      const payNum = `PAY-${Date.now()}`;
      await conn.query(
        `INSERT INTO payments (payment_number, payment_type, reference_type, reference_id, amount, payment_date, payment_method, notes, created_by)
         VALUES (?, 'incoming', 'sales_order', ?, ?, CURDATE(), 'bank_transfer', ?, ?)`,
        [payNum, salesOrderId, paid, `Payment for ${orderNumber}`, req.user.id]
      );
    }

    await conn.commit();

    await logAudit({
      userId: req.user.id,
      action: 'CREATE_SALES_ORDER',
      entityType: 'sales_order',
      entityId: salesOrderId,
      details: `Created ${orderNumber} (Total: ${grandTotal})`,
      ipAddress: req.ip,
    });

    await createNotification({
      roleTarget: 'Sales Manager',
      type: 'sale',
      title: `New Sale: ${orderNumber}`,
      message: `Order ${orderNumber} confirmed for total ${grandTotal}.`,
    });

    res.status(201).json({
      success: true,
      message: 'Sales order confirmed and invoice generated',
      id: salesOrderId,
      order_number: orderNumber,
      invoice_id: invResult.insertId,
      invoice_number: invoiceNumber,
    });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

exports.getInvoices = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT i.*, c.name AS customer_name, c.email AS customer_email, so.order_number
      FROM invoices i
      JOIN customers c ON i.customer_id = c.id
      JOIN sales_orders so ON i.sales_order_id = so.id
      ORDER BY i.created_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.downloadInvoicePDF = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [invRows] = await pool.query(
      `SELECT i.*, so.order_number, c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone, c.address AS customer_address, c.gst_number AS customer_gst
       FROM invoices i
       JOIN sales_orders so ON i.sales_order_id = so.id
       JOIN customers c ON i.customer_id = c.id
       WHERE i.id = ?`,
      [id]
    );
    if (invRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    const invoice = invRows[0];
    const [items] = await pool.query(
      `SELECT si.*, p.name AS product_name
       FROM sales_items si
       JOIN products p ON si.product_id = p.id
       WHERE si.sales_order_id = ?`,
      [invoice.sales_order_id]
    );

    generateInvoicePDF({ ...invoice, items }, res);
  } catch (err) {
    next(err);
  }
};

exports.emailInvoice = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [invRows] = await pool.query(
      `SELECT i.*, c.name AS customer_name, c.email AS customer_email
       FROM invoices i
       JOIN customers c ON i.customer_id = c.id
       WHERE i.id = ?`,
      [id]
    );
    if (invRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }
    const inv = invRows[0];
    if (!inv.customer_email) {
      return res.status(400).json({ success: false, message: 'Customer does not have an email address' });
    }

    const result = await sendEmail({
      to: inv.customer_email,
      subject: `Invoice ${inv.invoice_number} from Nexora ERP`,
      html: `<p>Dear ${inv.customer_name},</p><p>Your invoice <strong>${inv.invoice_number}</strong> for amount <strong>${inv.grand_total}</strong> has been generated.</p><p>Status: ${inv.status.toUpperCase()}</p><p>Regards,<br/>Nexora ERP</p>`,
    });

    res.json({ success: true, message: result.sent ? 'Invoice email sent' : 'Email skipped (SMTP not configured in .env)' });
  } catch (err) {
    next(err);
  }
};
