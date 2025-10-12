import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { timingSafeEqualHex, timingSafeEqualB64 } from '../lib/ct';

export function verifyOAuthHmac(req: Request, res: Response, next: NextFunction) {
  const { hmac, ...rest } = req.query as Record<string,string>;
  if (!hmac) return res.status(400).send('Missing hmac');
  const msg = Object.keys(rest).sort().map(k => `${k}=${rest[k]}`).join('&');
  const digest = crypto.createHmac('sha256', env.SHOPIFY_API_SECRET).update(msg).digest('hex');
  if (!timingSafeEqualHex(digest, hmac)) return res.status(401).send('Invalid HMAC');
  next();
}

export function verifyProxy(req: Request, res: Response, next: NextFunction) {
  const signatureHeader = req.get('X-Shopify-Proxy-Signature');
  const rawQuery = req.originalUrl.split('?')[1] ?? '';
  const expected = crypto.createHmac('sha256', env.SHOPIFY_API_SECRET).update(rawQuery, 'utf8').digest('base64');
  if (!signatureHeader || !timingSafeEqualB64(expected, signatureHeader)) {
    return res.status(401).send('Invalid proxy signature');
  }
  next();
}
