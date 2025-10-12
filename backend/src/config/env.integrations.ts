import { z } from 'zod';
import crypto from 'crypto';

const Dev = (process.env.NODE_ENV ?? 'development') !== 'production';

const Base = z.object({
  // Core
  NODE_ENV: z.enum(['development','production','test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  SESSION_COOKIE_SECRET: z.string().min(16).optional(),

  // Salesforce
  SF_CLIENT_ID: z.string().optional(),
  SF_CLIENT_SECRET: z.string().optional(),
  SF_REDIRECT_URL: z.string().url().optional(),

  // Slack
  SLACK_BOT_TOKEN: z.string().optional(),
  SLACK_APP_TOKEN: z.string().optional(),
  SLACK_SIGNING_SECRET: z.string().optional(),

  // Google Workspace
  GCP_CLIENT_ID: z.string().optional(),
  GCP_CLIENT_SECRET: z.string().optional(),
  GCP_REDIRECT_URL: z.string().url().optional(),

  // Microsoft Graph
  MS_CLIENT_ID: z.string().optional(),
  MS_CLIENT_SECRET: z.string().optional(),
  MS_TENANT_ID: z.string().optional(),
  MS_REDIRECT_URL: z.string().url().optional(),

  // Atlassian
  ATL_CLIENT_ID: z.string().optional(),
  ATL_CLIENT_SECRET: z.string().optional(),
  ATL_REDIRECT_URL: z.string().url().optional(),

  // SAP
  SAP_TOKEN_URL: z.string().optional(),
  SAP_CLIENT_ID: z.string().optional(),
  SAP_CLIENT_SECRET: z.string().optional(),
  SAP_BASE_URL: z.string().optional(),

  // Oracle
  ORA_TOKEN_URL: z.string().optional(),
  ORA_CLIENT_ID: z.string().optional(),
  ORA_CLIENT_SECRET: z.string().optional(),
  ORA_BASE_URL: z.string().optional(),

  // Meta
  META_APP_ID: z.string().optional(),
  META_APP_SECRET: z.string().optional(),
  META_REDIRECT_URL: z.string().url().optional(),

  // TikTok
  TIK_APP_ID: z.string().optional(),
  TIK_APP_SECRET: z.string().optional(),
  TIK_REDIRECT_URL: z.string().url().optional()
});

const parsed = Base.parse(process.env);

if (!parsed.SESSION_COOKIE_SECRET) {
  if (Dev) {
    const gen = crypto.randomBytes(48).toString('hex');
    parsed.SESSION_COOKIE_SECRET = gen;
    process.env.SESSION_COOKIE_SECRET = gen;
  } else {
    throw new Error('SESSION_COOKIE_SECRET is required in production');
  }
}

export const IntegrationsEnv = Base;
export type IntegrationsEnv = z.infer<typeof Base>;
