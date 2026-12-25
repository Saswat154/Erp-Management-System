const express = require('express');
const { body } = require('express-validator');
const { getLeaves, applyLeave, updateLeaveStatus } = require('../controllers/leaveController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('Super Admin', 'HR Manager'));

router.get('/', getLeaves);
router.post(
  '/',
  [
    body('employee_id').isInt().withMessage('Employee is required'),
    body('leave_type').isIn(['casual', 'sick', 'earned', 'unpaid', 'maternity']).withMessage('Invalid leave type'),
    body('start_date').notEmpty().withMessage('Start date is required'),
    body('end_date').notEmpty().withMessage('End date is required'),
    body('reason').trim().notEmpty().withMessage('Reason is required'),
  ],
  validateRequest,
  applyLeave
);
router.patch(
  '/:id/status',
  [body('status').isIn(['approved', 'rejected']).withMessage('Status must be approved or rejected')],
  validateRequest,
  updateLeaveStatus
);

module.exports = router;
