import {
  generateAccessToken,
  generateTokenPair,
  verifyAccessToken,
  getTokenExpiry,
  InvalidTokenError,
  TokenExpiredError,
} from './index.js';

describe('JWT Utilities', () => {
  const testPayload = {
    userId: 'test-user-id',
    email: 'test@example.com',
    tenantId: 'test-tenant-id',
    role: 'analyst' as const,
  };

  describe('generateAccessToken', () => {
    it('should generate a valid JWT token', () => {
      const token = generateAccessToken(testPayload);
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3); // JWT has 3 parts
    });

    it('should create token with correct payload', () => {
      const token = generateAccessToken(testPayload);
      const verified = verifyAccessToken(token);
      expect(verified.userId).toBe(testPayload.userId);
      expect(verified.email).toBe(testPayload.email);
      expect(verified.tenantId).toBe(testPayload.tenantId);
      expect(verified.role).toBe(testPayload.role);
    });
  });

  describe('generateTokenPair', () => {
    it('should generate access and refresh tokens', () => {
      const pair = generateTokenPair(testPayload);
      expect(pair.accessToken).toBeDefined();
      expect(pair.refreshToken).toBeDefined();
      expect(pair.expiresIn).toBeDefined();
      expect(pair.expiresIn).toBeGreaterThan(0);
    });

    it('should have different access and refresh tokens', () => {
      const pair = generateTokenPair(testPayload);
      expect(pair.accessToken).not.toBe(pair.refreshToken);
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify a valid token', () => {
      const token = generateAccessToken(testPayload);
      const verified = verifyAccessToken(token);
      expect(verified.userId).toBe(testPayload.userId);
    });

    it('should reject invalid token format', () => {
      expect(() => verifyAccessToken('invalid.token')).toThrow(InvalidTokenError);
    });

    it('should reject tampered token', () => {
      const token = generateAccessToken(testPayload);
      const tampered = token.slice(0, -1) + 'x';
      expect(() => verifyAccessToken(tampered)).toThrow(InvalidTokenError);
    });
  });

  describe('getTokenExpiry', () => {
    it('should return token expiry date', () => {
      const token = generateAccessToken(testPayload);
      const expiry = getTokenExpiry(token);
      expect(expiry).toBeInstanceOf(Date);
      expect(expiry!.getTime()).toBeGreaterThan(Date.now());
    });

    it('should return null for invalid token', () => {
      const expiry = getTokenExpiry('invalid.token');
      expect(expiry).toBeNull();
    });
  });
});
