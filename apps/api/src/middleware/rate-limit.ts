import rateLimit, { RateLimitRequestHandler } from 'express-rate-limit';

/**
 * Authentication rate limiter
 * Prevents brute force attacks on login and refresh endpoints
 * 5 attempts per 15 minutes, resets on successful authentication
 */
export const authLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts max
  skipSuccessfulRequests: true, // Don't count successful attempts
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false, // Disable X-RateLimit-* headers
  message: 'Too many authentication attempts. Please try again after 15 minutes.',
  keyGenerator: (req) => {
    // Rate limit by email to prevent enumeration
    return req.body?.email || req.ip;
  },
});

/**
 * Password reset rate limiter
 * Prevents abuse of password reset functionality
 * 3 attempts per hour
 */
export const passwordResetLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 attempts max
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many password reset attempts. Please try again after 1 hour.',
  keyGenerator: (req) => req.body?.email || req.ip,
});

/**
 * General API rate limiter
 * Standard rate limiting for all API endpoints
 * 100 requests per minute per user/IP
 */
export const generalLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  skipFailedRequests: false, // Count failed requests too
  keyGenerator: (req) => req.auth?.userId || req.ip,
});

/**
 * Bulk operation rate limiter
 * Prevents DoS via bulk operations
 * 10 bulk operations per hour per user
 */
export const bulkOperationLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 operations max
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many bulk operations. Please try again after 1 hour.',
  keyGenerator: (req) => req.auth?.userId || req.ip,
});

/**
 * Strict rate limiter for sensitive endpoints
 * Creates/deletes resources
 * 20 requests per hour per user
 */
export const strictLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 requests per hour
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.auth?.userId || req.ip,
});
