export type SubscriptionSummary = {
  isReadOnly: boolean;
  isSuspended: boolean;
  isTrial: boolean;
  isTrialExpired: boolean;
  daysRemaining: number;
  hoursRemaining: number;
  label: string;
};

export function summarizeSubscription(input: {
  subscriptionStatus?: string | null;
  subscriptionEndDate?: string | Date | null;
  trialEndsAt?: string | Date | null;
  suspendedAt?: string | Date | null;
} | null | undefined): SubscriptionSummary {
  const now = Date.now();
  const end = input?.subscriptionEndDate ? new Date(input.subscriptionEndDate).getTime() : null;
  const trial = input?.trialEndsAt ? new Date(input.trialEndsAt).getTime() : null;

  const isSuspended = !!input?.suspendedAt;
  const expiredByDate = end !== null && end <= now;
  const inactiveStatus = input?.subscriptionStatus && input.subscriptionStatus !== 'ACTIVE';
  const isReadOnly = isSuspended || expiredByDate || !!inactiveStatus;

  const isTrial = trial !== null && trial > now && !isReadOnly;
  const isTrialExpired = trial !== null && trial <= now && !isReadOnly ? false : false;

  let ms = 0;
  if (end) ms = Math.max(0, end - now);
  const daysRemaining = Math.floor(ms / (24 * 60 * 60 * 1000));
  const hoursRemaining = Math.floor((ms % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));

  let label = '';
  if (isSuspended) label = 'Subscription suspended';
  else if (isReadOnly) label = 'Read-Only mode — renew to create new receipts';
  else if (isTrial) label = `${daysRemaining}d & ${hoursRemaining}hr trial remaining`;
  else label = `${daysRemaining}d & ${hoursRemaining}hr remaining`;

  return { isReadOnly, isSuspended, isTrial, isTrialExpired, daysRemaining, hoursRemaining, label };
}
