import express from 'express';
import {
  getProviders,
  getProviderById,
  getTopRatedProviders,
  toggleAvailability,
} from '../controllers/providerController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/top-rated', getTopRatedProviders);
router.get('/', getProviders);
router.get('/:id', getProviderById);
router.patch('/toggle-availability', protect, authorize('provider'), toggleAvailability);

export default router;
