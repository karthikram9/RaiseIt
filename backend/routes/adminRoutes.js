import express from 'express';
import { verifyToken, requireRole } from '../middleware/authMiddleware.js';
import { getStaffUsers, createStaffUser, updateStaffUser, deleteStaffUser } from '../controllers/adminController.js';

const router = express.Router();

router.get('/users', verifyToken, requireRole(['Admin']), getStaffUsers);
router.post('/users', verifyToken, requireRole(['Admin']), createStaffUser);
router.put('/users/:id', verifyToken, requireRole(['Admin']), updateStaffUser);
router.delete('/users/:id', verifyToken, requireRole(['Admin']), deleteStaffUser);

export default router;
