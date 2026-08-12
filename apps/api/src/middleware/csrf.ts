import csrf from 'csurf';
import cookieParser from 'cookie-parser';
import express from 'express';

/**
 * CSRF protection middleware
 * Prevents Cross-Site Request Forgery attacks
 * Uses double-submit cookie pattern with HMAC
 */
const csrfProtection = csrf({
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
  },
  ignoreMethods: ['GET', 'HEAD', 'OPTIONS'],
});

/**
 * Initialize CSRF protection
 * Must be called before route setup
 */
export function initializeCsrf(app: express.Application): void {
  app.use(cookieParser());
  app.use(csrfProtection);

  // Provide CSRF token for form submissions
  app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
    res.locals.csrfToken = req.csrfToken();
    next();
  });
}

/**
 * Middleware to validate CSRF token on state-changing requests
 * Automatically validates from header or body
 */
export const validateCsrfToken = csrfProtection;

/**
 * Get CSRF token endpoint
 * Frontend calls this to get a fresh token before making requests
 */
export function getCsrfTokenRoute(
  req: express.Request,
  res: express.Response
): void {
  res.json({
    csrfToken: req.csrfToken(),
  });
}

/**
 * CSRF error handler
 * Catches CSRF validation errors and returns appropriate response
 */
export function csrfErrorHandler(
  err: any,
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  if (err.code === 'EBADCSRFTOKEN') {
    res.status(403).json({
      success: false,
      error: {
        code: 'CSRF_VALIDATION_FAILED',
        message: 'CSRF token validation failed. Please refresh the page and try again.',
      },
    });
    return;
  }

  next(err);
}

/**
 * Skip CSRF for API tokens and service accounts
 * Service-to-service communication uses API keys instead of sessions
 */
export function skipCsrfForApiTokens(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  // Skip CSRF for API key authentication (service accounts)
  if (req.headers['x-api-key']) {
    (csrfProtection as any).ignoreMethods = ['GET', 'HEAD', 'OPTIONS', 'POST', 'PUT', 'DELETE'];
  }
  next();
}
