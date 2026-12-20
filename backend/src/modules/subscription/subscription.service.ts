import { prisma } from '../../lib/prisma.js';

export const getOrCreatePlatformConfig = async () => {
  let config = await prisma.platformConfig.findUnique({ where: { id: 'GLOBAL' } });
  if (!config) {
    config = await prisma.platformConfig.create({
      data: { id: 'GLOBAL', maxSubscribers: 5, isRegistrationOpen: true, monthlyPriceNgn: 1670 }
    });
  }
  return config;
};

export const getSubscriptionState = async (businessId: string) => {
  const business = await prisma.business.findUnique({ where: { id: businessId } });
  if (!business) throw new Error('Business not found');

  const now = new Date();
  const end = business.subscriptionEndDate || business.trialEndsAt;
  const warningWindowMs = 3 * 24 * 60 * 60 * 1000;
  const graceWindowMs = 3 * 24 * 60 * 60 * 1000;

  if (!end) {
    return {
      status: 'READ_ONLY',
      readOnly: true,
      isGracePeriod: false,
      daysLeft: 0,
      warning: 'No active subscription.',
      subscriptionEndDate: null
    };
  }

  const diffMs = end.getTime() - now.getTime();
  const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));

  if (business.subscriptionStatus === 'ACTIVE' && diffMs >= 0) {
    return {
      status: 'ACTIVE',
      readOnly: false,
      isGracePeriod: false,
      daysLeft,
      warning: diffMs <= warningWindowMs ? `Your subscription expires in ${daysLeft} day(s). Please renew.` : null,
      subscriptionEndDate: end
    };
  }

  // Expired: check 3-day grace period
  const expiredForMs = now.getTime() - end.getTime();
  if (expiredForMs <= graceWindowMs && business.subscriptionStatus !== 'READ_ONLY') {
    const graceDaysLeft = Math.max(1, Math.ceil((graceWindowMs - expiredForMs) / (24 * 60 * 60 * 1000)));
    return {
      status: 'GRACE_PERIOD',
      readOnly: false,
      isGracePeriod: true,
      daysLeft: 0,
      graceDaysLeft,
      warning: `Subscription expired. You have ${graceDaysLeft} day(s) grace period before Read-Only lock.`,
      subscriptionEndDate: end
    };
  }

  if (business.subscriptionStatus !== 'READ_ONLY') {
    await prisma.business.update({
      where: { id: businessId },
      data: { subscriptionStatus: 'READ_ONLY' }
    });
  }

  return {
    status: 'READ_ONLY',
    readOnly: true,
    isGracePeriod: false,
    daysLeft: 0,
    warning: 'Account is in Read-Only mode. Renew subscription to create or edit receipts.',
    subscriptionEndDate: end
  };
};

export const assertCanWriteReceipts = async (businessId: string) => {
  const state = await getSubscriptionState(businessId);
  if (state.readOnly) {
    const err: any = new Error('Subscription expired. Account is in Read-Only mode. Renew to create or edit receipts.');
    err.status = 403;
    err.code = 'READ_ONLY';
    throw err;
  }
  return state;
};
