const express = require('express');
const { body } = require('express-validator');
const { getDepartments, getDepartmentEmployees, createDepartment, updateDepartment } = require('../controllers/departmentController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('Super Admin', 'HR Manager'));

router.get('/', getDepartments);
router.get('/:id/employees', getDepartmentEmployees);
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Department name is required'),
    body('code').trim().notEmpty().withMessage('Department code is required'),
  ],
  validateRequest,
  createDepartment
);
router.put(
  '/:id',
  [
    body('name').trim().notEmpty().withMessage('Department name is required'),
    body('code').trim().notEmpty().withMessage('Department code is required'),
  ],
  validateRequest,
  updateDepartment
);

module.exports = router;
