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
import {
  getAdvancedAnalytics,
  updateUserAccountStatus,
  getUserDetailHistory,
  extendMembership,
  createPlan,
  getCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from '../controllers/adminOpsController.js';
import {
  getRefunds,
  initiateRefund,
  reconcilePayment,
} from '../controllers/refundController.js';
import {
  getAdminTrainers,
  updateTrainer,
  toggleTrainerStatus,
  assignTrainerToMember,
  getAssignedMembers,
  scheduleTrainerAppointment,
} from '../controllers/trainerOpsController.js';
import {
  verifyQrCheckIn,
  manualAttendanceEntry,
  checkOutAttendanceById,
  getAttendanceRecords,
} from '../controllers/attendanceController.js';
import {
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
  getAdminSessions,
  revokeAdminSession,
  revokeAllMySessions,
  getRoles,
  updateRolePermissions,
  assignUserRole,
  getAuditLogs,
} from '../controllers/adminSecurityController.js';
import {
  updateWebsiteContent,
  getAdminNotifications,
  sendAdminNotification,
  triggerExpiryReminders,
  exportAdminReport,
} from '../controllers/cmsAndNotificationController.js';
import {
  protect,
  authorize,
  requirePermission,
  requireDatabase,
} from '../middleware/authMiddleware.js';
import { STAFF_ROLES } from '../utils/rbac.js';

const router = express.Router();

router.use(requireDatabase, protect, authorize(...STAFF_ROLES));

// Analytics
router.get('/analytics', getAdminAnalytics);
router.get('/analytics/advanced', getAdvancedAnalytics);

// Users
router.get('/users', requirePermission('users.read'), getAdminUsers);
router.get('/users/:id/history', requirePermission('users.read'), getUserDetailHistory);
router.patch('/users/:id/toggle-status', requirePermission('users.suspend'), toggleUserStatus);
router.patch('/users/:id/status', requirePermission('users.suspend'), updateUserAccountStatus);

// Memberships & Plans & Coupons
router.get('/memberships', requirePermission('memberships.manage'), getAdminMemberships);
router.post('/memberships/:id/extend', requirePermission('memberships.extend'), extendMembership);
router.post('/plans', requirePermission('memberships.manage'), createPlan);
router.put('/plans/:id', requirePermission('memberships.manage'), updatePlan);
router.get('/coupons', requirePermission('memberships.manage'), getCoupons);
router.post('/coupons', requirePermission('memberships.manage'), createCoupon);
router.put('/coupons/:id', requirePermission('memberships.manage'), updateCoupon);
router.delete('/coupons/:id', requirePermission('memberships.manage'), deleteCoupon);

// Payments, Reconciliation & Refunds
router.get('/payments', requirePermission('payments.read'), getAdminPayments);
router.post('/payments/:id/reconcile', requirePermission('payments.read'), reconcilePayment);
router.post('/payments/:id/refund', requirePermission('payments.refund'), initiateRefund);
router.get('/refunds', requirePermission('payments.read'), getRefunds);

// Trainers
router.get('/trainers', requirePermission('trainers.manage'), getAdminTrainers);
router.post('/trainers', requirePermission('trainers.manage'), createTrainer);
router.put('/trainers/:id', requirePermission('trainers.manage'), updateTrainer);
router.patch('/trainers/:id/toggle', requirePermission('trainers.manage'), toggleTrainerStatus);
router.delete('/trainers/:id', requirePermission('trainers.manage'), deleteTrainer);
router.post('/trainers/:id/assign', requirePermission('trainers.manage'), assignTrainerToMember);
router.get('/trainers/:id/members', requirePermission('trainers.manage'), getAssignedMembers);
router.post('/trainers/:id/appointments', requirePermission('trainers.manage'), scheduleTrainerAppointment);

// Attendance (QR & Manual)
router.get('/attendance', requirePermission('attendance.manage'), getAttendanceRecords);
router.post('/attendance/qr-scan', requirePermission('attendance.manage'), verifyQrCheckIn);
router.post('/attendance/manual', requirePermission('attendance.manage'), manualAttendanceEntry);
router.post('/attendance/:id/checkout', requirePermission('attendance.manage'), checkOutAttendanceById);

// Gallery, CMS & Enquiries
router.post('/gallery', requirePermission('content.manage'), createGalleryItem);
router.delete('/gallery/:id', requirePermission('content.manage'), deleteGalleryItem);
router.put('/content', requirePermission('content.manage'), updateWebsiteContent);
router.get('/enquiries', requirePermission('content.manage'), getAdminEnquiries);
router.patch('/enquiries/:id', requirePermission('content.manage'), updateEnquiryStatus);

// Notifications & Reports
router.get('/notifications', requirePermission('notifications.manage'), getAdminNotifications);
router.post('/notifications', requirePermission('notifications.manage'), sendAdminNotification);
router.post('/notifications/expiry-reminders', requirePermission('notifications.manage'), triggerExpiryReminders);
router.get('/reports/export', requirePermission('reports.export'), exportAdminReport);

// Security, Sessions, Roles & Audit Logs
router.post('/security/2fa/setup', setupTwoFactor);
router.post('/security/2fa/enable', enableTwoFactor);
router.post('/security/2fa/disable', disableTwoFactor);
router.get('/security/sessions', getAdminSessions);
router.delete('/security/sessions/:sessionId', revokeAdminSession);
router.post('/security/sessions/revoke-all', revokeAllMySessions);
router.get('/roles', requirePermission('roles.manage'), getRoles);
router.put('/roles/:name', requirePermission('roles.manage'), updateRolePermissions);
router.patch('/users/:id/role', requirePermission('roles.manage'), assignUserRole);
router.get('/audit-logs', requirePermission('audit.read'), getAuditLogs);

export default router;
