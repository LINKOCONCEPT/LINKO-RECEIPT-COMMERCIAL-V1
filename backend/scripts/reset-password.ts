import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2];
  const newPassword = process.argv[3] || 'TempPass1234';
  if (!email) {
    console.error('Usage: npx tsx scripts/reset-password.ts email@example.com NewPassword123');
    process.exit(1);
  }
  const hash = await bcrypt.hash(newPassword, 10);
  const user = await prisma.user.update({
    where: { email },
    data: { passwordHash: hash, isActive: true }
  });
  console.log('? Password reset for', user.email, '| isActive:', user.isActive);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
