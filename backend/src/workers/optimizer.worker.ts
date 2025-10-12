import { Optimizer } from '../ai/optimizer';
import { getPrisma } from '../config/database';

export async function runOptimizerCycle(): Promise<void> {
  console.log('[OPTIMIZER] Cycle start:', new Date().toISOString());
  try {
    const prisma = getPrisma();
    const optimizer = new Optimizer();
    const enterprises = await prisma.enterprise.findMany({ where: { status: 'ACTIVE' }, select: { id: true } });
    for (const ent of enterprises) {
      const actions = await optimizer.generateOptimizations(ent.id);
      for (const action of actions) {
        const id = `opt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await prisma.$executeRaw`INSERT INTO optimization_actions (id, enterprise_id, action_type, target_resource, before_state, status) VALUES (${id}, ${ent.id}, ${action.actionType}, ${action.targetResource}, ${JSON.stringify(action)}::jsonb, 'PENDING') ON CONFLICT DO NOTHING`;
        if (action.autoExecute) await optimizer.executeAction(id);
      }
    }
    console.log('[OPTIMIZER] Cycle complete');
  } catch (error) {
    console.error('[OPTIMIZER] Error:', error);
  }
}

let isRunning = false;

export function startOptimizer(intervalMinutes = 30): void {
  if (isRunning) return;
  isRunning = true;
  const run = async () => {
    await runOptimizerCycle().catch(err => console.error('[OPTIMIZER] Fatal:', err));
    setTimeout(run, intervalMinutes * 60 * 1000);
  };
  run();
  console.log(`[OPTIMIZER] Started (${intervalMinutes}min interval)`);
}
