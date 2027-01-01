import type { Business } from '@prisma/client';

export type Bucket = 'active' | 'inactive' | 'pending_activation';

export const SUBSCRIPTION_STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Active',
  EXPIRED: 'Expired',
  READ_ONLY: 'Read-only',
  NONE: 'Never subscribed',
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  SUCCESSFUL: 'Successful',
  PENDING: 'Pending',
  FAILED: 'Failed',
  REFUNDED: 'Refunded',
};

/** Business-level subscription bucket (matches backend platform.controller logic). */
export function bucketOf(
  b: Pick<Business, 'subscriptionStatus' | 'subscriptionEndDate'>,
): Bucket {
  const now = Date.now();
  const end = b.subscriptionEndDate ? new Date(b.subscriptionEndDate).getTime() : null;
  const expiredByDate = end !== null && end < now;

  if (b.subscriptionStatus === 'ACTIVE' && !expiredByDate) return 'active';
  if (b.subscriptionStatus === 'EXPIRED' || b.subscriptionStatus === 'READ_ONLY' || expiredByDate) {
    return 'inactive';
  }
  return 'active';
}

export function isPendingActivation(b: {
  subscriptionStatus: string;
  subscriptionEndDate: Date | null;
  latestPaymentStatus?: string | null;
}): boolean {
  // A SUCCESSFUL payment exists but subscription is not active → reconciliation
  if (b.latestPaymentStatus !== 'SUCCESSFUL') return false;
  return bucketOf(b as Business) !== 'active';
}