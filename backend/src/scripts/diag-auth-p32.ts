import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const emails = ['linkoconcept@gmail.com', 'j6758155@gmail.com', 'test@linko.com'];

  const users = await prisma.user.findMany({
    where: { email: { in: emails } },
    select: {
      id: true, email: true, name: true, role: true, isActive: true,
      isPlatformAdmin: true, platformRole: true, emailVerified: true,
      businessId: true, lastLoginAt: true, createdAt: true,
      business: { select: { id: true, name: true, state: true, subscriptionStatus: true, subscriptionEndDate: true, suspendedAt: true } }
    }
  });

  console.log('=== USERS ===');
  console.log(JSON.stringify(users, null, 2));

  const sessions = await prisma.session.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10
  }).catch(() => null);
  console.log('\n=== RECENT SESSIONS (if model present) ===');
  console.log(JSON.stringify(sessions, null, 2));

  const audits = await prisma.auditLog.findMany({
    where: { action: { contains: 'login', mode: 'insensitive' } },
    orderBy: { createdAt: 'desc' },
    take: 15
  }).catch(() => []);
  console.log('\n=== LOGIN AUDIT (last 15) ===');
  console.log(JSON.stringify(audits, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());