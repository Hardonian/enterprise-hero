import { getPrisma } from '../config/database';

export class MultiStoreService {
  private prisma = getPrisma();

  async getAggregatedMetrics(enterpriseId: string) {
    try {
      const stores = await this.prisma.store.findMany({ where: { enterpriseId, isActive: true } });
      const byStore = stores.map(store => {
        const analytics = (store.analytics as any) || {};
        return { storeId: store.id, shopDomain: store.shopDomain, revenue: parseFloat(analytics.revenue || '0'), orders: parseInt(analytics.orders || '0'), aov: parseFloat(analytics.aov || '0'), conversionRate: parseFloat(analytics.conversionRate || '0'), sessions: parseInt(analytics.sessions || '0'), roas: parseFloat(analytics.roas || '0'), adSpend: parseFloat(analytics.adSpend || '0') };
      });
      const total = byStore.reduce((acc, m) => ({ storeId: 'ALL', shopDomain: 'Aggregated', revenue: acc.revenue + m.revenue, orders: acc.orders + m.orders, aov: 0, conversionRate: 0, sessions: acc.sessions + m.sessions, roas: 0, adSpend: acc.adSpend + m.adSpend }), { storeId: '', shopDomain: '', revenue: 0, orders: 0, aov: 0, conversionRate: 0, sessions: 0, roas: 0, adSpend: 0 });
      total.aov = total.orders > 0 ? total.revenue / total.orders : 0;
      total.conversionRate = total.sessions > 0 ? (total.orders / total.sessions) * 100 : 0;
      total.roas = total.adSpend > 0 ? total.revenue / total.adSpend : 0;
      return { total, byStore };
    } catch (error) {
      console.error('[MULTI_STORE] Error:', error);
      return { total: null, byStore: [] };
    }
  }
}
