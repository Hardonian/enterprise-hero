import type { Request, Response, NextFunction } from 'express';
export function ok(_req:Request,res:Response){ res.status(200).json({ok:true}); }
export function rawCapture(req:Request,_res:Response,next:NextFunction){
  (req as any).rawBodyBuffer = Buffer.from('');
  next();
}
