const PDFDocument = require('pdfkit');

function generateInvoicePDF(invoice, items) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 45, size: 'A4' });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const companyName = process.env.COMPANY_NAME || 'Nexora ERP Technologies Pvt. Ltd.';
    const companyAddress = process.env.COMPANY_ADDRESS || '123 Enterprise Plaza, Bengaluru';
    const companyPhone = process.env.COMPANY_PHONE || '+91 80 4567 8900';
    const companyEmail = process.env.COMPANY_EMAIL || 'billing@nexoraerp.local';
    const companyGst = process.env.COMPANY_GST || '';

    // Header
    doc.fillColor('#0F172A').fontSize(20).font('Helvetica-Bold').text(companyName, 45, 45);
    doc.fontSize(9).font('Helvetica').fillColor('#475569');
    doc.text(companyAddress, 45, 70);
    doc.text(`Phone: ${companyPhone} | Email: ${companyEmail}`, 45, 83);
    if (companyGst) doc.text(`GSTIN: ${companyGst}`, 45, 96);

    // Invoice Title
    doc.fillColor('#4F46E5').fontSize(22).font('Helvetica-Bold').text('INVOICE', 400, 45, { align: 'right' });
    doc.fillColor('#0F172A').fontSize(10).font('Helvetica');
    doc.text(`Invoice #: ${invoice.invoice_number}`, 350, 75, { align: 'right' });
    doc.text(`Order #: ${invoice.order_number}`, 350, 90, { align: 'right' });
    doc.text(`Date: ${new Date(invoice.invoice_date).toLocaleDateString()}`, 350, 105, { align: 'right' });
    doc.text(`Due Date: ${new Date(invoice.due_date).toLocaleDateString()}`, 350, 120, { align: 'right' });
    doc.text(`Status: ${String(invoice.status).toUpperCase()}`, 350, 135, { align: 'right' });

    doc.moveTo(45, 160).lineTo(550, 160).strokeColor('#CBD5E1').stroke();

    // Bill To
    doc.fillColor('#0F172A').fontSize(11).font('Helvetica-Bold').text('Bill To:', 45, 175);
    doc.fontSize(10).font('Helvetica').fillColor('#334155');
    doc.text(invoice.customer_name, 45, 192);
    if (invoice.customer_address) doc.text(invoice.customer_address, 45, 207);
    if (invoice.customer_phone) doc.text(`Phone: ${invoice.customer_phone}`, 45, 222);
    if (invoice.customer_email) doc.text(`Email: ${invoice.customer_email}`, 45, 237);
    if (invoice.customer_gst) doc.text(`GSTIN: ${invoice.customer_gst}`, 45, 252);

    // Table Header
    const tableTop = 285;
    doc.rect(45, tableTop, 505, 24).fill('#1E293B');
    doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold');
    doc.text('#', 52, tableTop + 7);
    doc.text('Product', 75, tableTop + 7);
    doc.text('Qty', 280, tableTop + 7, { width: 45, align: 'right' });
    doc.text('Unit Price', 335, tableTop + 7, { width: 65, align: 'right' });
    doc.text('Discount', 405, tableTop + 7, { width: 60, align: 'right' });
    doc.text('Total', 470, tableTop + 7, { width: 72, align: 'right' });

    let y = tableTop + 30;
    doc.font('Helvetica').fillColor('#0F172A').fontSize(9);

    items.forEach((item, idx) => {
      if (y > 720) {
        doc.addPage();
        y = 50;
      }
      doc.text(String(idx + 1), 52, y);
      doc.text(item.product_name, 75, y, { width: 200 });
      doc.text(String(item.quantity), 280, y, { width: 45, align: 'right' });
      doc.text(Number(item.unit_price).toFixed(2), 335, y, { width: 65, align: 'right' });
      doc.text(Number(item.discount || 0).toFixed(2), 405, y, { width: 60, align: 'right' });
      doc.text(Number(item.total_price).toFixed(2), 470, y, { width: 72, align: 'right' });
      y += 22;
      doc.moveTo(45, y - 5).lineTo(550, y - 5).strokeColor('#E2E8F0').stroke();
    });

    // Totals
    y += 12;
    const labelX = 370;
    const valX = 470;
    doc.fontSize(10).font('Helvetica').fillColor('#334155');
    doc.text('Subtotal:', labelX, y, { width: 90, align: 'right' });
    doc.text(Number(invoice.subtotal).toFixed(2), valX, y, { width: 72, align: 'right' });

    y += 18;
    doc.text('Discount:', labelX, y, { width: 90, align: 'right' });
    doc.text(`-${Number(invoice.discount_amount || 0).toFixed(2)}`, valX, y, { width: 72, align: 'right' });

    y += 18;
    doc.text(`Tax (${Number(invoice.tax_rate || 0)}%):`, labelX, y, { width: 90, align: 'right' });
    doc.text(Number(invoice.tax_amount || 0).toFixed(2), valX, y, { width: 72, align: 'right' });

    y += 22;
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#0F172A');
    doc.text('Grand Total:', labelX, y, { width: 90, align: 'right' });
    doc.text(Number(invoice.grand_total).toFixed(2), valX, y, { width: 72, align: 'right' });

    doc.fontSize(9).font('Helvetica').fillColor('#64748B')
      .text('Thank you for your business with Nexora ERP.', 45, 760, { align: 'center', width: 505 });

    doc.end();
  });
}

module.exports = { generateInvoicePDF };
