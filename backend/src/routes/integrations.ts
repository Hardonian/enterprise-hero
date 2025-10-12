import express from 'express';
import { IntegrationsEnv } from '../config/env.integrations';
import { pkce, exchangeAuthCode, storeAccessToken, exchangeClientCreds } from '../integrations/common/oauth';
import { putToken, getToken } from '../lib/tokenStore';
import { slack_listChannels } from '../integrations/providers/slack';
import { sf_listAccounts } from '../integrations/providers/salesforce';
import { gdrive_listFiles } from '../integrations/providers/google';
import { ms_listUsers } from '../integrations/providers/msgraph';
import { jira_listProjects } from '../integrations/providers/atlassian';
import { sap_auth_clientCreds, sap_get } from '../integrations/providers/sap';
import { oracle_auth_clientCreds, oracle_get } from '../integrations/providers/oracle';
import { meta_me } from '../integrations/providers/meta';
import { tiktok_user } from '../integrations/providers/tiktok';
import { setState, getState } from '../integrations/common/state';

export const integrations = express.Router();
const env = IntegrationsEnv.parse(process.env);

// ---- OAuth AUTH CODE start (stateless; use PKCE+state) ----
integrations.get('/oauth/:provider/start', (req,res)=>{
  const { provider } = req.params;
  const tenant = String(req.query.tenant||'default');
  const { verifier, challenge } = pkce();
  const state = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  setState(state, { verifier, provider, tenant });

  const map:any = {
    google: { authUrl:'https://accounts.google.com/o/oauth2/v2/auth', clientId: env.GCP_CLIENT_ID, redirect: env.GCP_REDIRECT_URL, scope:'https://www.googleapis.com/auth/drive.readonly' },
    msgraph: { authUrl:`https://login.microsoftonline.com/${env.MS_TENANT_ID}/oauth2/v2.0/authorize`, clientId: env.MS_CLIENT_ID, redirect: env.MS_REDIRECT_URL, scope:'https://graph.microsoft.com/.default offline_access' },
    atlassian: { authUrl:'https://auth.atlassian.com/authorize', clientId: env.ATL_CLIENT_ID, redirect: env.ATL_REDIRECT_URL, scope:'read:jira-user read:jira-work' },
    meta: { authUrl:'https://www.facebook.com/v20.0/dialog/oauth', clientId: env.META_APP_ID, redirect: env.META_REDIRECT_URL, scope:'public_profile' },
    tiktok: { authUrl:'https://business-api.tiktok.com/portal/auth/authorize', clientId: env.TIK_APP_ID, redirect: env.TIK_REDIRECT_URL, scope:'user.info.basic' },
    salesforce: { authUrl:'https://login.salesforce.com/services/oauth2/authorize', clientId: env.SF_CLIENT_ID, redirect: env.SF_REDIRECT_URL, scope:'api refresh_token' }
  };
  const c = map[provider];
  if(!c || !c.clientId || !c.redirect) return res.status(400).json({ error:'provider not configured' });
  const u = new URL(c.authUrl);
  u.searchParams.set('response_type','code');
  u.searchParams.set('client_id', c.clientId);
  u.searchParams.set('redirect_uri', c.redirect);
  u.searchParams.set('scope', c.scope);
  u.searchParams.set('code_challenge', challenge);
  u.searchParams.set('code_challenge_method','S256');
  u.searchParams.set('state', state);
  res.redirect(u.toString());
});

