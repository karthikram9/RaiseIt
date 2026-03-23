import express from 'express';
import { verifyToken, requireRole } from '../middleware/authMiddleware.js';
import { getBranchComplaints, getEscalatedComplaints, takeAction } from '../controllers/hodController.js';

const router = express.Router();

router.get('/complaints', verifyToken, requireRole(['HOD']), getBranchComplaints);
router.get('/complaints/escalated', verifyToken, requireRole(['HOD']), getEscalatedComplaints);
router.post('/complaints/:complaintId/action', verifyToken, requireRole(['HOD']), takeAction);

export default router;
