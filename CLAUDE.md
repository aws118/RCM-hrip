# HRIP Development Guidelines

## Overview
Healthcare Revenue Intelligence Platform (HRIP) is a production-grade healthcare system that must handle PHI (Protected Health Information) with care.

## Key Principles

### 1. Code Quality
- **TypeScript Strict Mode**: All code must pass strict type checking
- **No `any`**: Avoid `any` types; use union types or generics
- **SOLID Principles**: Single Responsibility, Open/Closed, etc.
- **DRY**: Don't Repeat Yourself; extract reusable logic
- **Comments**: Only for WHY, not WHAT; code should be self-documenting

### 2. Security First
- Never log PHI: MRN, SSN, full names in logs
- Always validate input at system boundaries
- Never hard-code credentials or secrets
- Use parameterized queries to prevent SQL injection
- Encrypt sensitive data at rest
- Audit all claim modifications
- No credentials in git history

### 3. Healthcare Context
- **Human-in-the-Loop**: AI recommendations, not autonomous actions for critical decisions
- **Immutable Audit**: Every change must be logged and immutable from UI
- **No Direct EHR Modification**: TrakCare is read-only; we enhance, not replace
- **Regulatory**: Design for HIPAA, state medical board rules, insurance regulations

### 4. Maintainability
- **Modular**: Keep services, packages, and concerns separated
- **Configuration**: Use database-driven rules, not hard-coded logic
- **Documentation**: Explain architecture, API, and non-obvious decisions
- **Testing**: >80% coverage; test business logic, not framework code
- **Consistency**: Follow existing patterns in the codebase

## Project Structure Rules

### Package Names
- Use kebab-case: `@hrip/claim-scrubber`, not `@hrip/claimScrubber`
- Internal packages use `@hrip/` prefix
- Public packages (if any) use full package name

### File Organization
```
package/src/
├── index.ts          # Main export
├── types.ts          # Type definitions (if needed)
├── errors.ts         # Error classes
├── utils.ts or /utils/ # Utility functions
├── services/         # Business logic
├── repositories/     # Data access
├── middleware/       # Express middleware
└── __tests__/        # Test files adjacent to source
```

### Naming Conventions
- **Files**: kebab-case for files (`.ts`, not `.TS`)
- **Variables/Functions**: camelCase
- **Classes**: PascalCase
- **Constants**: UPPER_SNAKE_CASE
- **Interfaces**: PascalCase, prefix with `I` if needed for clarity

### Exports
- Export from `index.ts` barrel files for public APIs
- Keep implementation details private
- One default export per file (or all named exports)

## Development Workflow

### 1. Before Coding
- Read [PHASE-01-AI-CLAIM-SCRUBBER.md](./PHASE-01-AI-CLAIM-SCRUBBER.md) for scope
- Check [ARCHITECTURE.md](./ARCHITECTURE.md) for patterns
- Look for similar code to maintain consistency

### 2. While Coding
- Run `pnpm type-check` to verify types
- Run `pnpm lint` to check code quality
- Write tests alongside implementation
- Commit frequently with clear messages

### 3. Before Committing
- Run `pnpm format` to auto-format code
- Verify all tests pass: `pnpm test`
- Remove debug logs and commented code
- Review for security issues (no credentials, PHI leaks)

### 4. Git Workflow
```bash
git checkout -b feature/your-feature
# Make changes, test, format
git add .
git commit -m "Implement [feature]: brief description"
git push origin feature/your-feature
# Create PR for review
```

## Testing Requirements

### Unit Tests
- Test pure functions and business logic
- Mock external dependencies
- Aim for >80% coverage
- Test edge cases: empty input, null, invalid data

### Integration Tests
- Test against actual database (use test database)
- Test full workflows: ingest → validate → findings
- Use factories or fixtures for test data

### What NOT to Test
- Third-party library behavior (assume it works)
- Framework features (Express routing, Next.js)
- Trivial getters/setters

### Example Structure
```typescript
describe('ClaimValidator', () => {
  describe('validateCoding', () => {
    it('should reject invalid ICD code', () => {
      const claim = createTestClaim({ diagnosis: 'INVALID' });
      const findings = validator.validate(claim);
      expect(findings).toContainFinding('ICD_VALIDITY');
    });
  });
});
```

## API Design

### HTTP Methods
- `GET`: Retrieve resource
- `POST`: Create new resource
- `PUT`: Replace entire resource
- `PATCH`: Update specific fields
- `DELETE`: Remove resource

### Status Codes
- `200`: OK
- `201`: Created
- `204`: No Content
- `400`: Bad Request (validation error)
- `401`: Unauthorized (not authenticated)
- `403`: Forbidden (authenticated but no permission)
- `404`: Not Found
- `409`: Conflict (duplicate, state mismatch)
- `500`: Internal Server Error

