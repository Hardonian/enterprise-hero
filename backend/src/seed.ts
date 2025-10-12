import { getPrisma } from './config/database';

async function seed() {
  const prisma = getPrisma();
  console.log('🌱 Seeding...');

  const ent = await prisma.enterprise.create({
    data: {
      name: 'Hardonia Demo',
      slug: 'hardonia-demo',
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

  await prisma.store.create({
    data: {
      enterpriseId: ent.id,
      shopDomain: 'hardonia-demo.myshopify.com',
      accessToken: 'test_token',
      isPrimary: true,
    },
  });

  console.log('✅ Seed complete');
}

seed().catch(console.error).finally(() => process.exit());
