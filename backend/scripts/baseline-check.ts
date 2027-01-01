import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const businesses = await prisma.business.findMany({
    select: {
      id: true, name: true, email: true, state: true,
      subscriptionStatus: true, subscriptionEndDate: true,
      trialEndsAt: true, createdAt: true,
    },
  });

  const payments = await prisma.subscriptionPayment.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: {
      id: true, businessId: true, reference: true, amount: true,
      currency: true, status: true, plan: true, paidAt: true, createdAt: true,
    },
  });

  console.log('=== BUSINESSES ===');
  console.log(JSON.stringify(businesses, null, 2));
  console.log('\n=== RECENT SUBSCRIPTION PAYMENTS (last 5) ===');
  console.log(JSON.stringify(payments, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
