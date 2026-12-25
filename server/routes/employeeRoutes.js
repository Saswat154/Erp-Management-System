const express = require('express');
const { body } = require('express-validator');
const { getEmployees, getEmployeeById, createEmployee, updateEmployee } = require('../controllers/employeeController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('Super Admin', 'HR Manager'));

router.get('/', getEmployees);
router.get('/:id', getEmployeeById);
router.post(
  '/',
  [
    body('first_name').trim().notEmpty().withMessage('First name is required'),
    body('last_name').trim().notEmpty().withMessage('Last name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('designation').trim().notEmpty().withMessage('Designation is required'),
    body('joining_date').notEmpty().withMessage('Joining date is required'),
  ],
  validateRequest,
  createEmployee
);
router.put(
  '/:id',
  [
    body('first_name').trim().notEmpty().withMessage('First name is required'),
    body('last_name').trim().notEmpty().withMessage('Last name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
  ],
  validateRequest,
  updateEmployee
);

module.exports = router;
