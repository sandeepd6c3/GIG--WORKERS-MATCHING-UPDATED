import express from 'express';
import { 
  getDashboardStats, 
  getAllUsers, 
  getAllWorkers, 
  getAllBookings, 
  getPendingVerifications, getAllReviews, getAllPayments
} from '../controllers/adminController.js';
import { getVerificationDocument,moderateVerification } from '../controllers/verificationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOnly } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.get('/reviews',protect,adminOnly,getAllReviews);
router.get('/payments',protect,adminOnly,getAllPayments);
router.get('/stats', protect, adminOnly, getDashboardStats);
router.get('/users', protect, adminOnly, getAllUsers);
router.get('/workers', protect, adminOnly, getAllWorkers);
router.get('/bookings', protect, adminOnly, getAllBookings);
router.get('/verifications', protect, adminOnly, getPendingVerifications);
router.patch('/verifications/:id', protect, adminOnly, moderateVerification);

router.get('/verifications/:id/documents/:kind',protect,adminOnly,getVerificationDocument);
export default router;
