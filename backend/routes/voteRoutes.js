import express from 'express';
import { verifyToken, requireRole } from '../middleware/authMiddleware.js';
import { getPendingVotes, castVote } from '../controllers/voteController.js';

const router = express.Router();

router.get('/pending', verifyToken, requireRole(['Student']), getPendingVotes);
router.post('/:complaintId', verifyToken, requireRole(['Student']), castVote);

export default router;
