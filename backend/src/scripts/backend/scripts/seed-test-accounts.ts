import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function ensure(
  email: string,
  businessName: string,
  patch: any,
  extra: any = {}
) {
  const passwordHash = await bcrypt.hash('TestPass2027!', 10);
  let biz = await prisma.business.findFirst({ where: { email } });
  if (!biz) {
    biz = await prisma.business.create({
      data: {
        name: businessName,
        phone: '08000000000',
        email,
        subscriptionStatus: 'ACTIVE',
      },
    });
  }
  await prisma.business.update({ where: { id: biz.id }, data: patch });

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        name: businessName,
        passwordHash,
        role: 'OWNER',
        isActive: true,
        businessId: biz.id,
        ...extra,
      },
    });
  } else {
    user = await prisma.user.update({
      where: { email },
      data: { passwordHash, isActive: true, businessId: biz.id, ...extra },
    });
  }
  return { biz, user };
}

async function main() {
  const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const past = new Date(Date.now() - 24 * 60 * 60 * 1000);

  await ensure('active@test.linko', 'Active Biz', {
    subscriptionStatus: 'ACTIVE',
    subscriptionEndDate: future,
    suspendedAt: null,
    suspensionReason: null,
    suspensionStartedAt: null,
  });

  await ensure('unpaid@test.linko', 'Unpaid Biz', {
    subscriptionStatus: 'EXPIRED',
    subscriptionEndDate: past,
    suspendedAt: null,
  });

  await ensure('expired@test.linko', 'Expired Biz', {
    subscriptionStatus: 'ACTIVE',
    subscriptionEndDate: past,
    suspendedAt: null,
  });

  await ensure('suspended@test.linko', 'Suspended Biz', {
    subscriptionStatus: 'ACTIVE',
    subscriptionEndDate: future,
    suspendedAt: new Date(),
    suspensionReason: 'test suspend',
    suspensionStartedAt: new Date(),
  });

  await ensure('quota@test.linko', 'Quota Biz', {
    subscriptionStatus: 'ACTIVE',
    subscriptionEndDate: future,
    suspendedAt: null,
  });

  console.log('✅ Test accounts created with password TestPass2027!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());