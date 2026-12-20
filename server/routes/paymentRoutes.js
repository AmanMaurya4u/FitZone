import express from 'express';
import {
  createOrder,
  verifyPayment,
  markPaymentFailed,
  downloadReceipt,
} from '../controllers/paymentController.js';
import { protect, requireDatabase } from '../middleware/authMiddleware.js';
import { paymentOrderLimiter } from '../middleware/rateLimitMiddleware.js';

const router = express.Router();

router.use(requireDatabase, protect);

router.post('/create-order', paymentOrderLimiter, createOrder);
router.post('/verify', verifyPayment);
router.post('/failed', markPaymentFailed);
router.get('/:id/receipt', downloadReceipt);

export default router;
