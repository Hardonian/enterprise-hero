import express from 'express';
import type { Request, Response } from 'express';
import crypto from 'crypto';
import { env } from '../config/env';
import { verifyOAuthHmac, verifyProxy } from '../shopify/hmac';
import { verifyWebhook, registerWebhooks } from '../shopify/webhooks';
import { getToken, putToken } from '../lib/tokenStore';
import { LRUCache } from 'lru-cache';

export const shopifyRouter = express.Router();
function rawBody(){ return express.raw({ type: '*/*' }); }

const API_VERSION = '2024-10';

// 1) OAuth start (redirect to Shopify authorize)
shopifyRouter.get('/auth', (req, res) => {
  const shop = String(req.query.shop || '');
  if (!/\.myshopify\.com$/.test(shop)) return res.status(400).send('Invalid shop');
  const redirectUri = `${env.SHOPIFY_APP_URL}/shopify/auth/callback`;
  const state = crypto.randomBytes(16).toString('hex');
  const u = new URL(`https://${shop}/admin/oauth/authorize`);
  u.searchParams.set('client_id', env.SHOPIFY_API_KEY);
  u.searchParams.set('scope', env.SHOPIFY_SCOPES);
  u.searchParams.set('redirect_uri', redirectUri);
  u.searchParams.set('state', state);
  res.redirect(u.toString());
});

// 2) OAuth callback (verify query HMAC, exchange code for token via REST)
shopifyRouter.get('/auth/callback', verifyOAuthHmac, async (req: Request, res: Response) => {
  const shop = String((req.query.shop || '') as string);
  const code = String((req.query.code || '') as string);
  if (!shop || !code) return res.status(400).send('Missing shop/code');

  try {
    const r = await fetch(`https://${shop}/admin/oauth/access_token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: env.SHOPIFY_API_KEY,
        client_secret: env.SHOPIFY_API_SECRET,
        code
      })
    } as any);
    const j = await r.json();
    const accessToken = j.access_token as string | undefined;
    const scope = j.scope as string | undefined;
    if (!accessToken) return res.status(500).send('Token exchange failed');

    await putToken('shopify', shop, accessToken);
    await registerWebhooks(shop, accessToken);
    console.log(`✅ OAuth success for ${shop} scopes=${scope}`);
    res.redirect(`${env.SHOPIFY_APP_URL}/installed?shop=${encodeURIComponent(shop)}`);
  } catch (e) {
    console.error('OAuth exchange failed', e);
    res.status(500).send('OAuth failed');
  }
});

// 3) Example Admin API (Embedded): use stored offline token; GraphQL via REST endpoint
shopifyRouter.get('/admin/products', async (req, res) => {
  try {
    const shop = String(req.query.shop || req.get('X-Shopify-Shop-Domain') || '');
    if (!shop) return res.status(400).json({ error: 'shop required' });
    const token = await getToken('shopify', shop);
    if (!token) return res.status(403).json({ error: 'No offline token stored for this shop' });

    const url = `https://${shop}/admin/api/${API_VERSION}/graphql.json`;
    const q = { query: "query { products(first: 5) { edges { node { id title handle status } } } }" };
    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type':'application/json',
        'X-Shopify-Access-Token': token
      },
      body: JSON.stringify(q)
    } as any);
    const data = await r.json();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: 'Admin API query failed' });
  }
});

// 4) Webhooks (HMAC verify + raw body)
shopifyRouter.post('/webhooks/:topic', rawBody(), verifyWebhook, async (req, res) => {
  const topic = req.params.topic;
  const shop = req.get('X-Shopify-Shop-Domain');
  console.log(`📩 Webhook ${topic} from ${shop}`);
  res.sendStatus(200);
});
shopifyRouter.post('/gdpr/customers/redact', rawBody(), verifyWebhook, (_req, res) => res.sendStatus(200));
shopifyRouter.post('/gdpr/shop/redact', rawBody(), verifyWebhook, (_req, res) => res.sendStatus(200));
shopifyRouter.post('/gdpr/customers/data_request', rawBody(), verifyWebhook, (_req, res) => res.sendStatus(200));

// 5) App Proxy (public; HMAC on query)
shopifyRouter.all(`/proxy/${env.APP_PROXY_SUBPATH}/*`, verifyProxy, express.urlencoded({ extended: false }), async (req, res) => {
  const path = req.params[0] || '';
  res.json({ ok: true, subpath: path, at: new Date().toISOString() });
});

// 6) Proxy products with caching (Storefront API optional)
const cache = new LRUCache<string, any>({ max: 100, ttl: 30_000 });
shopifyRouter.get(`/proxy/${env.APP_PROXY_SUBPATH}/products`, verifyProxy, async (req, res) => {
  const shop = String(req.query.shop || req.get('X-Shopify-Shop-Domain') || '');
  const key = `products:${shop}`;
  if (cache.has(key)) return res.json({ cached: true, data: cache.get(key) });
  try {
    const token = process.env.STOREFRONT_ACCESS_TOKEN;
    if (!token) return res.json({ ok: true, note: 'No STOREFRONT_ACCESS_TOKEN set', data: [] });
    const url = `https://${shop}/api/${API_VERSION}/graphql.json`;
    const q = { query: "{ products(first: 8) { edges { node { id title handle } } } }" };
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type':'application/json','X-Shopify-Storefront-Access-Token': token },
      body: JSON.stringify(q)
    } as any);
    const j = await r.json();
    cache.set(key, j);
    res.json({ cached: false, data: j });
  } catch {
    res.json({ ok: true, data: [] });
  }
});

export default shopifyRouter;
