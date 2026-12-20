import { Router } from 'express';
import { login, register, refresh, logout, me, changePassword } from '../controllers/authController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';

const router = Router();

router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', authenticate, logout);
router.post('/register', authenticate, authorize('admin'), register);
router.get('/me', authenticate, me);
router.put('/password', authenticate, changePassword);

export default router;
