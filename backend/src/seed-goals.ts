import { getPrisma } from './config/database';

async function seedGoals() {
  const prisma = getPrisma();
  console.log('🌱 Seeding goals...');
  const ent = await prisma.enterprise.findFirst();
  if (!ent) { console.error('No enterprise found'); return; }
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  await prisma.$executeRaw`INSERT INTO goals (id, enterprise_id, goal_type, target_value, current_value, time_period, start_date, end_date) VALUES ('goal_revenue_1', ${ent.id}, 'REVENUE', 100000, 45000, 'MONTHLY', ${monthStart}, ${monthEnd}), ('goal_roas_1', ${ent.id}, 'ROAS', 4.5, 3.2, 'MONTHLY', ${monthStart}, ${monthEnd}) ON CONFLICT DO NOTHING`;
  console.log('✅ Goals seeded');
}

seedGoals().catch(console.error).finally(() => process.exit());
