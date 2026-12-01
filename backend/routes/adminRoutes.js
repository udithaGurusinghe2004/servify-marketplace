import express from 'express';
import {
  getAdminStats,
  getAllUsers,
  toggleUserVerification,
  toggleUserStatus,
  createCategory,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(authorize('admin')); // All admin routes restricted to admin role

router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.patch('/users/:id/verify', toggleUserVerification);
router.patch('/users/:id/status', toggleUserStatus);
router.post('/categories', createCategory);

export default router;
