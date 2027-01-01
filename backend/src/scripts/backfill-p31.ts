import { PrismaClient, PlatformRole } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const res = await prisma.user.updateMany({
    where: { isPlatformAdmin: true },
    data: { platformRole: PlatformRole.PLATFORM_OWNER },
  });
  console.log('✅ Backfilled platformRole=PLATFORM_OWNER for', res.count, 'user(s)');

  const list = await prisma.user.findMany({
    where: {
      OR: [
        { platformRole: { in: [PlatformRole.PLATFORM_OWNER, PlatformRole.PLATFORM_SUPPORT] } },
        { isPlatformAdmin: true },
      ],
    },
    select: {
      email: true,
      role: true,
      platformRole: true,
      isPlatformAdmin: true,
      businessId: true,
    },
  });
  console.log('Platform admins:');
  console.table(list);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
