import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = 'linkoconcept@gmail.com';
  const password = process.argv[2] || 'LinkoAdmin2026!';
  const passwordHash = await bcrypt.hash(password, 10);

  let user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    let business = await prisma.business.findFirst({ where: { email } });
    if (!business) {
      business = await prisma.business.create({
        data: {
          name: 'LINKOCONCEPT LTD',
          phone: '00000000000',
          email,
          subscriptionStatus: 'ACTIVE',
        },
      });
    }

    user = await prisma.user.create({
      data: {
        email,
        name: 'Linko Admin',
        passwordHash,
        role: 'OWNER',
        isActive: true,
        isPlatformAdmin: true,
        businessId: business.id,
      },
    });

    console.log('? Created platform admin:', user.email, '| business:', business.name);
  } else {
    user = await prisma.user.update({
      where: { email },
      data: { isPlatformAdmin: true, isActive: true, passwordHash },
    });
    console.log('? Updated existing user to platform admin:', user.email);
  }

  console.log('Login email:', email);
  console.log('Temporary password:', password);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
