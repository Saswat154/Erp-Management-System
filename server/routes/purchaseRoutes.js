const express = require('express');
const { body } = require('express-validator');
const { getPurchaseOrders, createPurchaseOrder, receivePurchaseOrder } = require('../controllers/purchaseController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('Super Admin', 'Inventory Manager'));

router.get('/', getPurchaseOrders);
router.post(
  '/',
  [
    body('supplier_id').isInt().withMessage('Supplier is required'),
    body('order_date').notEmpty().withMessage('Order date is required'),
    body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  ],
  validateRequest,
  createPurchaseOrder
);
router.patch('/:id/receive', receivePurchaseOrder);

module.exports = router;
