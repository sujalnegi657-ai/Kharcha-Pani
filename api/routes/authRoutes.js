import { Router } from 'express';
import { getMe } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.get('/me', requireAuth, asyncHandler(getMe));

export default router;
