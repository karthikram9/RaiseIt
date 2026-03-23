import express from 'express';
import { register, login, createAnonymousSession } from '../controllers/authController.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/anonymous', createAnonymousSession);

export default router;
