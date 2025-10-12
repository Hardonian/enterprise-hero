import { getPrisma } from '../config/database';

export class AnomalyDetector {
  private prisma = getPrisma();
  private threshold = 2.5;

  async detectAnomalies(enterpriseId: string): Promise<any[]> {
    try {
      const stores = await this.prisma.store.findMany({ where: { enterpriseId, isActive: true }, select: { id: true, shopDomain: true, analytics: true } });
      const anomalies: any[] = [];
      for (const store of stores) {
        const analytics = store.analytics as any;
        if (!analytics) continue;
        await this.updateHistory(store.id, analytics);
        const history = analytics.history || {};
        const checks = [
          { type: 'REVENUE', current: analytics.revenue, history: history.revenue },
          { type: 'CONVERSION_RATE', current: analytics.conversionRate, history: history.conversionRate },
          { type: 'TRAFFIC', current: analytics.sessions, history: history.sessions }
        ];
        for (const check of checks) {
          const anomaly = this.checkMetric(store.id, check.type, check.current || 0, check.history || []);
          if (anomaly) anomalies.push(anomaly);
        }
      }
      return anomalies;
    } catch (error) {
      console.error('[ANOMALY_DETECTOR] Error:', error);
      return [];
    }
  }

  private async updateHistory(storeId: string, analytics: any) {
    try {
      const history = analytics.history || { revenue: [], orders: [], sessions: [] };
      ['revenue', 'orders', 'sessions'].forEach(metric => {
        if (!history[metric]) history[metric] = [];
        history[metric].push(analytics[metric] || 0);
        if (history[metric].length > 30) history[metric].shift();
      });
      await this.prisma.store.update({ where: { id: storeId }, data: { analytics: { ...analytics, history } } });
    } catch (error) {
      console.error('[ANOMALY_DETECTOR] History update failed:', error);
    }
  }

  private checkMetric(storeId: string, metricType: string, current: number, history: number[]): any | null {
    if (history.length < 7) return null;
    const mean = history.reduce((a, b) => a + b, 0) / history.length;
    const variance = history.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / history.length;
    const stdDev = Math.sqrt(variance);
    if (stdDev === 0) return null;
    const zScore = Math.abs((current - mean) / stdDev);
    if (zScore > this.threshold) {
      const isPositive = current > mean;
      const deviation = mean > 0 ? ((current - mean) / mean) * 100 : 0;
      let severity: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
      if (zScore > 4) severity = 'HIGH';
      else if (zScore > 3) severity = 'MEDIUM';
      const suggestions: Record<string, string> = {
        REVENUE: isPositive ? 'Positive spike - analyze what worked' : 'Check site issues, run promotion',
        CONVERSION_RATE: isPositive ? 'Great improvement detected' : 'Review checkout flow, optimize pages',
        TRAFFIC: isPositive ? 'Traffic surge detected' : 'Increase ad spend, check SEO issues'
      };
      return { storeId, metricType, currentValue: current, expectedValue: mean, deviation: Math.round(deviation * 10) / 10, severity, suggestion: suggestions[metricType] || 'Review metrics' };
    }
    return null;
  }
}
