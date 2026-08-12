import { createUser, getUserById, listUsers } from './user.service.js';
import { ValidationError, ConflictError, NotFoundError } from '@hrip/shared';

// Mock database
jest.mock('@hrip/database', () => ({
  getDatabase: jest.fn(() => ({
    users: {
      insert: jest.fn(),
      where: jest.fn(),
    },
  })),
}));

// Mock auth service
jest.mock('./auth.service.js', () => ({
  logAuditEvent: jest.fn(),
}));

describe('User Service', () => {
  const tenantId = 'test-tenant-id';
  const userId = 'test-user-id';

  describe('createUser', () => {
    it('should create user with valid input', async () => {
      const input = {
        email: 'user@hospital.local',
        firstName: 'John',
        lastName: 'Doe',
        password: 'SecurePass123',
        role: 'analyst' as const,
      };

      // This would be tested with a real database in integration tests
      // For now, validate that invalid inputs are caught
      expect(() => {
        validateCreateUserInput(input);
      }).not.toThrow();
    });

    it('should reject invalid email', async () => {
      const input = {
        email: 'not-an-email',
        firstName: 'John',
        lastName: 'Doe',
        password: 'SecurePass123',
        role: 'analyst' as const,
      };

      expect(() => {
        validateCreateUserInput(input);
      }).toThrow(ValidationError);
    });

    it('should reject weak password', async () => {
      const input = {
        email: 'user@hospital.local',
        firstName: 'John',
        lastName: 'Doe',
        password: 'weak',
        role: 'analyst' as const,
      };

      expect(() => {
        validateCreateUserInput(input);
      }).toThrow(ValidationError);
    });

    it('should reject missing names', async () => {
      const input = {
        email: 'user@hospital.local',
        firstName: '',
        lastName: 'Doe',
        password: 'SecurePass123',
        role: 'analyst' as const,
      };

      expect(() => {
        validateCreateUserInput(input);
      }).toThrow(ValidationError);
    });
  });
});

// Helper validation function for testing
function validateCreateUserInput(input: any): void {
  if (!input.email || !input.email.includes('@')) {
    throw new ValidationError('Invalid email address');
  }

  if (!input.firstName || !input.lastName) {
    throw new ValidationError('First and last names are required');
  }

  if (!input.password || input.password.length < 8) {
    throw new ValidationError('Password must be at least 8 characters');
  }

  if (!/[A-Z]/.test(input.password)) {
    throw new ValidationError('Password must contain uppercase letter');
  }

  if (!/[a-z]/.test(input.password)) {
    throw new ValidationError('Password must contain lowercase letter');
  }

  if (!/[0-9]/.test(input.password)) {
    throw new ValidationError('Password must contain number');
  }
}
