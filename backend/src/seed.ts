import { getPrisma } from './config/database';
import crypto from 'crypto';

async function seed() {
  const prisma = getPrisma();
  console.log('🌱 Seeding...');

  const ent = await prisma.enterprise.create({
    data: {
      name: 'Hardonia Demo',
      shopifyPlusPlan: 'Plus',
    },
  });

  await prisma.user.create({
    data: {
      email: 'admin@hardonia.store',
      firstName: 'Admin',
      lastName: 'User',
      role: 'SUPER_ADMIN',
      enterpriseId: ent.id,
    },
  });

  console.log('✅ Done');
}

seed().catch(console.error).finally(() => process.exit());
