# HRIP REST API Documentation

## Overview

The HRIP API is a RESTful service built with Express.js, TypeScript, and PostgreSQL. All endpoints are versioned (`/api/v1/`) and require JWT authentication where specified.

## Base URL

```
http://localhost:3001/api/v1
```

## Authentication

### JWT-Based Authentication

Most endpoints require a valid JWT access token. Include the token in the `Authorization` header:

```
Authorization: Bearer <access_token>
```

### Getting Started

1. **Login** to obtain tokens
2. **Use access token** for API requests
3. **Refresh access token** when expired (using refresh token)
4. **Logout** to invalidate tokens

---

## Authentication Endpoints

### POST /auth/login

Authenticate user and receive access + refresh tokens.

**Request:**
```json
{
  "email": "analyst@hospital.local",
  "password": "SecurePass123"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "analyst@hospital.local",
      "firstName": "RCM",
      "lastName": "Analyst",
      "role": "analyst",
      "tenantId": "uuid"
    },
    "tokens": {
      "accessToken": "eyJhbGc...",
      "refreshToken": "eyJhbGc...",
      "expiresIn": 86400
    }
  }
}
```

**Errors:**
- `INVALID_CREDENTIALS` (401): Invalid email or password
- `USER_NOT_FOUND` (404): User does not exist
- `USER_INACTIVE` (403): User account is inactive

---

### POST /auth/refresh

Generate a new access token from a refresh token.

**Request:**
```json
{
  "refreshToken": "eyJhbGc..."
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGc...",
    "expiresIn": 86400
  }
}
```

**Errors:**
- `TOKEN_EXPIRED` (401): Refresh token has expired
- `INVALID_TOKEN` (401): Invalid refresh token

---

### POST /auth/logout

Log out the current user. Requires authentication.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Logged out successfully"
  }
}
```

---

### GET /auth/me

Get current authenticated user information.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "userId": "uuid",
      "email": "analyst@hospital.local",
      "tenantId": "uuid",
      "role": "analyst"
    }
  }
}
```

**Errors:**
- `UNAUTHORIZED` (401): Missing or invalid authentication

---

### POST /auth/verify

Verify that a JWT token is valid.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "valid": true,
    "user": {
      "userId": "uuid",
      "email": "analyst@hospital.local",
      "tenantId": "uuid",
      "role": "analyst"
    }
  }
}
```

---

## Error Handling

All error responses follow this format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details": {
      "field": "Additional error context"
    }
  }
}
```

### Common Error Codes

| Code | Status | Meaning |
|------|--------|---------|
| `UNAUTHORIZED` | 401 | Missing or invalid authentication |
| `INVALID_CREDENTIALS` | 401 | Wrong email or password |
| `TOKEN_EXPIRED` | 401 | JWT token has expired |
| `INVALID_TOKEN` | 401 | JWT token is invalid or tampered |
| `FORBIDDEN` | 403 | Authenticated but permission denied |
| `NOT_FOUND` | 404 | Resource not found |
| `VALIDATION_ERROR` | 400 | Request validation failed |
| `INTERNAL_SERVER_ERROR` | 500 | Server error |

---

## Role-Based Permissions

### Roles

- **analyst**: RCM analyst - can view and correct claims
- **manager**: RCM manager - can oversee analysts and create rules
- **admin**: System administrator - full access

### Permission Matrix

| Permission | Analyst | Manager | Admin |
|------------|---------|---------|-------|
| claims:view | ✓ | ✓ | ✓ |
| claims:create | ✓ | ✓ | ✓ |
| claims:edit | ✓ | ✓ | ✓ |
| claims:submit | | ✓ | ✓ |
| claims:assign | | ✓ | ✓ |
| claims:delete | | | ✓ |
| rules:view | ✓ | ✓ | ✓ |
| rules:create | | ✓ | ✓ |
| rules:edit | | ✓ | ✓ |
| rules:delete | | | ✓ |
| users:create | | | ✓ |
| users:edit | | | ✓ |
| users:delete | | | ✓ |
| audit:view | | ✓ | ✓ |
| integrations:manage | | | ✓ |

---

## Request/Response Format

### Successful Response

```json
{
  "success": true,
  "data": {
    // Response payload
  },
  "meta": {
    "timestamp": "2026-08-12T10:30:00.000Z",
    "requestId": "req_abc123"
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error description",
    "details": {}
  }
}
```

---

## Status Codes

- `200 OK`: Request successful
- `201 Created`: Resource created
- `204 No Content`: Request successful, no response body
- `400 Bad Request`: Invalid request parameters
- `401 Unauthorized`: Authentication required or failed
- `403 Forbidden`: Authenticated but not authorized
- `404 Not Found`: Resource not found
- `409 Conflict`: Resource already exists or conflict
- `500 Internal Server Error`: Server error

---

## Rate Limiting

Rate limiting is applied per IP address:

- **Authentication endpoints**: 5 requests per minute
- **General endpoints**: 100 requests per minute

Rate limit headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1629043200
```

---

## Pagination

List endpoints support pagination:

**Query Parameters:**
- `limit`: Number of items (default: 50, max: 100)
- `offset`: Number of items to skip (default: 0)
- `sort`: Field to sort by (default: created_at)
- `order`: 'asc' or 'desc' (default: desc)

**Response:**
```json
{
  "success": true,
  "data": {
    "items": [...],
    "pagination": {
      "total": 150,
      "limit": 50,
      "offset": 0,
      "hasMore": true
    }
  }
}
```

---

## Testing

### Login Test (cURL)

```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "analyst@hospital.local",
    "password": "analyst123456"
  }'
