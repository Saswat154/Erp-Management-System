const express = require('express');
const { body } = require('express-validator');
const {
  getRoles,
  getUsers,
  createUser,
  updateUser,
  toggleUserStatus,
  resetUserPassword,
} = require('../controllers/userController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('Super Admin'));

router.get('/roles', getRoles);
router.get('/', getUsers);
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role_id').isInt().withMessage('Role is required'),
  ],
  validateRequest,
  createUser
);
router.put(
  '/:id',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('role_id').isInt().withMessage('Role is required'),
  ],
  validateRequest,
  updateUser
);
router.patch('/:id/toggle-status', toggleUserStatus);
router.patch(
  '/:id/reset-password',
  [body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')],
  validateRequest,
  resetUserPassword
);

module.exports = router;
