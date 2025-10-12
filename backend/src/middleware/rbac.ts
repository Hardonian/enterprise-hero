import { Request, Response, NextFunction } from 'express';

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'USER';

const roleHierarchy: Record<UserRole, number> = {
  SUPER_ADMIN: 4,
  ADMIN: 3,
  MANAGER: 2,
  USER: 1,
};

interface AuthRequest extends Request {
  user?: {
    id: string;
    role: UserRole;
    enterpriseId: string;
  };
}

export function requireRole(minRole: UserRole) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    
    if (roleHierarchy[req.user.role] < roleHierarchy[minRole]) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    
    next();
  };
}
