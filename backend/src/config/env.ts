import { z } from 'zod';
import crypto from 'crypto';

const Dev = (process.env.NODE_ENV ?? 'development') !== 'production';

const Base = z.object({
  NODE_ENV: z.enum(['development','production','test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),

  SHOPIFY_API_KEY: z.string().min(1),
  SHOPIFY_API_SECRET: z.string().min(1),
  SHOPIFY_APP_URL: z.string().url(),
  SHOPIFY_SCOPES: z.string().min(1),
  EMBEDDED_APP: z.string().transform(v => v === 'true').default('true'),

  SESSION_COOKIE_NAME: z.string().default('eh_sess'),
  // Make optional here; we enforce after parse with a dev fallback
  SESSION_COOKIE_SECRET: z.string().min(16).optional(),
  SESSION_COOKIE_SECURE: z.string().transform(v => v === 'true').default('true'),
  SESSION_COOKIE_SAMESITE: z.enum(['None','Lax','Strict']).default('None'),

  APP_PROXY_SUBPATH: z.string().min(1).default('apps/hero'),
  APP_PROXY_SIGNATURE_TTL: z.coerce.number().int().min(60).max(900).default(300),

  WEBHOOK_API_VERSION: z.string().min(1).default('2024-10'),
  WEBHOOK_SECRET: z.string().min(1),

  ALLOW_ORIGIN: z.string().default('*'),
  CSP_FRAME_ANCESTORS: z.string().default("'self' https://admin.shopify.com https://*.myshopify.com"),
  RATE_LIMIT_PER_MIN: z.coerce.number().int().min(60).max(6000).default(120),

  // Optional: Storefront proxy
  STOREFRONT_ACCESS_TOKEN: z.string().optional()
});

const parsed = Base.parse(process.env);

if (!parsed.SESSION_COOKIE_SECRET) {
  if (Dev) {
    const gen = crypto.randomBytes(48).toString('hex');
    parsed.SESSION_COOKIE_SECRET = gen;
    // Propagate so other modules see it, too:
    process.env.SESSION_COOKIE_SECRET = gen;
    // Also give WEBHOOK_SECRET a dev default if missing (useful locally)
    if (!parsed.WEBHOOK_SECRET) {
      const ws = crypto.randomBytes(32).toString('hex');
      (parsed as any).WEBHOOK_SECRET = ws;
      process.env.WEBHOOK_SECRET = ws;
    }
  } else {
    throw new Error('SESSION_COOKIE_SECRET is required in production');
  }
}

export const env = parsed;
export type Env = z.infer<typeof Base>;