### Response Format
```json
{
  "success": true,
  "data": { /* ... */ },
  "meta": {
    "timestamp": "2026-08-12T10:30:00Z",
    "requestId": "req_abc123"
  }
}
```

### Error Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid claim data",
    "details": {
      "field": "diagnoses",
      "reason": "Must contain at least one diagnosis"
    }
  }
}
```

## Database Guidelines

### Migrations
- One migration per feature
- Migrations are immutable once deployed
- Include rollback in `down()` function
- Use descriptive names: `001_create_claims_table.ts`

### Queries
- Use parameterized queries (Knex) to prevent SQL injection
- Add indexes on frequently queried columns
- Avoid N+1 queries; use joins when needed
- Keep transaction scope small

### Schema Rules
- Use `uuid` for primary keys (via ULID)
- Use `timestamp` for created_at/updated_at (auto-set)
- Use `jsonb` for flexible data (rules, findings)
- Use `bigint` for amounts (store as cents to avoid float issues)
- Mark sensitive columns (PHI) for encryption

## Error Handling

### Custom Errors
```typescript
throw new ValidationError('Invalid claim', {
  field: 'diagnosis',
  value: 'I10X',
  reason: 'Not a valid ICD-10 code'
});
```

### Error Propagation
- Catch errors at controller/handler level
- Convert to HTTP responses
- Log with context (userId, claimId, etc.) but not sensitive data
- Never expose internal error details to client

### Try-Catch Pattern
```typescript
try {
  const result = await riskyOperation();
} catch (error) {
  if (error instanceof ValidationError) {
    // Handle expected error
  } else {
    logger.error('Unexpected error', { error });
    throw new InternalServerError('Operation failed');
  }
}
```

## Logging Guidelines

### Structured Logging
```typescript
logger.info('Claim processed', {
  claimId: claim.id,        // Identifier
  status: 'validated',      // What happened
  findingsCount: 5,         // Context
  // ❌ DON'T: patientName, mrn, diagnoses
});
```

### Log Levels
- `debug`: Development troubleshooting
- `info`: Important events (claim created, validation done)
- `warn`: Unexpected but recoverable (retry failed, timeout)
- `error`: Unrecoverable problems (crash, data loss risk)

### No PHI in Logs
- ❌ patient name, MRN, diagnoses, procedures, insurance ID
- ✅ claim ID, patient ID (ULID), event type, counts

## Feature Development Checklist

- [ ] Review scope in PHASE-01-AI-CLAIM-SCRUBBER.md
- [ ] Design API endpoints and types
- [ ] Create database schema/migration
- [ ] Implement business logic with tests
- [ ] Create REST endpoints with validation
- [ ] Add authentication/authorization checks
- [ ] Implement audit logging
- [ ] Document in API docs
- [ ] Test manually (if UI involved)
- [ ] Code review and address feedback
- [ ] Merge and verify in dev environment

## Deployment Safety

### Pre-Deployment Checklist
- [ ] All tests passing
- [ ] No security vulnerabilities (no hardcoded secrets, PHI in logs)
- [ ] Database migrations tested
- [ ] Audit logging verified
- [ ] Error handling covers edge cases
- [ ] Documentation updated
- [ ] Performance acceptable (no N+1 queries)

### Production Deployment
- Use blue-green or canary deployment
- Monitor for errors in real-time
- Have rollback plan ready
- Database backups before migrations
- Secrets in secure vault, never in code

## Communication

### Code Review Feedback
- Be specific: point to line numbers
- Explain WHY, not just WHAT
- Suggest alternatives, don't demand
- Approve once concerns are addressed

### Documentation
- Keep README.md up to date
- Document non-obvious architectural decisions
- API docs automatically generated from OpenAPI spec
- Architecture decisions in ADRs (future)

## Red Lines (Never Do This)

1. ❌ Commit credentials or secrets
2. ❌ Hard-code patient data in tests
3. ❌ Modify TrakCare database directly
4. ❌ Log full PHI (MRN, SSN, names)
5. ❌ Disable security checks in tests
6. ❌ Use `any` type without justification
7. ❌ Deploy without testing migrations
8. ❌ Silence errors without logging
9. ❌ Auto-modify critical claim data
10. ❌ Skip audit trail for state changes

## Questions?

- **Architecture**: See [ARCHITECTURE.md](./ARCHITECTURE.md)
- **Phase 1 Scope**: See [PHASE-01-AI-CLAIM-SCRUBBER.md](./PHASE-01-AI-CLAIM-SCRUBBER.md)
- **API Design**: See [docs/API.md](./docs/API.md)
- **TrakCare Integration**: See [docs/TRAKCARE-INTEGRATION.md](./docs/TRAKCARE-INTEGRATION.md)

---

**Last Updated**: 2026-08-12  
**Status**: Active
