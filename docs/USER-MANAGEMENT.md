# User & Tenant Management API Documentation

## Overview

The User & Tenant Management API provides comprehensive functionality for administering application users and hospital tenant organizations. All endpoints require authentication and appropriate role-based permissions.

## Architecture

### Data Layer
- **UserRepository**: CRUD operations for user records
- **TenantRepository**: CRUD operations for tenant records

### Service Layer
- **UserService**: Business logic for user management (validation, audit, etc.)
- **TenantService**: Business logic for tenant management

### API Layer
- **UserRouter**: Express routes for user endpoints
- **TenantRouter**: Express routes for tenant endpoints
- **Authentication Middleware**: JWT verification and RBAC checks

## User Management

### User Model

```typescript
interface User {
  id: string;                    // ULID
  tenantId: string;              // Foreign key to tenant
  email: string;                 // Unique per tenant
  firstName: string;
  lastName: string;
  passwordHash: string;          // bcryptjs hash
  role: 'admin' | 'manager' | 'analyst';
  status: 'active' | 'inactive';
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}
```

### User Roles & Permissions

#### Admin
- Full system access
- Can create/edit/delete users
- Can create/edit/delete tenants
- Can manage rules and integrations
- Can view audit logs

#### Manager
- Can view and manage team claims
- Can submit claims for processing
- Can create and edit validation rules
- Can view audit logs
- Cannot create users or tenants

#### Analyst
- Can view claims
- Can correct claims (soft corrections only)
- Can view findings and recommendations
- Cannot create users, rules, or submit claims

### Creating Users

```bash
curl -X POST http://localhost:3001/api/v1/users \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "analyst@hospital.local",
    "firstName": "John",
    "lastName": "Doe",
    "password": "SecurePass123",
    "role": "analyst"
  }'
```

**Password Requirements:**
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number

### Listing Users

```bash
curl -X GET "http://localhost:3001/api/v1/users?limit=50&offset=0&status=active" \
  -H "Authorization: Bearer <admin_token>"
```

**Filter Options:**
- `limit`: 1-100 (default: 50)
- `offset`: Pagination offset (default: 0)
- `status`: 'active' or 'inactive' (optional)

### Getting User Details

```bash
curl -X GET http://localhost:3001/api/v1/users/:id \
  -H "Authorization: Bearer <token>"
```

**Notes:**
- Users can view their own profile
- Only admins can view other users

### Updating Users

```bash
curl -X PUT http://localhost:3001/api/v1/users/:id \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Jane",
    "role": "manager",
    "status": "inactive"
  }'
```

**Updatable Fields:**
- email
- firstName
- lastName
- role
- status

### Deleting Users

```bash
curl -X DELETE http://localhost:3001/api/v1/users/:id \
  -H "Authorization: Bearer <admin_token>"
```

**Constraints:**
- Only admins can delete users
- Audit log entry created
- User account is physically deleted

## Tenant Management

### Tenant Model

```typescript
interface Tenant {
  id: string;                    // ULID
  name: string;                  // Unique
  status: 'active' | 'inactive';
  createdAt: Date;
  updatedAt: Date;
}
```

### Creating Tenants

```bash
curl -X POST http://localhost:3001/api/v1/tenants \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Community Hospital"
  }'
```

### Listing Tenants

```bash
curl -X GET "http://localhost:3001/api/v1/tenants?limit=50&offset=0" \
  -H "Authorization: Bearer <admin_token>"
```

### Getting Tenant Details

```bash
curl -X GET http://localhost:3001/api/v1/tenants/:id \
  -H "Authorization: Bearer <admin_token>"
```

### Updating Tenants

```bash
curl -X PUT http://localhost:3001/api/v1/tenants/:id \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Community Hospital - Updated",
    "status": "active"
  }'
```

### Deleting Tenants

```bash
curl -X DELETE http://localhost:3001/api/v1/tenants/:id \
  -H "Authorization: Bearer <admin_token>"
```

**Constraints:**
- Tenant must have no users
- Audit log entry created

## Multi-Tenancy

### Data Isolation

All user-related data is scoped by `tenant_id`:
- Users are unique per tenant (same email can exist in different tenants)
- Queries automatically filter by user's tenant
- Cross-tenant access is prevented at the application level

