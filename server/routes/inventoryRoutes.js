const express = require('express');
const { body } = require('express-validator');
const {
  getCategories,
  createCategory,
  getProducts,
  createProduct,
  updateProduct,
  adjustStock,
  getStockMovements,
} = require('../controllers/inventoryController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

router.use(authenticate);

// Sales Manager can view inventory; Super Admin & Inventory Manager can manage
router.get('/categories', authorizeRoles('Super Admin', 'Inventory Manager', 'Sales Manager'), getCategories);
router.post(
  '/categories',
  authorizeRoles('Super Admin', 'Inventory Manager'),
  [body('name').trim().notEmpty().withMessage('Category name is required')],
  validateRequest,
  createCategory
);

router.get('/products', authorizeRoles('Super Admin', 'Inventory Manager', 'Sales Manager'), getProducts);
router.post(
  '/products',
  authorizeRoles('Super Admin', 'Inventory Manager'),
  [body('name').trim().notEmpty().withMessage('Product name is required')],
  validateRequest,
  createProduct
);
router.put(
  '/products/:id',
  authorizeRoles('Super Admin', 'Inventory Manager'),
  [body('name').trim().notEmpty().withMessage('Product name is required')],
  validateRequest,
  updateProduct
);
router.post(
  '/products/:id/adjust',
  authorizeRoles('Super Admin', 'Inventory Manager'),
  [
    body('movement_type').isIn(['in', 'out', 'adjustment']).withMessage('Invalid movement type'),
    body('quantity').isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer'),
  ],
  validateRequest,
  adjustStock
);

router.get('/movements', authorizeRoles('Super Admin', 'Inventory Manager'), getStockMovements);

module.exports = router;
