import 'reflect-metadata';
import express from 'express';
import { applySecurity, errors } from './middleware/security';
import { registry } from './lib/metrics';
import integrations from './routes/integrations';

export async function createApp() {
  const app = express();
  applySecurity(app);

  // health + metrics
  app.get('/health', (_req, res) => res.status(200).json({ ok: true, pack: 'enterprise-integrations' }));
  app.get('/metrics', async (_req, res) => {
    res.set('Content-Type', registry.contentType);
    res.send(await registry.metrics());
  });

  // NOTE: OAuth callback endpoints require query/URL body; avoid JSON body parsers before them.
  app.use('/integrations', integrations);

  app.use(errors);
  return app;
}
