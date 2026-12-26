const express = require('express');
const {
  getDashboardStats,
  exportReportExcel,
  getNotifications,
  markNotificationRead,
  getAuditLogs,
} = require('../controllers/systemController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(protect);

router.get('/dashboard', getDashboardStats);
router.get('/reports/export/:type', exportReportExcel);
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markNotificationRead);
router.get('/audit-logs', authorizeRoles('Super Admin'), getAuditLogs);

module.exports = router;
