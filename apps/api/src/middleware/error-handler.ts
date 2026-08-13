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
  // Log full error with stack trace for debugging
  console.error('Error:', error);

  let response: ErrorResponse = {
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    },
  };

  // Handle authentication errors with details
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

  // Handle regular errors
  if (error instanceof Error) {
    // Only expose error details in development, never in production
    if (process.env.NODE_ENV === 'development') {
      response.error.message = error.message;
      response.error.details = {
        stack: error.stack,
      };
    } else {
      // In production, always mask error messages to prevent information leakage
      response.error.message = 'An unexpected error occurred';
    }
  }

  res.status(500).json(response);
}
