const express = require('express');
const {
  getSalesOrders,
  createSalesOrder,
  getInvoices,
  downloadInvoicePDF,
  emailInvoice,
} = require('../controllers/salesController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(protect, authorizeRoles('Super Admin', 'Sales Manager'));

router.get('/orders', getSalesOrders);
router.post('/orders', createSalesOrder);
router.get('/invoices', getInvoices);
router.get('/invoices/:id/pdf', downloadInvoicePDF);
router.post('/invoices/:id/email', emailInvoice);

module.exports = router;
