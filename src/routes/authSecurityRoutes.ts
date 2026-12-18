import express from 'express';
import passkeyRoutes from './authSecurity/passkeyRoutes';
import profileRoutes from './authSecurity/profileRoutes';
import twoFactorRoutes from './authSecurity/twoFactorRoutes';

const router = express.Router();
router.use(passkeyRoutes);
router.use(profileRoutes);
router.use(twoFactorRoutes);

export default router;
