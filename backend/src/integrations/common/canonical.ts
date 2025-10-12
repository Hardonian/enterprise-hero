import { z } from 'zod';
export const CanonicalCustomer = z.object({ id:z.string(), email:z.string().email().optional(), name:z.string().optional(), createdAt:z.string().optional(), updatedAt:z.string().optional() });
export const CanonicalOrder = z.object({ id:z.string(), number:z.string().optional(), total:z.number().optional(), currency:z.string().optional(), customerId:z.string().optional(), createdAt:z.string().optional(), updatedAt:z.string().optional() });
export const CanonicalTicket = z.object({ id:z.string(), key:z.string().optional(), title:z.string().optional(), status:z.string().optional(), assignee:z.string().optional(), createdAt:z.string().optional(), updatedAt:z.string().optional() });
export type CanonicalCustomerT = z.infer<typeof CanonicalCustomer>;
export type CanonicalOrderT = z.infer<typeof CanonicalOrder>;
export type CanonicalTicketT = z.infer<typeof CanonicalTicket>;
