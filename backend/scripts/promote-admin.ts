import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const email = 'linkoconcept@gmail.com';
  const user = await prisma.user.update({
    where: { email },
    data: { isPlatformAdmin: true },
  });
  console.log('? Platform admin enabled:', user.email, user.isPlatformAdmin);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
