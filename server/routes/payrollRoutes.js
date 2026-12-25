const express = require('express');
const { body } = require('express-validator');
const { getPayroll, createPayroll, markPayrollPaid } = require('../controllers/payrollController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('Super Admin', 'HR Manager'));

router.get('/', getPayroll);
router.post(
  '/',
  [
    body('employee_id').isInt().withMessage('Employee is required'),
    body('pay_month').matches(/^\d{4}-\d{2}$/).withMessage('Pay month must be YYYY-MM'),
    body('basic_salary').isFloat({ min: 0 }).withMessage('Basic salary must be >= 0'),
  ],
  validateRequest,
  createPayroll
);
router.patch('/:id/pay', markPayrollPaid);

module.exports = router;
