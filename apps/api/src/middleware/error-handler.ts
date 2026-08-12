import type { Request, Response, NextFunction } from 'express';
import { AuthError } from '@hrip/auth';

interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('Error:', error);

  let response: ErrorResponse = {
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    },
  };

  if (error instanceof AuthError) {
    response = {
      success: false,
      error: {
        code: error.code,
        message: error.message,
      },
    };
    res.status(error.statusCode).json(response);
    return;
  }

  if (error instanceof Error) {
    // Don't expose internal error messages in production
    if (process.env.NODE_ENV === 'development') {
      response.error.message = error.message;
      response.error.details = {
        stack: error.stack,
      };
    }
  }

  res.status(500).json(response);
}
