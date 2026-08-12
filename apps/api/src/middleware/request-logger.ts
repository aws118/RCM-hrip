import type { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export interface RequestWithId extends Request {
  id: string;
  startTime: number;
}

export function requestLogger(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): void {
  // Add request ID and start time
  req.id = uuidv4();
  req.startTime = Date.now();

  // Log request
  console.log(
    `[${new Date().toISOString()}] ${req.method} ${req.path} (${req.id})`
  );

  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - req.startTime;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.path} - ${res.statusCode} (${duration}ms) (${req.id})`
    );
  });

  next();
}
