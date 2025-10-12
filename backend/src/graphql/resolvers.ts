import { getPrisma } from '../config/database';
import { predictPerformance } from '../lib/tensorflow';

export const resolvers = {
  Query: {
    me: async (_: any, __: any, context: any) => {
      return await getPrisma().user.findUnique({ 
        where: { id: context.userId },
        include: { enterprise: true }
      });
    },
    enterprise: async (_: any, { id }: any) => {
      return await getPrisma().enterprise.findUnique({ 
        where: { id },
        include: { users: true, stores: true, campaigns: true }
      });
    },
    campaigns: async (_: any, { enterpriseId, status }: any) => {
      return await getPrisma().campaignOrchestration.findMany({ 
        where: { enterpriseId, ...(status && { status }) }
      });
    },
    stores: async (_: any, { enterpriseId }: any) => {
      return await getPrisma().store.findMany({ where: { enterpriseId } });
    },
    notifications: async (_: any, { userId, unreadOnly }: any) => {
      return await getPrisma().notification.findMany({ 
        where: { userId, ...(unreadOnly && { isRead: false }) },
        orderBy: { createdAt: 'desc' },
        take: 50
      });
    },
    auditLogs: async (_: any, { enterpriseId, limit = 100 }: any) => {
      return await getPrisma().auditLog.findMany({ 
        where: { enterpriseId },
        orderBy: { createdAt: 'desc' },
        take: limit
      });
    },
  },
  Mutation: {
    updateUser: async (_: any, { id, input }: any, context: any) => {
      await auditLog(context, 'USER_UPDATED', { userId: id });
      return await getPrisma().user.update({ where: { id }, data: input });
    },
    createCampaign: async (_: any, { input }: any, context: any) => {
      await auditLog(context, 'CAMPAIGN_CREATED', input);
      return await getPrisma().campaignOrchestration.create({ data: input });
    },
    updateCampaignStatus: async (_: any, { id, status }: any, context: any) => {
      await auditLog(context, 'CAMPAIGN_STATUS_CHANGED', { id, status });
      return await getPrisma().campaignOrchestration.update({ where: { id }, data: { status } });
    },
    markNotificationRead: async (_: any, { id }: any) => {
      return await getPrisma().notification.update({ where: { id }, data: { isRead: true } });
    },
    predictCampaignPerformance: async (_: any, { campaignId }: any) => {
      const campaign = await getPrisma().campaignOrchestration.findUnique({ where: { id: campaignId } });
      const predictions = await predictPerformance(campaign);
      await getPrisma().campaignOrchestration.update({ 
        where: { id: campaignId }, 
        data: { aiPredictions: predictions }
      });
      return predictions;
    },
  },
};

async function auditLog(context: any, action: string, metadata: any) {
  await getPrisma().auditLog.create({
    data: {
      enterpriseId: context.enterpriseId,
      userId: context.userId,
      action,
      metadata,
      ipAddress: context.ip,
    }
  });
}
