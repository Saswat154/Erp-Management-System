const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { generateCode } = require('../utils/codeGenerator');
const { logAudit } = require('../utils/auditLogger');
const { generateInvoicePDF } = require('../services/invoiceService');
const { sendEmail } = require('../services/emailService');

const getSalesOrders = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT so.*, c.name AS customer_name, c.email AS customer_email,
           i.id AS invoice_id, i.invoice_number
    FROM sales_orders so
    JOIN customers c ON so.customer_id = c.id
    LEFT JOIN invoices i ON i.sales_order_id = so.id
    ORDER BY so.created_at DESC
  `);
  res.json({ success: true, data: rows });
});

const getSalesOrderById = asyncHandler(async (req, res) => {
  const [orders] = await pool.query(
    `SELECT so.*, c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone, c.address AS customer_address, c.gst_number AS customer_gst,
            i.id AS invoice_id, i.invoice_number, i.due_date
     FROM sales_orders so
     JOIN customers c ON so.customer_id = c.id
     LEFT JOIN invoices i ON i.sales_order_id = so.id
     WHERE so.id = ?`,
    [req.params.id]
  );
  if (orders.length === 0) {
    return res.status(404).json({ success: false, message: 'Sales order not found.' });
  }
  const [items] = await pool.query(
    `SELECT si.*, p.name AS product_name, p.sku
     FROM sales_items si
     JOIN products p ON si.product_id = p.id
     WHERE si.sales_order_id = ?`,
    [req.params.id]
  );
  res.json({ success: true, data: { ...orders[0], items } });
});

const createSalesOrder = asyncHandler(async (req, res) => {
  const { customer_id, order_date, items, discount_amount = 0, tax_rate = 18, paid_amount = 0, notes } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: 'At least one product item is required.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let subtotal = 0;
    const processedItems = [];

    for (const item of items) {
      const [prodRows] = await conn.query(
        'SELECT id, name, selling_price, current_stock, min_stock_level FROM products WHERE id = ? FOR UPDATE',
        [item.product_id]
      );
      if (prodRows.length === 0) {
        throw Object.assign(new Error(`Product ID ${item.product_id} not found.`), { statusCode: 404 });
      }
      const product = prodRows[0];
      const qty = Number(item.quantity);
      if (qty <= 0) {
        throw Object.assign(new Error(`Invalid quantity for ${product.name}.`), { statusCode: 400 });
      }
      if (product.current_stock < qty) {
        throw Object.assign(
          new Error(`Insufficient stock for ${product.name}. Available: ${product.current_stock}, Requested: ${qty}`),
          { statusCode: 400 }
        );
      }

      const unitPrice = Number(item.unit_price ?? product.selling_price);
      const itemDiscount = Number(item.discount || 0);
      const totalPrice = qty * unitPrice - itemDiscount;
      subtotal += totalPrice;

      processedItems.push({ product, qty, unitPrice, itemDiscount, totalPrice });
    }

    const orderDiscount = Number(discount_amount || 0);
    const taxableAmount = Math.max(0, subtotal - orderDiscount);
    const taxAmount = (taxableAmount * Number(tax_rate)) / 100;
    const grandTotal = taxableAmount + taxAmount;
    const paid = Math.min(Number(paid_amount || 0), grandTotal);
    const paymentStatus = paid >= grandTotal ? 'paid' : paid > 0 ? 'partial' : 'unpaid';

    const orderNumber = await generateCode('sales_orders', 'order_number', 'SO', 4);
    const invoiceNumber = await generateCode('invoices', 'invoice_number', 'INV', 4);

    const [soResult] = await conn.query(
      `INSERT INTO sales_orders (order_number, customer_id, order_date, subtotal, discount_amount, tax_rate, tax_amount, grand_total, paid_amount, status, payment_status, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?)`,
      [orderNumber, customer_id, order_date, subtotal, orderDiscount, tax_rate, taxAmount, grandTotal, paid, paymentStatus, notes || null, req.user.id]
    );
    const salesOrderId = soResult.insertId;

    for (const pi of processedItems) {
      await conn.query(
        `INSERT INTO sales_items (sales_order_id, product_id, quantity, unit_price, discount, total_price)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [salesOrderId, pi.product.id, pi.qty, pi.unitPrice, pi.itemDiscount, pi.totalPrice]
      );

      const newStock = pi.product.current_stock - pi.qty;
      await conn.query('UPDATE products SET current_stock = ? WHERE id = ?', [newStock, pi.product.id]);

      await conn.query(
        `INSERT INTO stock_movements (product_id, movement_type, quantity, previous_stock, new_stock, reference_type, reference_id, notes, created_by)
         VALUES (?, 'out', ?, ?, ?, 'sale', ?, ?, ?)`,
        [pi.product.id, pi.qty, pi.product.current_stock, newStock, salesOrderId, `Sales Order ${orderNumber}`, req.user.id]
      );

      if (newStock <= pi.product.min_stock_level) {
        await conn.query(
          `INSERT INTO notifications (target_role, type, title, message)
           VALUES ('Inventory Manager', 'low_stock', ?, ?)`,
          [`Low Stock: ${pi.product.name}`, `Stock dropped to ${newStock} (min: ${pi.product.min_stock_level}).`]
        );
      }
    }

    // Create Invoice
    const dueDate = new Date(order_date);
    dueDate.setDate(dueDate.getDate() + 15);
    const [invResult] = await conn.query(
      `INSERT INTO invoices (invoice_number, sales_order_id, customer_id, invoice_date, due_date, grand_total, paid_amount, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [invoiceNumber, salesOrderId, customer_id, order_date, dueDate.toISOString().slice(0, 10), grandTotal, paid, paymentStatus]
    );

    const unpaidBalance = grandTotal - paid;
    if (unpaidBalance > 0) {
      await conn.query('UPDATE customers SET outstanding_balance = outstanding_balance + ? WHERE id = ?', [
        unpaidBalance,
        customer_id,
      ]);
    }

    if (paid > 0) {
      await conn.query(
        `INSERT INTO payments (payment_type, reference_type, reference_id, amount, payment_date, payment_method, transaction_ref, notes, created_by)
         VALUES ('incoming', 'sales_order', ?, ?, ?, 'bank_transfer', ?, ?, ?)`,
        [salesOrderId, paid, order_date, `PAY-${orderNumber}`, `Payment for ${orderNumber}`, req.user.id]
      );
    }

    await conn.query(
      `INSERT INTO notifications (target_role, type, title, message)
       VALUES ('Sales Manager', 'sale', ?, ?)`,
      [`New Sale ${orderNumber}`, `Order ${orderNumber} created for ${grandTotal.toFixed(2)}.`]
    );

    await conn.commit();

    await logAudit({
      userId: req.user.id,
      action: 'CREATE_SALES_ORDER',
      entityType: 'sales_order',
      entityId: salesOrderId,
      details: `Created sales order ${orderNumber} (Total: ${grandTotal.toFixed(2)})`,
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Sales order and invoice created successfully.',
      id: salesOrderId,
      order_number: orderNumber,
      invoice_id: invResult.insertId,
      invoice_number: invoiceNumber,
    });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

const getInvoices = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT i.*, so.order_number, c.name AS customer_name, c.email AS customer_email
    FROM invoices i
    JOIN sales_orders so ON i.sales_order_id = so.id
    JOIN customers c ON i.customer_id = c.id
    ORDER BY i.created_at DESC
  `);
  res.json({ success: true, data: rows });
});

