import '@shopify/shopify-api/adapters/node';
import { shopifyApi, ApiVersion } from '@shopify/shopify-api';
import { env } from '../config/env';

export const shopify = shopifyApi({
  apiKey: env.SHOPIFY_API_KEY,
  apiSecretKey: env.SHOPIFY_API_SECRET,
  hostName: new URL(env.SHOPIFY_APP_URL).host,
  apiVersion: ApiVersion.October24,
  isEmbeddedApp: env.EMBEDDED_APP,
  scopes: env.SHOPIFY_SCOPES.split(',').map(s => s.trim()),
});
