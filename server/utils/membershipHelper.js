import Membership from '../models/Membership.js';

/**
 * Calculate startDate and expiryDate for a new or renewed membership.
 * If the user already has an active membership that hasn't expired yet,
 * renewal extends from the current active expiryDate.
 */
export const calculateMembershipDates = (durationMonths, existingActiveMembership = null) => {
  const now = new Date();
  const baseDate =
    existingActiveMembership && new Date(existingActiveMembership.expiryDate) > now
      ? new Date(existingActiveMembership.expiryDate)
      : now;

  const startDate = new Date(baseDate);
  const expiryDate = new Date(baseDate);
  expiryDate.setMonth(expiryDate.getMonth() + durationMonths);

  return {
    startDate,
    expiryDate,
    isRenewal: Boolean(existingActiveMembership),
  };
};

/**
 * Sync any active memberships whose expiryDate has passed to 'expired'.
 */
export const syncExpiredMemberships = async (userId = null) => {
  const filter = {
    status: 'active',
    expiryDate: { $lte: new Date() },
  };
  if (userId) filter.user = userId;

  await Membership.updateMany(filter, { $set: { status: 'expired' } });
};

/**
 * Activate a membership exactly once for a verified payment.
 * Uses the unique index on Membership.payment to guarantee idempotency.
 */
export const activateMembershipForPayment = async ({ userId, plan, payment }) => {
  const existingForPayment = await Membership.findOne({ payment: payment._id });
  if (existingForPayment) {
    return existingForPayment;
  }

  await syncExpiredMemberships(userId);

  const activeMembership = await Membership.findOne({
    user: userId,
    status: 'active',
    expiryDate: { $gt: new Date() },
  }).sort({ expiryDate: -1 });

  const { startDate, expiryDate, isRenewal } = calculateMembershipDates(
    plan.durationMonths,
    activeMembership
  );

  const membership = await Membership.create({
    user: userId,
    plan: plan._id,
    payment: payment._id,
    startDate,
    expiryDate,
    status: 'active',
    isRenewal,
  });

  payment.membershipActivated = true;
  await payment.save();

  return membership;
};
