import { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';

export function applySecurity(app: Express) {
  app.use(helmet());
  app.use(cors({ origin: process.env.ALLOW_ORIGIN || '*' }));
  app.use(compression());
}

export function errors(err: any, req: any, res: any, next: any) {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}
