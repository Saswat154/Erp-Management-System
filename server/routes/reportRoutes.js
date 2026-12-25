const express = require('express');
const { getReport, exportReportExcel } = require('../controllers/reportController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/:type', getReport);
router.get('/:type/excel', exportReportExcel);

module.exports = router;
