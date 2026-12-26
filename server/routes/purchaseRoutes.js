const express = require('express');
const {
  getPurchaseOrders,
  createPurchaseOrder,
  receivePurchaseOrder,
} = require('../controllers/purchaseController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(protect, authorizeRoles('Super Admin', 'Inventory Manager'));

router.get('/', getPurchaseOrders);
router.post('/', createPurchaseOrder);
router.put('/:id/receive', receivePurchaseOrder);

module.exports = router;
