import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { Request, Response, NextFunction } from 'express';

const JWKS = createRemoteJWKSet(new URL('https://shopify.dev/apps/jwks.json'));

export async function verifySessionToken(req: Request, res: Response, next: NextFunction) {
  try {
    const auth = req.header('Authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Missing session token' });

    const { payload } = await jwtVerify(token, JWKS, {
      issuer: 'https://shopify.dev',
      audience: 'https://admin.shopify.com',
    });

    (req as any).shop = (payload.dest as string)?.replace(/^https?:\/\//, '');
    (req as any).sessionPayload = payload;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid session token' });
  }
}
