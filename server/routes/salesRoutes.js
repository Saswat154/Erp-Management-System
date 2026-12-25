const express = require('express');
const { body } = require('express-validator');
const {
  getSalesOrders,
  getSalesOrderById,
  createSalesOrder,
  getInvoices,
  downloadInvoicePDF,
  emailInvoice,
} = require('../controllers/salesController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('Super Admin', 'Sales Manager'));

router.get('/orders', getSalesOrders);
router.get('/orders/:id', getSalesOrderById);
router.post(
  '/orders',
  [
    body('customer_id').isInt().withMessage('Customer is required'),
    body('order_date').notEmpty().withMessage('Order date is required'),
    body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  ],
  validateRequest,
  createSalesOrder
);

router.get('/invoices', getInvoices);
router.get('/invoices/:id/pdf', downloadInvoicePDF);
router.post('/invoices/:id/email', emailInvoice);

module.exports = router;
