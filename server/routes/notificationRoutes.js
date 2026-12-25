const express = require('express');
const { getNotifications, markAsRead, markAllAsRead, getAuditLogs } = require('../controllers/notificationController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', getNotifications);
router.patch('/:id/read', markAsRead);
router.patch('/read-all', markAllAsRead);
router.get('/audit-logs', authorizeRoles('Super Admin'), getAuditLogs);

module.exports = router;
