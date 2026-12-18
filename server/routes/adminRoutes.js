import express from 'express';
import {
  getAdminAnalytics,
  getAdminUsers,
  toggleUserStatus,
  getAdminMemberships,
  getAdminPayments,
  updatePlan,
  createTrainer,
  deleteTrainer,
  createGalleryItem,
  deleteGalleryItem,
  getAdminEnquiries,
  updateEnquiryStatus,
} from '../controllers/adminController.js';
import { protect, authorize, requireDatabase } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(requireDatabase, protect, authorize('admin'));

router.get('/analytics', getAdminAnalytics);
router.get('/users', getAdminUsers);
router.patch('/users/:id/toggle-status', toggleUserStatus);
router.get('/memberships', getAdminMemberships);
router.get('/payments', getAdminPayments);
router.put('/plans/:id', updatePlan);

router.post('/trainers', createTrainer);
router.delete('/trainers/:id', deleteTrainer);

router.post('/gallery', createGalleryItem);
router.delete('/gallery/:id', deleteGalleryItem);

router.get('/enquiries', getAdminEnquiries);
router.patch('/enquiries/:id', updateEnquiryStatus);

export default router;
