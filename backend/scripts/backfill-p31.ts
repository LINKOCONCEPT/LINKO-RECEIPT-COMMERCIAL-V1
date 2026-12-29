import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const admins = await prisma.user.updateMany({
    where: { isPlatformAdmin: true },
    data: { platformRole: 'PLATFORM_OWNER' },
  });
  console.log('? Backfilled platformRole=PLATFORM_OWNER for', admins.count, 'user(s)');

  const list = await prisma.user.findMany({
    where: { platformRole: { in: ['PLATFORM_OWNER', 'PLATFORM_SUPPORT'] } },
    select: { email: true, role: true, platformRole: true, isPlatformAdmin: true },
  });
  console.log('Platform admins:', list);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
