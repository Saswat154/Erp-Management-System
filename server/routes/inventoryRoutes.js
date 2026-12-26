const express = require('express');
const {
  getCategories,
  createCategory,
  getProducts,
  createProduct,
  updateProduct,
  adjustStock,
  getStockMovements,
} = require('../controllers/inventoryController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

// Sales Manager can view inventory; Super Admin & Inventory Manager can manage
router.get('/categories', authorizeRoles('Super Admin', 'Inventory Manager', 'Sales Manager'), getCategories);
router.post('/categories', authorizeRoles('Super Admin', 'Inventory Manager'), createCategory);

router.get('/products', authorizeRoles('Super Admin', 'Inventory Manager', 'Sales Manager'), getProducts);
router.post('/products', authorizeRoles('Super Admin', 'Inventory Manager'), createProduct);
router.put('/products/:id', authorizeRoles('Super Admin', 'Inventory Manager'), updateProduct);
router.post('/products/:id/adjust-stock', authorizeRoles('Super Admin', 'Inventory Manager'), adjustStock);

router.get('/stock-movements', authorizeRoles('Super Admin', 'Inventory Manager'), getStockMovements);

module.exports = router;
