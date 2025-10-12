import { getPrisma } from '../config/database';
import { AnomalyDetector } from './anomaly-detector';

export class Optimizer {
  private prisma = getPrisma();
  private anomalyDetector = new AnomalyDetector();

  async generateOptimizations(enterpriseId: string): Promise<any[]> {
    const actions: any[] = [];
    try {
      const campaigns = await this.prisma.campaignOrchestration.findMany({ where: { enterpriseId, status: 'ACTIVE' } });
      for (const campaign of campaigns) {
        const perf = (campaign.performanceData as any) || {};
        const roas = parseFloat(perf.roas || '0');
        const spend = parseFloat(perf.spend || '0');
        const conversions = parseInt(perf.conversions || '0');
        if (roas < 1.5 && spend > 100) {
          actions.push({ actionType: 'PAUSE_CAMPAIGN', targetResource: campaign.id, description: `Pause low-ROAS campaign: ${campaign.campaignName}`, expectedImpact: `Save $${spend.toFixed(2)}/day`, autoExecute: true });
        }
        if (roas > 4.0 && conversions > 10) {
          actions.push({ actionType: 'INCREASE_BUDGET', targetResource: campaign.id, description: `Scale high-performer: ${campaign.campaignName}`, expectedImpact: `+${(conversions * 0.2).toFixed(0)} conversions/day`, autoExecute: false });
        }
      }
      const anomalies = await this.anomalyDetector.detectAnomalies(enterpriseId);
      anomalies.filter(a => a.severity === 'HIGH').forEach(anomaly => {
        actions.push({ actionType: 'ANOMALY_ALERT', targetResource: anomaly.storeId, description: `${anomaly.metricType} anomaly: ${anomaly.deviation.toFixed(1)}%`, expectedImpact: anomaly.suggestion, autoExecute: false });
      });
    } catch (error) {
      console.error('[OPTIMIZER] Error:', error);
    }
    return actions;
  }

  async executeAction(actionId: string): Promise<void> {
    try {
      const action = await this.prisma.$queryRaw<any[]>`SELECT * FROM optimization_actions WHERE id = ${actionId} AND status = 'PENDING'`;
      if (!action[0]) throw new Error('Action not found');
      const a = action[0];
      if (a.action_type === 'PAUSE_CAMPAIGN') {
        await this.prisma.campaignOrchestration.update({ where: { id: a.target_resource }, data: { status: 'PAUSED' } });
      }
      await this.prisma.$executeRaw`UPDATE optimization_actions SET status = 'EXECUTED', executed_at = NOW() WHERE id = ${actionId}`;
    } catch (error) {
      console.error('[OPTIMIZER] Execution failed:', error);
      throw error;
    }
  }
}
