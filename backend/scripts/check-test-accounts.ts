import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
(async () => {
  const rows = await p.business.findMany({
    where: { email: { endsWith: '@test.linko' } },
    select: { email: true, subscriptionStatus: true, subscriptionEndDate: true, suspendedAt: true },
  });
  console.table(rows);
  await p.$disconnect();
})();
