import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    take: 25,
    select: {
      id: true, email: true, name: true, role: true,
      isActive: true, businessId: true, createdAt: true, passwordHash: true
    }
  });

  console.log('=== USERS ===');
  for (const u of users) {
    console.log(JSON.stringify({
      id: u.id, email: u.email, name: u.name, role: u.role,
      isActive: u.isActive, businessId: u.businessId,
      hasPassword: !!u.passwordHash, createdAt: u.createdAt
    }));
  }

  const businesses = await prisma.business.findMany({
    orderBy: { createdAt: 'desc' },
    take: 25,
    select: { id: true, name: true, email: true, phone: true, subscriptionStatus: true, subscriptionEndDate: true }
  });

  console.log('\n=== BUSINESSES ===');
  for (const b of businesses) console.log(JSON.stringify(b));
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
