import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function normPhone(phone) {
  if (!phone) return null;
  let p = String(phone).trim().replace(/[^0-9+]/g, '');
  if (p.startsWith('+234')) p = '0' + p.slice(4);
  else if (p.startsWith('234') && p.length === 13) p = '0' + p.slice(3);
  return p || null;
}

const customers = await prisma.customer.findMany({ orderBy: { createdAt: 'asc' } });
const groups = new Map();

for (const c of customers) {
  const np = normPhone(c.phone) || `name:${(c.name || '').trim().toLowerCase()}`;
  const key = `${c.businessId}|${np}|${(c.name || '').trim().toLowerCase()}`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(c);
}

let merged = 0;

for (const [, list] of groups.entries()) {
  if (list.length <= 1) {
    const c = list[0];
    const np = normPhone(c.phone);
    if (np && np !== c.phone) {
      await prisma.customer.update({ where: { id: c.id }, data: { phone: np } });
      console.log(`Normalized phone: ${c.name} ${c.phone} -> ${np}`);
    }
    continue;
  }

  // Prefer the customer that already has receipts
  const withReceipts = [];
  for (const c of list) {
    const count = await prisma.receipt.count({ where: { customerId: c.id } });
    withReceipts.push({ c, count });
  }
  withReceipts.sort((a, b) => b.count - a.count || a.c.createdAt - b.c.createdAt);
  const canonical = withReceipts[0].c;
  const dupIds = list.filter(x => x.id !== canonical.id).map(x => x.id);
  const canonicalPhone = normPhone(canonical.phone) || canonical.phone;

  await prisma.receipt.updateMany({
    where: { customerId: { in: dupIds } },
    data: { customerId: canonical.id }
  });

  await prisma.customer.update({
    where: { id: canonical.id },
    data: {
      phone: canonicalPhone,
      address: canonical.address || list.find(x => x.address)?.address || null
    }
  });

  await prisma.customer.deleteMany({ where: { id: { in: dupIds } } });
  merged += dupIds.length;
  console.log(`✅ Merged ${list.length} rows for ${canonical.name} (${canonicalPhone})`);
}

console.log(`✅ Done. Merged ${merged} duplicate row(s).`);
await prisma.$disconnect();