### Isolation Enforcement

```typescript
// Example: Always filter by tenant
const user = await userRepo.findById(userId, tenantId);

// Cannot access users from other tenants
const otherTenant = await userRepo.findById(userId, differentTenantId); // Returns null
```

## Audit Logging

Every user and tenant operation is logged:

```json
{
  "userId": "user_id",
  "tenantId": "tenant_id",
  "action": "user_created",
  "entityType": "user",
  "entityId": "new_user_id",
  "before": null,
  "after": {
    "email": "user@hospital.local",
    "role": "analyst"
  },
  "timestamp": "2026-08-12T10:30:00Z"
}
```

### Logged Actions

| Action | When |
|--------|------|
| `user_created` | User account created |
| `user_updated` | User details modified |
| `user_deleted` | User account deleted |
| `user_password_changed` | User password changed |
| `tenant_created` | Tenant created |
| `tenant_updated` | Tenant details modified |
| `tenant_deleted` | Tenant deleted |

## Validation

### User Validation

| Field | Rules |
|-------|-------|
| email | Must be valid email, unique per tenant |
| firstName | Non-empty, at least 1 character |
| lastName | Non-empty, at least 1 character |
| password | 8+ chars, uppercase, lowercase, number |
| role | Must be admin, manager, or analyst |
| status | Must be active or inactive |

### Tenant Validation

| Field | Rules |
|-------|-------|
| name | Non-empty, unique across system |
| status | Must be active or inactive |

## Error Handling

### Common Errors

| Error | Status | Cause |
|-------|--------|-------|
| `UNAUTHORIZED` | 401 | Missing or invalid JWT token |
| `FORBIDDEN` | 403 | Insufficient permissions for action |
| `NOT_FOUND` | 404 | User or tenant doesn't exist |
| `CONFLICT` | 409 | Email already exists in tenant |
| `VALIDATION_ERROR` | 400 | Invalid input data |

### Example Error Response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Password does not meet strength requirements",
    "details": {
      "errors": [
        "Password must contain at least one uppercase letter",
        "Password must contain at least one number"
      ]
    }
  }
}
```

## Security Considerations

### Password Security
- Passwords are hashed with bcryptjs (12 rounds)
- Never logged or exposed in responses
- Enforced minimum strength requirements

### Access Control
- All endpoints require valid JWT token
- Role-based permissions enforced
- Tenant isolation at database level

### Audit Trail
- All modifications logged immutably
- Includes before/after state
- User, timestamp, and action recorded

## Performance

### Indexing Strategy

**Indexed Columns:**
- users.email (for login lookups)
- users.tenant_id (for tenant isolation)
- users.status (for filtering)
- tenants.name (for uniqueness)

**Expected Query Performance:**
- Get user by ID: <5ms
- List users: <100ms (for 50 users)
- Search by email: <5ms

### Pagination

All list endpoints support pagination:
- Maximum 100 items per page
- Default 50 items per page
- Use `offset` for paging

## Integration with Other Services

### Auth Service Integration
- User passwords verified via auth service
- Login audit events logged
- Token validation uses user context

### Database Integration
- Uses Knex.js query builder
- Parameterized queries prevent SQL injection
- Foreign keys enforce referential integrity

## Testing

### Unit Tests

```bash
# Run user service tests
pnpm test apps/api/src/services/user.service.test.ts

# Run repository tests
pnpm test apps/api/src/repositories/user.repository.test.ts
```

### Integration Tests (Future)

```bash
# Run with test database
NODE_ENV=test pnpm test
```

### Manual Testing

```bash
# 1. Login as admin
TOKEN=$(curl -s -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@hospital.local","password":"admin123456"}' \
  | jq -r '.data.tokens.accessToken')

# 2. Create new user
curl -X POST http://localhost:3001/api/v1/users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@hospital.local",
    "firstName": "Test",
    "lastName": "User",
    "password": "TestPass123",
    "role": "analyst"
  }'

# 3. List users
curl -X GET http://localhost:3001/api/v1/users \
  -H "Authorization: Bearer $TOKEN"
```

---

**Last Updated:** 2026-08-12  
**Status:** Phase 1 Complete
