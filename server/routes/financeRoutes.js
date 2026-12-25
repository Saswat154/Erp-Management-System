const express = require('express');
const { body } = require('express-validator');
const { getFinanceSummary, getExpenses, createExpense, getPayments } = require('../controllers/financeController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('Super Admin'));

router.get('/summary', getFinanceSummary);
router.get('/expenses', getExpenses);
router.post(
  '/expenses',
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
    body('expense_date').notEmpty().withMessage('Expense date is required'),
  ],
  validateRequest,
  createExpense
);
router.get('/payments', getPayments);

module.exports = router;
