import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

const API_VERSION = '2024-10';

export function verifyWebhook(req: Request, res: Response, next: NextFunction) {
  const h = req.get('X-Shopify-Hmac-Sha256');
  if (!h) return res.status(400).send('Missing webhook hmac');
  const rawBody = (req as any).rawBody as Buffer;
  const digest = crypto.createHmac('sha256', env.WEBHOOK_SECRET).update(rawBody).digest('base64');
  if (h !== digest) return res.status(401).send('Invalid webhook hmac');
  next();
}

export async function registerWebhooks(shop: string, accessToken: string) {
  const topics = ['APP_UNINSTALLED','ORDERS_CREATE','ORDERS_UPDATED','CUSTOMERS_DATA_REQUEST','CUSTOMERS_REDACT','SHOP_REDACT'];
  for (const topic of topics) {
    try {
      const r = await fetch(`https://${shop}/admin/api/${API_VERSION}/webhooks.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': accessToken
        },
        body: JSON.stringify({
          webhook: {
            topic,
            address: `${process.env.SHOPIFY_APP_URL}/shopify/webhooks/${topic.toLowerCase()}`,
            format: 'json'
          }
        })
      } as any);
      if (!r.ok) {
        // swallow; best-effort
        await r.text();
      }
    } catch { /* continue */ }
  }
}
