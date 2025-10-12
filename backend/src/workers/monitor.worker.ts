import { getPrisma } from '../config/database';
import { GoalEngine } from '../ai/goal-engine';
import { AnomalyDetector } from '../ai/anomaly-detector';
import { sendAlert } from '../services/alerts.service';

let failureCount = 0;

export async function runMonitorCycle(): Promise<void> {
  console.log('[MONITOR] Cycle start:', new Date().toISOString());
  try {
    const prisma = getPrisma();
    const goalEngine = new GoalEngine();
    const anomalyDetector = new AnomalyDetector();
    const enterprises = await prisma.enterprise.findMany({ where: { status: 'ACTIVE' }, select: { id: true, name: true } });
    for (const ent of enterprises) {
      await goalEngine.updateGoalProgress(ent.id);
      const anomalies = await anomalyDetector.detectAnomalies(ent.id);
      for (const anomaly of anomalies.filter(a => a.severity === 'HIGH')) {
        await sendAlert({ enterpriseId: ent.id, severity: 'CRITICAL', title: `${anomaly.metricType} Anomaly`, message: `${anomaly.deviation}% deviation. ${anomaly.suggestion}`, metadata: { anomaly } });
      }
    }
    failureCount = 0;
    console.log('[MONITOR] Cycle complete');
  } catch (error) {
    failureCount++;
    console.error('[MONITOR] Error:', error);
  }
}

let isRunning = false;

export function startMonitor(intervalMinutes = 15): void {
  if (isRunning) return;
  isRunning = true;
  const run = async () => {
    await runMonitorCycle().catch(err => console.error('[MONITOR] Fatal:', err));
    setTimeout(run, intervalMinutes * 60 * 1000);
  };
  run();
  console.log(`[MONITOR] Started (${intervalMinutes}min interval)`);
}
