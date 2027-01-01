import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const targetEmail = process.argv[2];
  const newPassword = process.argv[3];

  if (!targetEmail || !newPassword) {
    console.error('Usage: npx tsx scripts/reset-admin-password.ts email@example.com NewPassword123');
    process.exit(1);
  }

  if (newPassword.length < 8) {
    console.error('Password must be at least 8 characters');
    process.exit(1);
  }

  const user = await prisma.user.findUnique({ where: { email: targetEmail } });
  if (!user) {
    console.error('❌ User not found:', targetEmail);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const updated = await prisma.user.update({
    where: { email: targetEmail },
    data: { passwordHash, isActive: true },
  });

  console.log('✅ Password reset successful');
  console.log('   email:', updated.email);
  console.log('   isActive:', updated.isActive);
  console.log('   role:', updated.role);
  console.log('   isPlatformAdmin:', updated.isPlatformAdmin);
  console.log('   platformRole:', updated.platformRole);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());