const downloadInvoicePDF = asyncHandler(async (req, res) => {
  const [invRows] = await pool.query(
    `SELECT i.*, so.order_number, so.subtotal, so.discount_amount, so.tax_rate, so.tax_amount,
            c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone, c.address AS customer_address, c.gst_number AS customer_gst
     FROM invoices i
     JOIN sales_orders so ON i.sales_order_id = so.id
     JOIN customers c ON i.customer_id = c.id
     WHERE i.id = ?`,
    [req.params.id]
  );

  if (invRows.length === 0) {
    return res.status(404).json({ success: false, message: 'Invoice not found.' });
  }

  const invoice = invRows[0];
  const [items] = await pool.query(
    `SELECT si.*, p.name AS product_name
     FROM sales_items si
     JOIN products p ON si.product_id = p.id
     WHERE si.sales_order_id = ?`,
    [invoice.sales_order_id]
  );

  const pdfBuffer = await generateInvoicePDF(invoice, items);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=${invoice.invoice_number}.pdf`);
  res.send(pdfBuffer);
});

const emailInvoice = asyncHandler(async (req, res) => {
  const [invRows] = await pool.query(
    `SELECT i.*, so.order_number, so.subtotal, so.discount_amount, so.tax_rate, so.tax_amount,
            c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone, c.address AS customer_address, c.gst_number AS customer_gst
     FROM invoices i
     JOIN sales_orders so ON i.sales_order_id = so.id
     JOIN customers c ON i.customer_id = c.id
     WHERE i.id = ?`,
    [req.params.id]
  );
  if (invRows.length === 0) {
    return res.status(404).json({ success: false, message: 'Invoice not found.' });
  }
  const invoice = invRows[0];
  if (!invoice.customer_email) {
    return res.status(400).json({ success: false, message: 'Customer does not have an email address.' });
  }

  const [items] = await pool.query(
    `SELECT si.*, p.name AS product_name FROM sales_items si JOIN products p ON si.product_id = p.id WHERE si.sales_order_id = ?`,
    [invoice.sales_order_id]
  );

  const pdfBuffer = await generateInvoicePDF(invoice, items);
  const result = await sendEmail({
    to: invoice.customer_email,
    subject: `Invoice ${invoice.invoice_number} from Nexora ERP`,
    html: `<p>Dear ${invoice.customer_name},</p><p>Please find attached your invoice <strong>${invoice.invoice_number}</strong> for <strong>${Number(invoice.grand_total).toFixed(2)}</strong>.</p><p>Thank you for your business!</p>`,
    attachments: [{ filename: `${invoice.invoice_number}.pdf`, content: pdfBuffer }],
  });

  res.json({ success: true, message: result.sent ? 'Invoice emailed successfully.' : 'Email skipped (SMTP not configured in .env).', ...result });
});

module.exports = { getSalesOrders, getSalesOrderById, createSalesOrder, getInvoices, downloadInvoicePDF, emailInvoice };
