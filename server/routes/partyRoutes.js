const express = require('express');
const {
  getCustomers,
  createCustomer,
  updateCustomer,
  getSuppliers,
  createSupplier,
  updateSupplier,
} = require('../controllers/partyController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(protect);

router.get('/customers', authorizeRoles('Super Admin', 'Sales Manager'), getCustomers);
router.post('/customers', authorizeRoles('Super Admin', 'Sales Manager'), createCustomer);
router.put('/customers/:id', authorizeRoles('Super Admin', 'Sales Manager'), updateCustomer);

router.get('/suppliers', authorizeRoles('Super Admin', 'Inventory Manager'), getSuppliers);
router.post('/suppliers', authorizeRoles('Super Admin', 'Inventory Manager'), createSupplier);
router.put('/suppliers/:id', authorizeRoles('Super Admin', 'Inventory Manager'), updateSupplier);

module.exports = router;