// ---- OAuth callback (use state store) ----
integrations.get('/oauth/:provider/callback', async (req,res)=>{
  const { provider } = req.params;
  const code = String(req.query.code||'');
  const state = String(req.query.state||'');
  const s = state ? getState(state) : undefined;
  if(!s) return res.status(400).send('invalid or expired state');
  const { verifier, tenant } = s;

  const tm:any = {
    google: { tokenUrl:'https://oauth2.googleapis.com/token', clientId: env.GCP_CLIENT_ID!, clientSecret: env.GCP_CLIENT_SECRET, redirectUri: env.GCP_REDIRECT_URL! },
    msgraph:{ tokenUrl:`https://login.microsoftonline.com/${env.MS_TENANT_ID}/oauth2/v2.0/token`, clientId: env.MS_CLIENT_ID!, clientSecret: env.MS_CLIENT_SECRET!, redirectUri: env.MS_REDIRECT_URL! },
    atlassian:{ tokenUrl:'https://auth.atlassian.com/oauth/token', clientId: env.ATL_CLIENT_ID!, clientSecret: env.ATL_CLIENT_SECRET!, redirectUri: env.ATL_REDIRECT_URL! },
    meta:{ tokenUrl:'https://graph.facebook.com/v20.0/oauth/access_token', clientId: env.META_APP_ID!, clientSecret: env.META_APP_SECRET!, redirectUri: env.META_REDIRECT_URL! },
    tiktok:{ tokenUrl:'https://business-api.tiktok.com/open_api/v1.3/oauth2/access_token/', clientId: env.TIK_APP_ID!, clientSecret: env.TIK_APP_SECRET!, redirectUri: env.TIK_REDIRECT_URL! },
    salesforce:{ tokenUrl:'https://login.salesforce.com/services/oauth2/token', clientId: env.SF_CLIENT_ID!, clientSecret: env.SF_CLIENT_SECRET!, redirectUri: env.SF_REDIRECT_URL! }
  };
  const t = tm[provider]; if(!t) return res.status(400).send('provider not configured');
  const tr = await exchangeAuthCode({ tokenUrl:t.tokenUrl, clientId:t.clientId, clientSecret:t.clientSecret, code, redirectUri:t.redirectUri, codeVerifier:verifier });
  await storeAccessToken(provider, tenant, tr);
  res.send('✅ OAuth success; token stored');
});

// ---- Client credentials helpers (SAP/Oracle) ----
integrations.post('/sap/auth/client', async (_req,res)=>{
  if(!env.SAP_TOKEN_URL||!env.SAP_CLIENT_ID||!env.SAP_CLIENT_SECRET) return res.status(400).json({ error:'sap not configured' });
  await sap_auth_clientCreds(env.SAP_TOKEN_URL, env.SAP_CLIENT_ID, env.SAP_CLIENT_SECRET);
  res.json({ ok:true });
});
integrations.post('/oracle/auth/client', async (_req,res)=>{
  if(!env.ORA_TOKEN_URL||!env.ORA_CLIENT_ID||!env.ORA_CLIENT_SECRET) return res.status(400).json({ error:'oracle not configured' });
  await oracle_auth_clientCreds(env.ORA_TOKEN_URL, env.ORA_CLIENT_ID, env.ORA_CLIENT_SECRET);
  res.json({ ok:true });
});

// ---- Simple test fetchers ----
integrations.get('/slack/channels', async (_req,res)=>{
  if(!process.env.SLACK_BOT_TOKEN) return res.status(400).json({ error:'SLACK_BOT_TOKEN missing' });
  const data = await slack_listChannels(process.env.SLACK_BOT_TOKEN);
  res.json({ count:data.length, data });
});
integrations.get('/salesforce/accounts', async (req,res)=>{
  const instanceUrl = String(req.query.instance||'https://your-instance.my.salesforce.com');
  const tenant = String(req.query.tenant||'default');
  const data = await sf_listAccounts(instanceUrl, tenant);
  res.json({ count:(data as any[]).length, data });
});
integrations.get('/google/drive', async (req,res)=>{
  const tenant = String(req.query.tenant||'default');
  const data = await gdrive_listFiles(tenant, String(process.env.GCP_CLIENT_ID||''), String(process.env.GCP_CLIENT_SECRET||''), String(process.env.GCP_REDIRECT_URL||''));
  res.json({ count:data.length, data });
});
integrations.get('/ms/users', async (req,res)=>{
  const tenant = String(req.query.tenant||'default');
  const users = await ms_listUsers(tenant);
  res.json({ count: users.length, users });
});
integrations.get('/atlassian/projects', async (req,res)=>{
  const tenant = String(req.query.tenant||'default');
  const data = await jira_listProjects(tenant);
  res.json({ count: (data as any[]).length, data });
});
integrations.get('/sap/ping', async (_req,res)=>{
  const token = await getToken('sap','default'); if(!token) return res.status(400).json({ error:'no sap token' });
  const base = String(process.env.SAP_BASE_URL||'');
  const j = await sap_get('/sap/opu/odata', base, token);
  res.json(j);
});
integrations.get('/oracle/ping', async (_req,res)=>{
  const token = await getToken('oracle','default'); if(!token) return res.status(400).json({ error:'no oracle token' });
  const base = String(process.env.ORA_BASE_URL||'');
  const j = await oracle_get('/crmRestApi/resources/latest', base, token);
  res.json(j);
});
integrations.get('/meta/me', async (req,res)=>{
  const tenant = String(req.query.tenant||'default');
  const j = await meta_me(tenant); res.json(j);
});
integrations.get('/tiktok/user', async (req,res)=>{
  const tenant = String(req.query.tenant||'default');
  const j = await tiktok_user(tenant); res.json(j);
});

export default integrations;
