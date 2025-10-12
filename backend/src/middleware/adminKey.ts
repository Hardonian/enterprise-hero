import type { Request, Response, NextFunction } from 'express';

export function requireAdminKey(req: Request, res: Response, next: NextFunction) {
  const key = process.env.ADMIN_API_KEY;
  const provided = req.header('X-API-Key');
  if (!key) return res.status(403).json({ error: 'ADMIN_API_KEY not set' });
  if (provided !== key) return res.status(401).json({ error: 'Unauthorized' });
  next();
}
