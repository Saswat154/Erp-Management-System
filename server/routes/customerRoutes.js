const express = require('express');
const { body } = require('express-validator');
const { getCustomers, getCustomerHistory, createCustomer, updateCustomer } = require('../controllers/customerController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('Super Admin', 'Sales Manager'));

router.get('/', getCustomers);
router.get('/:id/history', getCustomerHistory);
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Customer name is required'),
    body('phone').trim().notEmpty().withMessage('Phone is required'),
  ],
  validateRequest,
  createCustomer
);
router.put(
  '/:id',
  [
    body('name').trim().notEmpty().withMessage('Customer name is required'),
    body('phone').trim().notEmpty().withMessage('Phone is required'),
  ],
  validateRequest,
  updateCustomer
);

module.exports = router;
