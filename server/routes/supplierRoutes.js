const express = require('express');
const { body } = require('express-validator');
const { getSuppliers, getSupplierHistory, createSupplier, updateSupplier } = require('../controllers/supplierController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('Super Admin', 'Inventory Manager'));

router.get('/', getSuppliers);
router.get('/:id/history', getSupplierHistory);
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Supplier name is required'),
    body('phone').trim().notEmpty().withMessage('Phone is required'),
  ],
  validateRequest,
  createSupplier
);
router.put(
  '/:id',
  [
    body('name').trim().notEmpty().withMessage('Supplier name is required'),
    body('phone').trim().notEmpty().withMessage('Phone is required'),
  ],
  validateRequest,
  updateSupplier
);

module.exports = router;
