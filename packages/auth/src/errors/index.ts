export class AuthError extends Error {
  constructor(
    public code: string,
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export class UnauthorizedError extends AuthError {
  constructor(message = 'Unauthorized') {
    super('UNAUTHORIZED', 401, message);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AuthError {
  constructor(message = 'Forbidden') {
    super('FORBIDDEN', 403, message);
    this.name = 'ForbiddenError';
  }
}

export class InvalidCredentialsError extends AuthError {
  constructor(message = 'Invalid email or password') {
    super('INVALID_CREDENTIALS', 401, message);
    this.name = 'InvalidCredentialsError';
  }
}

export class TokenExpiredError extends AuthError {
  constructor(message = 'Token has expired') {
    super('TOKEN_EXPIRED', 401, message);
    this.name = 'TokenExpiredError';
  }
}

export class InvalidTokenError extends AuthError {
  constructor(message = 'Invalid token') {
    super('INVALID_TOKEN', 401, message);
    this.name = 'InvalidTokenError';
  }
}

export class UserNotFoundError extends AuthError {
  constructor(email: string) {
    super('USER_NOT_FOUND', 404, `User ${email} not found`);
    this.name = 'UserNotFoundError';
  }
}

export class UserInactiveError extends AuthError {
  constructor(message = 'User account is inactive') {
    super('USER_INACTIVE', 403, message);
    this.name = 'UserInactiveError';
  }
}

export class PermissionDeniedError extends AuthError {
  constructor(resource: string, action: string) {
    super(
      'PERMISSION_DENIED',
      403,
      `Permission denied for ${action} on ${resource}`
    );
    this.name = 'PermissionDeniedError';
  }
}
