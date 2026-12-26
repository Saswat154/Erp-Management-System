const express = require('express');
const {
  getEmployees,
  createEmployee,
  updateEmployee,
  getDepartments,
  createDepartment,
  updateDepartment,
  getAttendance,
  markAttendance,
  getLeaves,
  applyLeave,
  reviewLeave,
} = require('../controllers/hrController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('Super Admin', 'HR Manager'));

// Employees
router.get('/employees', getEmployees);
router.post('/employees', createEmployee);
router.put('/employees/:id', updateEmployee);

// Departments
router.get('/departments', getDepartments);
router.post('/departments', createDepartment);
router.put('/departments/:id', updateDepartment);

// Attendance
router.get('/attendance', getAttendance);
router.post('/attendance', markAttendance);

// Leaves
router.get('/leaves', getLeaves);
router.post('/leaves', applyLeave);
router.put('/leaves/:id/review', reviewLeave);

module.exports = router;
