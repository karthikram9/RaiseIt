import express from 'express';
import { verifyToken, requireRole } from '../middleware/authMiddleware.js';
import { getAllComplaints, takeAction, unlockIdentity } from '../controllers/principalController.js';

const router = express.Router();

router.get('/complaints', verifyToken, requireRole(['Principal']), getAllComplaints);
router.post('/complaints/:complaintId/action', verifyToken, requireRole(['Principal']), takeAction);
router.post('/complaints/:complaintId/unlock', verifyToken, requireRole(['Principal']), unlockIdentity);

export default router;