```

### Authenticated Request Test (cURL)

```bash
curl -X GET http://localhost:3001/api/v1/auth/me \
  -H "Authorization: Bearer <access_token>"
```

### Refresh Token Test (cURL)

```bash
curl -X POST http://localhost:3001/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "<refresh_token>"
  }'
```

---

## User Management Endpoints

### POST /users

Create a new user (admin only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "email": "newuser@hospital.local",
  "firstName": "Jane",
  "lastName": "Smith",
  "password": "SecurePass123",
  "role": "analyst"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "newuser@hospital.local",
      "firstName": "Jane",
      "lastName": "Smith",
      "role": "analyst",
      "status": "active",
      "createdAt": "2026-08-12T10:30:00.000Z",
      "updatedAt": "2026-08-12T10:30:00.000Z"
    }
  }
}
```

**Errors:**
- `CONFLICT` (409): User with email already exists
- `VALIDATION_ERROR` (400): Password too weak or invalid data
- `FORBIDDEN` (403): Not admin

---

### GET /users

List users in tenant (admin/manager).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `limit`: Number of users (default: 50, max: 100)
- `offset`: Number to skip (default: 0)
- `status`: Filter by 'active' or 'inactive'

**Response (200):**
```json
{
  "success": true,
  "data": {
    "users": [...],
    "pagination": {
      "total": 25,
      "limit": 50,
      "offset": 0,
      "hasMore": false
    }
  }
}
```

---

### GET /users/:id

Get specific user details.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "analyst@hospital.local",
      "firstName": "RCM",
      "lastName": "Analyst",
      "role": "analyst",
      "status": "active",
      "lastLogin": "2026-08-12T09:15:00.000Z",
      "createdAt": "2026-08-01T00:00:00.000Z",
      "updatedAt": "2026-08-12T10:30:00.000Z"
    }
  }
}
```

**Notes:**
- Users can view their own profile
- Only admins can view other users

---

### PUT /users/:id

Update user (admin only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "email": "newemail@hospital.local",
  "role": "manager",
  "status": "inactive"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": { /* updated user */ }
  }
}
```

---

### DELETE /users/:id

Delete user (admin only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "User deleted successfully"
  }
}
```

---

## Tenant Management Endpoints

### POST /tenants

Create a new tenant (admin only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "name": "Community Hospital"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "tenant": {
      "id": "uuid",
      "name": "Community Hospital",
      "status": "active",
      "createdAt": "2026-08-12T10:30:00.000Z",
      "updatedAt": "2026-08-12T10:30:00.000Z"
    }
  }
}
```

---

### GET /tenants

List all tenants (admin only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `limit`: Number of tenants (default: 50)
- `offset`: Number to skip (default: 0)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "tenants": [...],
    "pagination": {
      "total": 5,
      "limit": 50,
      "offset": 0,
      "hasMore": false
    }
  }
}
```

---

### GET /tenants/:id

Get specific tenant details (admin only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "tenant": {
      "id": "uuid",
      "name": "Community Hospital",
      "status": "active",
      "createdAt": "2026-08-01T00:00:00.000Z",
      "updatedAt": "2026-08-12T10:30:00.000Z"
    }
  }
}
```

---

### PUT /tenants/:id

Update tenant (admin only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "name": "Community Hospital - Updated",
  "status": "active"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "tenant": { /* updated tenant */ }
  }
}
```

---

### DELETE /tenants/:id

Delete tenant (admin only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Tenant deleted successfully"
  }
}
```

**Errors:**
- `VALIDATION_ERROR` (400): Tenant has existing users

---

## Next Endpoints (Sprint 3)

The following endpoints will be implemented in Sprint 3:

### Claims Endpoints
- `GET /claims` - List claims (with filters)
- `POST /claims` - Create claim from ingested data
- `GET /claims/{id}` - Get claim detail with all relationships
- `PUT /claims/{id}` - Update claim (soft corrections only)
- `GET /claims/{id}/findings` - Get validation findings
- `POST /claims/{id}/validate` - Manually trigger validation
- `GET /claims/{id}/history` - Get claim audit trail
- `POST /claims/{id}/notes` - Add claim note

### Queue Endpoints
- `GET /queue` - Get work queue (with filtering)
- `POST /queue/assign` - Assign claim to user
- `POST /queue/bulk-assign` - Bulk assign claims

### Rules Endpoints
- `GET /rules` - List rules (with filtering)
- `POST /rules` - Create rule (admin only)
- `PUT /rules/{id}` - Update rule (admin only)
- `DELETE /rules/{id}` - Delete rule (admin only)
- `GET /rules/{id}/versions` - Get rule version history

---

## Testing Endpoints

### Test Login Credentials

Use these credentials to test the API:

**Admin User:**
```bash
Email: admin@hospital.local
Password: admin123456
```

**Manager User:**
```bash
Email: manager@hospital.local
Password: manager123456
```

**Analyst User:**
```bash
Email: analyst@hospital.local
Password: analyst123456
```

### Test User Creation

```bash
curl -X POST http://localhost:3001/api/v1/users \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newanalyst@hospital.local",
    "firstName": "New",
    "lastName": "Analyst",
    "password": "SecurePass123",
    "role": "analyst"
  }'
```

### Test User List

```bash
curl -X GET "http://localhost:3001/api/v1/users?limit=10&offset=0" \
  -H "Authorization: Bearer <admin_token>"
```

---

**Last Updated:** 2026-08-12  
**Status:** Phase 1 - User & Tenant Management Complete
