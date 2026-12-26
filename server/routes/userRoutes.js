const express = require('express');
const {
  getRoles,
  getUsers,
  createUser,
  updateUser,
  resetUserPassword,
  deactivateUser,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('Super Admin'));

router.get('/roles', getRoles);
router.get('/', getUsers);
router.post('/', createUser);
router.put('/:id', updateUser);
router.put('/:id/reset-password', resetUserPassword);
router.delete('/:id', deactivateUser);

module.exports = router;
