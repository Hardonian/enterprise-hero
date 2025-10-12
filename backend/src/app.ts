import 'reflect-metadata';
import express from 'express';
import { applySecurity, errors } from './middleware/security';
import { registry } from './lib/metrics';
import { apolloServer } from './graphql/server';
import integrations from './routes/integrations';

export async function createApp() {
  const app = express();
  applySecurity(app);

  await apolloServer.start();
  apolloServer.applyMiddleware({ app, path: '/graphql' });

  app.get('/health', (_req, res) => res.json({ ok: true, pack: 'enterprise-hero', graphql: '/graphql' }));
  app.get('/metrics', async (_req, res) => {
    res.set('Content-Type', registry.contentType);
    res.send(await registry.metrics());
  });

  app.use('/integrations', integrations);
  app.use(errors);

  return app;
}
