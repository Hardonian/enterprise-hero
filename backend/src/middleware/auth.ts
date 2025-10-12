import type { Request, Response, NextFunction } from 'express';
import type { AuthChecker } from 'type-graphql';

export function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  // TODO: Replace with real auth (JWT/session). For now anonymous.
  (req as any).user = null;
  next();
}

// TypeGraphQL auth checker (used by buildSchema)
export const authChecker: AuthChecker = ({ context }) => {
  // Allow all queries by default; tighten when you add roles.
  return true;
};
