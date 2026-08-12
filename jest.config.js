export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/packages', '<rootDir>/services', '<rootDir>/apps'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  transform: {
    '^.+\\.ts$': ['ts-jest', {
      useESM: true,
      tsconfig: {
        esModuleInterop: true,
      },
    }],
  },
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^@hrip/(.*)$': '<rootDir>/packages/$1/src',
    '^@hrip/domain$': '<rootDir>/packages/domain/src',
    '^@hrip/database$': '<rootDir>/packages/database/src',
    '^@hrip/auth$': '<rootDir>/packages/auth/src',
    '^@hrip/rules$': '<rootDir>/packages/rules/src',
    '^@hrip/audit$': '<rootDir>/packages/audit/src',
    '^@hrip/shared$': '<rootDir>/packages/shared/src',
  },
  collectCoverageFrom: [
    'packages/**/src/**/*.ts',
    'services/**/src/**/*.ts',
    'apps/**/src/**/*.ts',
    '!**/*.test.ts',
    '!**/node_modules/**',
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
};
