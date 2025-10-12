import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import type { Express, Request, Response, NextFunction } from 'express';

export function applySecurity(app: Express) {
  app.use(helmet({
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  }));
  app.use(cors({ origin: '*', credentials: true }));
  app.use(compression());
  app.set('trust proxy', 1);
  app.use(rateLimit({ windowMs: 60_000, max: 240 }));
  app.use(morgan('tiny'));
}

export function errors(err: any, _req: Request, res: Response, _next: NextFunction) {
  const code = err?.status || 500;
  res.status(code).json({ error: err?.message || 'Internal Server Error' });
}
