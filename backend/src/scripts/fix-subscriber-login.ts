import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = 'j6758155@gmail.com';
  const newPassword = 'LinkoUser2026!';

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error('❌ Subscriber not found:', email);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const now = new Date();

  // Invalidate any existing reset tokens
  await prisma.passwordResetToken.updateMany({
    where: { userId: user.id, usedAt: null },
    data: { usedAt: now },
  });

  const updatedUser = await prisma.user.update({
    where: { email },
    data: {
      passwordHash,
      isActive: true,
      emailVerified: true,
    },
  });

  let extendedUntil: Date | null = null;
  if (user.businessId) {
    const business = await prisma.business.findUnique({ where: { id: user.businessId } });
    if (business) {
      const base = business.subscriptionEndDate && business.subscriptionEndDate > now
        ? new Date(business.subscriptionEndDate)
        : now;
      extendedUntil = new Date(base.getTime() + 7 * 24 * 60 * 60 * 1000);

      await prisma.business.update({
        where: { id: business.id },
        data: {
          subscriptionStatus: 'ACTIVE',
          subscriptionEndDate: extendedUntil,
          suspendedAt: null,
          suspendedBy: null,
          suspensionReason: null,
          suspensionStartedAt: null,
        },
      });

      await prisma.auditLog.create({
        data: {
          businessId: business.id,
          actorEmailSnapshot: 'system@linkoreceipt.com.ng',
          action: 'support.login_recovery',
          entityType: 'User',
          entityId: updatedUser.id,
          reason: 'Invalidated previous temporary password and extended subscription for lost days',
          metadata: {
            extendedDays: 7,
            newTempPasswordSet: true,
          },
          result: 'SUCCESS',
        },
      });
    }
  }

  console.log('✅ Old temp password invalidated');
  console.log('✅ New temp password set for:', email);
  console.log('✅ New password:', newPassword);
  console.log('✅ Subscription extended until:', extendedUntil ? extendedUntil.toISOString() : 'N/A');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());