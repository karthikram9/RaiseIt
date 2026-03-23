import express from 'express';
import { verifyToken, requireRole } from '../middleware/authMiddleware.js';
import { createComplaint, trackComplaint, upload } from '../controllers/complaintController.js';

const router = express.Router();

// Allow Students and Anonymous sessions
router.post('/', verifyToken, requireRole(['Student', 'Anonymous']), upload.array('proofs', 3), createComplaint);

// Public route for tracking via unique UUID token 
router.get('/track/:token', trackComplaint);

export default router;
