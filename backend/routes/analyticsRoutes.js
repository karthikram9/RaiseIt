import express from 'express';
import { verifyToken, requireRole } from '../middleware/authMiddleware.js';
import { getOverview, getMonthly, getByCategory, getByHod, getEscalationRate, exportCsv } from '../controllers/analyticsController.js';

const router = express.Router();

router.use(verifyToken, requireRole(['Principal', 'Admin']));

router.get('/overview', getOverview);
router.get('/monthly', getMonthly);
router.get('/by-category', getByCategory);
router.get('/by-hod', getByHod);
router.get('/escalation-rate', getEscalationRate);
router.get('/export', exportCsv);

export default router;
