const express = require('express');
const {
  getFinanceSummary,
  getExpenses,
  createExpense,
  getPayments,
  getPayroll,
  createPayroll,
  markPayrollPaid,
} = require('../controllers/financeController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(protect);

// Finance
router.get('/summary', authorizeRoles('Super Admin'), getFinanceSummary);
router.get('/expenses', authorizeRoles('Super Admin'), getExpenses);
router.post('/expenses', authorizeRoles('Super Admin'), createExpense);
router.get('/payments', authorizeRoles('Super Admin'), getPayments);

// Payroll
router.get('/payroll', authorizeRoles('Super Admin', 'HR Manager'), getPayroll);
router.post('/payroll', authorizeRoles('Super Admin', 'HR Manager'), createPayroll);
router.put('/payroll/:id/pay', authorizeRoles('Super Admin', 'HR Manager'), markPayrollPaid);

module.exports = router;
