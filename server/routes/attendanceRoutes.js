const express = require('express');
const { body } = require('express-validator');
const { getAttendance, markAttendance, getAttendanceSummary } = require('../controllers/attendanceController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('Super Admin', 'HR Manager'));

router.get('/', getAttendance);
router.get('/summary', getAttendanceSummary);
router.post(
  '/',
  [
    body('employee_id').isInt().withMessage('Employee is required'),
    body('attendance_date').notEmpty().withMessage('Date is required'),
    body('status').isIn(['present', 'absent', 'late', 'half_day']).withMessage('Invalid status'),
  ],
  validateRequest,
  markAttendance
);

module.exports = router;
