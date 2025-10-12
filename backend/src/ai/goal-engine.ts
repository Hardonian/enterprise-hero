import { getPrisma } from '../config/database';

export class GoalEngine {
  private prisma = getPrisma();

  async calculateGoalProgress(goalId: string): Promise<any> {
    try {
      const goal = await this.prisma.$queryRaw<any[]>`SELECT * FROM goals WHERE id = ${goalId}`;
      if (!goal[0]) return { error: 'Goal not found' };

      const g = goal[0];
      const now = new Date();
      const totalDays = Math.max(1, Math.ceil((g.end_date.getTime() - g.start_date.getTime()) / 86400000));
      const elapsedDays = Math.max(0, Math.ceil((now.getTime() - g.start_date.getTime()) / 86400000));
      const daysRemaining = Math.max(0, totalDays - elapsedDays);

      const currentVal = parseFloat(g.current_value?.toString() || '0');
      const targetVal = parseFloat(g.target_value.toString());
      const percentComplete = targetVal > 0 ? (currentVal / targetVal) * 100 : 0;
      const expectedProgress = totalDays > 0 ? (elapsedDays / totalDays) * 100 : 0;
      const onTrack = percentComplete >= expectedProgress * 0.9;

      const recommendedActions: string[] = [];
      if (!onTrack && daysRemaining > 0) {
        const gap = targetVal - currentVal;
        const dailyNeed = gap / daysRemaining;
        if (g.goal_type === 'REVENUE') {
          recommendedActions.push(`Increase daily revenue by $${dailyNeed.toFixed(2)}`);
          recommendedActions.push('Run flash sale or bundle promotion');
          recommendedActions.push('Scale top-performing ad campaigns by 20%');
        } else if (g.goal_type === 'ROAS') {
          recommendedActions.push('Pause campaigns with ROAS < 2.0');
          recommendedActions.push('Reallocate budget to top 20% performers');
        }
      }
      return { goalId, percentComplete: Math.round(percentComplete * 10) / 10, daysRemaining, onTrack, recommendedActions };
    } catch (error) {
      console.error('[GOAL_ENGINE] Error:', error);
      return { error: 'Calculation failed', percentComplete: 0, onTrack: false };
    }
  }

  async updateGoalProgress(enterpriseId: string): Promise<void> {
    try {
      const goals = await this.prisma.$queryRaw<any[]>`SELECT * FROM goals WHERE enterprise_id = ${enterpriseId} AND status = 'ACTIVE' AND end_date > NOW()`;
      for (const goal of goals) {
        let currentValue = 0;
        if (goal.goal_type === 'REVENUE') {
          const stores = await this.prisma.store.findMany({ where: { enterpriseId }, select: { analytics: true } });
          currentValue = stores.reduce((sum, store) => sum + parseFloat((store.analytics as any)?.revenue || '0'), 0);
        } else if (goal.goal_type === 'ROAS') {
          const campaigns = await this.prisma.campaignOrchestration.findMany({ where: { enterpriseId }, select: { performanceData: true } });
          const roasValues = campaigns.map(c => parseFloat((c.performanceData as any)?.roas || '0')).filter(r => r > 0);
          currentValue = roasValues.length > 0 ? roasValues.reduce((a, b) => a + b, 0) / roasValues.length : 0;
        }
        await this.prisma.$executeRaw`UPDATE goals SET current_value = ${currentValue}, updated_at = NOW() WHERE id = ${goal.id}`;
        const progress = await this.calculateGoalProgress(goal.id);
        if (!progress.onTrack && progress.daysRemaining <= 7) {
          await this.createAlert(enterpriseId, { severity: 'WARNING', alertType: 'GOAL_RISK', title: `Goal at risk: ${goal.goal_type}`, message: `Only ${progress.percentComplete.toFixed(1)}% complete with ${progress.daysRemaining} days left`, metadata: { goalId: goal.id, progress } });
        }
      }
    } catch (error) {
      console.error('[GOAL_ENGINE] Update failed:', error);
    }
  }

  private async createAlert(enterpriseId: string, alert: any) {
    const id = `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    try {
      await this.prisma.$executeRaw`INSERT INTO alerts (id, enterprise_id, severity, alert_type, title, message, metadata) VALUES (${id}, ${enterpriseId}, ${alert.severity}, ${alert.alertType}, ${alert.title}, ${alert.message}, ${JSON.stringify(alert.metadata)}::jsonb) ON CONFLICT (id) DO NOTHING`;
    } catch (error) {
      console.error('[GOAL_ENGINE] Alert creation failed:', error);
    }
  }
}
