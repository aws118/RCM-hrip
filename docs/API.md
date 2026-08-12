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

## Claims Management Endpoints

### POST /claims

Create a new claim.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "claimId": "CLM-2026-08-00001",
  "patientId": "uuid",
  "encounterId": "uuid",
  "payerId": "BCBS",
  "providerNPI": "1234567890",
  "billType": "11",
  "frequencyCode": "1",
  "admissionDate": "2026-08-01T00:00:00Z",
  "dischargeDate": "2026-08-05T00:00:00Z",
  "sourceSystem": "csv",
  "externalId": "ext123"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "claim": {
      "id": "uuid",
      "claimId": "CLM-2026-08-00001",
      "patientId": "uuid",
      "encounterId": "uuid",
      "payerId": "BCBS",
      "providerNPI": "1234567890",
      "billType": "11",
      "frequencyCode": "1",
      "admissionDate": "2026-08-01T00:00:00Z",
      "dischargeDate": "2026-08-05T00:00:00Z",
      "validationStatus": "pending",
      "workflowStatus": "DRAFT",
      "sourceSystem": "csv",
      "diagnoses": [],
      "procedures": [],
      "charges": [],
      "createdAt": "2026-08-12T10:30:00Z",
      "updatedAt": "2026-08-12T10:30:00Z"
    }
  }
}
```

---

### GET /claims

List claims with filtering and pagination.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `limit`: 1-100 (default: 50)
- `offset`: Pagination offset (default: 0)
- `status`: Filter by validation status (pending, passed, failed)
- `payer_id`: Filter by payer
- `workflow_status`: Filter by workflow status
- `assigned_to`: Filter by assigned user

**Response (200):**
```json
{
  "success": true,
  "data": {
    "claims": [...],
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

### GET /claims/:id

Get claim details with all relationships.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "claim": {
      "id": "uuid",
      "claimId": "CLM-2026-08-00001",
      "patientId": "uuid",
      "encounterId": "uuid",
      "payerId": "BCBS",
      "providerNPI": "1234567890",
      "billType": "11",
      "frequencyCode": "1",
      "admissionDate": "2026-08-01T00:00:00Z",
      "dischargeDate": "2026-08-05T00:00:00Z",
      "validationStatus": "pending",
      "workflowStatus": "DRAFT",
      "sourceSystem": "csv",
      "diagnoses": [
        {
          "id": "uuid",
          "code": "I10",
          "codeSystem": "ICD-10-CM",
          "description": "Essential hypertension",
          "diagnosisType": "primary",
          "sequenceNumber": 1,
          "presentOnAdmission": "Y"
        }
      ],
      "procedures": [
        {
          "id": "uuid",
          "code": "99285",
          "codeSystem": "CPT",
          "description": "Emergency evaluation",
          "serviceDate": "2026-08-01T00:00:00Z",
          "providerNPI": "1234567890",
          "units": 1,
          "modifiers": ["25"]
        }
      ],
      "charges": [
        {
          "id": "uuid",
          "chargeCode": "CH001",
          "description": "ER visit",
          "amount": 2500000,
          "units": 1,
          "rate": 2500000,
          "serviceDate": "2026-08-01T00:00:00Z"
        }
      ],
      "createdAt": "2026-08-12T10:30:00Z",
      "updatedAt": "2026-08-12T10:30:00Z"
    }
  }
}
```

---

### PUT /claims/:id

Update claim (soft corrections only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "payerId": "AETNA",
  "providerNPI": "9876543210"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "claim": { /* updated claim */ }
  }
}
```

---

### POST /claims/:id/diagnoses

Add diagnosis to claim.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "code": "E11",
  "codeSystem": "ICD-10-CM",
  "description": "Type 2 diabetes mellitus",
  "diagnosisType": "secondary",
  "sequenceNumber": 2,
  "presentOnAdmission": "Y"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "diagnosis": {
      "id": "uuid",
      "code": "E11",
      "codeSystem": "ICD-10-CM",
      "description": "Type 2 diabetes mellitus",
      "diagnosisType": "secondary",
      "sequenceNumber": 2,
      "presentOnAdmission": "Y"
    }
  }
}
```

---

### POST /claims/:id/procedures

Add procedure to claim.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "code": "93000",
  "codeSystem": "CPT",
  "description": "Electrocardiogram",
  "serviceDate": "2026-08-01T00:00:00Z",
  "providerNPI": "1234567890",
  "units": 1,
  "modifiers": ["26"]
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "procedure": {
      "id": "uuid",
      "code": "93000",
      "codeSystem": "CPT",
      "description": "Electrocardiogram",
      "serviceDate": "2026-08-01T00:00:00Z",
      "providerNPI": "1234567890",
      "units": 1,
      "modifiers": ["26"]
    }
  }
}
```

---

### POST /claims/:id/charges

Add charge to claim.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "chargeCode": "CH002",
  "description": "EKG service",
  "amount": 15000,
  "units": 1,
  "rate": 15000,
  "serviceDate": "2026-08-01T00:00:00Z"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "charge": {
      "id": "uuid",
      "chargeCode": "CH002",
      "description": "EKG service",
      "amount": 15000,
      "units": 1,
      "rate": 15000,
      "serviceDate": "2026-08-01T00:00:00Z"
    }
  }
}
```

---

### POST /claims/:id/notes

Add note to claim.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "text": "Verified patient coverage before submission",
  "noteType": "internal"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "note": {
      "id": "uuid",
      "claimId": "uuid",
      "authorId": "uuid",
      "text": "Verified patient coverage before submission",
      "noteType": "internal",
      "createdAt": "2026-08-12T10:30:00Z"
    }
  }
}
```

---

### GET /claims/:id/notes

Get all notes for claim.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "notes": [
      {
        "id": "uuid",
        "claimId": "uuid",
        "authorId": "uuid",
        "text": "Verified patient coverage",
        "noteType": "internal",
        "createdAt": "2026-08-12T10:30:00Z"
      }
    ]
  }
}
```

---

### POST /claims/:id/assign

Assign claim to user (manager/admin).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "userId": "analyst_user_id"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Claim assigned successfully"
  }
}
```

---

## Validation Findings Endpoints

### POST /claims/:claimId/findings

Create a validation finding for a claim.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "findingType": "CODING",
  "severity": "BLOCK",
  "title": "Invalid ICD-10 Code",
  "description": "Diagnosis code I10X is not valid.",
  "explanation": "I10X is not a valid ICD-10-CM code. Did you mean I10?",
  "evidence": "Code submitted: I10X. Valid code structure: I10",
  "recommendedAction": "Change I10X to I10 (Essential hypertension)",
  "ruleId": "ICD-VALIDITY-001",
  "ruleVersion": 1,
  "source": "deterministic",
  "relatedEntity": {
    "type": "diagnosis",
    "id": "diagnosis_uuid",
    "value": "I10X"
  }
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "finding": {
      "id": "uuid",
      "claimId": "uuid",
      "findingType": "CODING",
      "severity": "BLOCK",
      "title": "Invalid ICD-10 Code",
      "description": "Diagnosis code I10X is not valid.",
      "explanation": "I10X is not a valid ICD-10-CM code. Did you mean I10?",
      "evidence": "Code submitted: I10X. Valid code structure: I10",
      "recommendedAction": "Change I10X to I10 (Essential hypertension)",
      "ruleId": "ICD-VALIDITY-001",
      "ruleVersion": 1,
      "confidenceScore": 1.0,
      "source": "deterministic",
      "relatedEntity": {
        "type": "diagnosis",
        "id": "diagnosis_uuid",
        "value": "I10X"
      },
      "createdAt": "2026-08-12T10:30:00Z"
    }
  }
}
```

---

### GET /claims/:claimId/findings

Get all findings for a claim with optional filtering.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `severity`: Filter by PASS|WARNING|ERROR|BLOCK
- `finding_type`: Filter by finding type (CODING, DEMOGRAPHIC, etc.)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "findings": [
      {
        "id": "uuid",
        "claimId": "uuid",
        "findingType": "CODING",
        "severity": "BLOCK",
        "title": "Invalid ICD-10 Code",
        "description": "...",
        "explanation": "...",
        "evidence": "...",
        "recommendedAction": "...",
        "source": "deterministic",
        "createdAt": "2026-08-12T10:30:00Z"
      }
    ],
    "count": 1
  }
}
```

---

### GET /claims/:claimId/findings/summary

Get validation summary for a claim.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "summary": {
      "claimId": "uuid",
      "totalFindings": 5,
      "passCount": 2,
      "warningCount": 1,
      "errorCount": 1,
      "blockCount": 1,
      "canSubmit": false,
      "riskLevel": "CRITICAL",
      "blockingFindings": [
        {
          "id": "uuid",
          "findingType": "CODING",
          "severity": "BLOCK",
          "title": "Invalid ICD-10 Code",
          "description": "..."
        }
      ]
    }
  }
}
```

---

### GET /claims/:claimId/findings/readiness

Check if claim is ready for submission.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "readiness": {
      "isReady": false,
      "blockingIssues": [
        {
          "id": "uuid",
          "findingType": "CODING",
          "severity": "BLOCK",
          "title": "Invalid ICD-10 Code",
          "description": "..."
        }
      ],
      "warnings": [
        {
          "id": "uuid",
          "findingType": "DEMOGRAPHIC",
          "severity": "WARNING",
          "title": "Patient age unusual for diagnosis",
          "description": "..."
        }
      ],
      "message": "Claim has 1 blocking issue(s) that must be resolved before submission."
    }
  }
}
```

---

### POST /claims/:claimId/findings/bulk

Create multiple findings at once.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
[
  {
    "findingType": "CODING",
    "severity": "BLOCK",
    "title": "Invalid ICD-10 Code",
    "description": "...",
    "explanation": "...",
    "evidence": "...",
    "recommendedAction": "...",
    "source": "deterministic"
  },
  {
    "findingType": "DEMOGRAPHIC",
    "severity": "WARNING",
    "title": "Age mismatch",
    "description": "...",
    "explanation": "...",
    "evidence": "...",
    "recommendedAction": "...",
    "source": "deterministic"
  }
]
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "findings": [...],
    "count": 2
  }
}
```

---

### GET /claims/:claimId/findings/:findingId

Get a specific finding by ID.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "finding": {
      "id": "uuid",
      "claimId": "uuid",
      "findingType": "CODING",
      "severity": "BLOCK",
      "title": "Invalid ICD-10 Code",
      "description": "...",
      "explanation": "...",
      "evidence": "...",
      "recommendedAction": "...",
      "source": "deterministic",
      "createdAt": "2026-08-12T10:30:00Z"
    }
  }
}
```

---

### GET /claims/:claimId/findings/by-severity/:severity

Get findings filtered by severity level.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Path Parameters:**
- `severity`: PASS | WARNING | ERROR | BLOCK

**Response (200):**
```json
{
  "success": true,
  "data": {
    "findings": [...],
    "count": 3
  }
}
```

---

### GET /claims/:claimId/findings/by-type/:type

Get findings filtered by finding type.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Path Parameters:**
- `type`: CODING | DEMOGRAPHIC | COVERAGE | AUTHORIZATION | etc.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "findings": [...],
    "count": 2
  }
}
```

---

### DELETE /claims/:claimId/findings

Clear all findings for a claim.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Deleted 5 findings",
    "deletedCount": 5
  }
}
```

---

## Denial Prediction Endpoints (Phase 2)

### POST /claims/:claimId/denial-prediction

Predict denial probability for a claim based on validation findings and claim characteristics.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "prediction": {
      "id": "pred_uuid",
      "claimId": "uuid",
      "denialProbability": 0.65,
      "riskLevel": "HIGH",
      "riskExplanation": "This claim has a 65.0% estimated denial probability based on 3 risk factors...",
      "topRiskFactors": [
        {
          "name": "Missing provider NPI",
          "score": 0.25,
          "category": "provider",
          "explanation": "Claims without valid provider NPI are commonly denied"
        },
        {
          "name": "2 validation errors",
          "score": 0.30,
          "category": "validation",
          "explanation": "Coding or data quality issues"
        }
      ],
      "contributingFindings": ["finding_uuid_1", "finding_uuid_2"],
      "modelVersion": "1.0.0",
      "modelConfidence": 75,
      "createdAt": "2026-08-12T10:30:00Z"
    }
  }
}
```

---

### GET /claims/:claimId/denial-prediction

Retrieve stored denial prediction for a claim.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "prediction": { /* same structure as above */ }
  }
}
```

**Response (404):**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "No prediction found for this claim"
  }
}
```

---

### GET /claims/:claimId/denial-risk-factors

Get detailed risk analysis with actionable recommendations.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "analysis": {
      "claimId": "uuid",
      "denialProbability": 0.65,
      "riskLevel": "HIGH",
      "riskFactors": [
        {
          "name": "Missing provider NPI",
          "score": 0.25,
          "category": "provider",
          "explanation": "Claims without valid provider NPI are commonly denied"
        }
      ],
      "riskExplanation": "This claim has elevated denial risk...",
      "recommendations": [
        "Review and resolve all blocking validation issues before submission",
        "Verify provider credentials and NPI validity",
        "Confirm patient coverage and authorization status"
      ]
    }
  }
}
```

---

### POST /claims/:claimId/denial-outcome

Record actual claim outcome after payer response.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "outcomeStatus": "DENIED",
  "denialCode": "COB",
  "denialReason": "Claim is secondary to Blue Cross",
  "billedAmount": 25000,
  "paidAmount": 0,
  "deniedAmount": 25000,
  "responseDate": "2026-08-15T14:30:00Z"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Denial outcome recorded successfully",
    "claimId": "uuid"
  }
}
```

---

### GET /denial-analysis/stats

Get aggregated denial statistics for the tenant.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "stats": {
      "totalClaims": 342,
      "totalPredictions": 320,
      "highRiskClaims": 28,
      "denialStats": {
        "averageDenialProbability": 0.38,
        "riskDistribution": {
          "LOW": 180,
          "MEDIUM": 92,
          "HIGH": 38,
          "CRITICAL": 10
        },
        "actualDenials": {
          "totalDenials": 45,
          "totalDeniedAmount": 112500,
          "averageDeniedAmount": 2500,
          "denialRate": 0.13,
          "topDenialCodes": [
            {
              "code": "COB",
              "count": 12
            },
            {
              "code": "AUTH",
              "count": 8
            }
          ]
        }
      }
    }
  }
}
```

---

## RCM Workbench Endpoints (Phase 3)

### GET /workbench/queue

Get work queue with filtering and statistics.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `status`: Filter by PENDING|ASSIGNED|IN_PROGRESS|HOLD|COMPLETED
- `assignedTo`: Filter by user ID
- `priorityLevel`: Filter by HIGH|URGENT|NORMAL|LOW
- `limit`: Results per page (default 50)
- `offset`: Pagination offset

**Response (200):**
```json
{
  "success": true,
  "data": {
    "queue": {
      "items": [
        {
          "id": "queue_item_uuid",
          "claimId": "claim_uuid",
          "queueStatus": "ASSIGNED",
          "priorityLevel": "HIGH",
          "assignedTo": "analyst_uuid",
          "workflowStatus": "UNDER_REVIEW",
          "slaDueAt": "2026-08-14T10:30:00Z",
          "slaBreach": false,
          "reviewCount": 2,
          "correctionCount": 1
        }
      ],
      "total": 45,
      "stats": {
        "pending": 12,
        "assigned": 18,
        "inProgress": 10,
        "onHold": 3,
        "completed": 2,
        "slaBreach": 1
      }
    }
  }
}
```

---

### POST /claims/:claimId/assign

Assign claim to analyst.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "assignedTo": "analyst_uuid"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Claim assigned successfully",
    "claimId": "uuid"
  }
}
```

---

### POST /claims/:claimId/reassign

Reassign claim to different analyst.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "newAssignedTo": "new_analyst_uuid"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Claim reassigned successfully",
    "claimId": "uuid"
  }
}
```

---

### POST /claims/:claimId/workflow-status

Update claim workflow status.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "status": "UNDER_REVIEW"
}
```

**Status values:** NEW | UNDER_REVIEW | NEEDS_CORRECTION | READY_FOR_APPROVAL | APPROVED | REJECTED | SUBMITTED

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Workflow status updated",
    "claimId": "uuid"
  }
}
```

---

### POST /claims/:claimId/hold

Place claim on hold pending information.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "reason": "Waiting for authorization from payer"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Claim placed on hold",
    "claimId": "uuid"
  }
}
```

---

### POST /claims/:claimId/release

Release claim from hold.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Claim released from hold",
    "claimId": "uuid"
  }
}
```

---

### POST /claims/:claimId/request-approval

Request manager approval for corrected claim.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "reason": "Claim corrected and ready for review"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Approval requested",
    "claimId": "uuid"
  }
}
```

---

### POST /claims/:claimId/approve

Approve claim (manager only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "approvalReason": "All corrections made appropriately",
  "requiresCorrections": false,
  "requiredCorrections": []
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Claim approved",
    "claimId": "uuid"
  }
}
```

---

### POST /claims/:claimId/reject

Reject claim (manager only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "rejectionReason": "Diagnosis codes still invalid, please review ICD-10 codes"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Claim rejected",
    "claimId": "uuid"
  }
}
```

---

### POST /workbench/bulk-operation

Execute bulk operation on multiple claims.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "operationType": "BULK_ASSIGN",
  "filterCriteria": {
    "queueStatus": "PENDING",
    "priorityLevel": "HIGH"
  },
  "updatePayload": {
    "assignedTo": "manager_uuid"
  }
}
```

**Operation Types:** BULK_ASSIGN | BULK_UPDATE_STATUS | BULK_APPROVE | BULK_REJECT | BULK_HOLD | BULK_RELEASE

**Response (202):**
```json
{
  "success": true,
  "data": {
    "message": "Bulk operation queued for processing",
    "operationId": "batch_operation_uuid"
  }
}
```

---

## Revenue Leakage Detection Endpoints (Phase 4)

### GET /leakage/leakages

List detected revenue leakages with filtering.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `leakageType`: Filter by type (UNBILLED_PROCEDURE, MISSING_CHARGE, etc.)
- `status`: Filter by status (DETECTED, APPROVED_FOR_RECOVERY, RECOVERED, etc.)
- `severity`: Filter by HIGH|CRITICAL
- `minAmount`: Filter by minimum amount in cents
- `limit`: Results per page (default 50)
- `offset`: Pagination offset

**Response (200):**
```json
{
  "success": true,
  "data": {
    "leakages": [
      {
        "id": "leakage_uuid",
        "leakageType": "UNBILLED_PROCEDURE",
        "estimatedAmount": 45000,
        "severity": "HIGH",
        "confidenceScore": 0.95,
        "explanation": "Procedure CPT 93000 documented but no charge created",
        "status": "DETECTED",
        "encounterId": "encounter_uuid",
        "serviceDate": "2026-08-10T14:30:00Z",
        "createdAt": "2026-08-12T10:30:00Z"
      }
    ],
    "count": 23
  }
}
```

---

### POST /leakage/analyze-encounter/:encounterId

Analyze single encounter for revenue leakage.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "leakages": [
      {
        "id": "leakage_uuid",
        "leakageType": "UNBILLED_PROCEDURE",
        "estimatedAmount": 45000,
        "severity": "HIGH",
        "confidenceScore": 0.95,
        "explanation": "Procedure CPT 93000 documented but no charge created",
        "encounterId": "encounter_uuid",
        "serviceDate": "2026-08-10T14:30:00Z",
        "recoveryOptions": ["CREATE_NEW_CHARGE", "CREATE_AMENDMENT_CLAIM"]
      }
    ],
    "count": 2,
    "totalEstimatedAmount": 85000
  }
}
```

---

### POST /leakage/analyze-patient/:patientId

Analyze all encounters for patient to identify leakage.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "leakages": [...],
    "count": 8,
    "totalEstimatedAmount": 325000
  }
}
```

---

### POST /leakage/scan-missing-charges

Identify encounters with missing charges.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `days`: Threshold in days (default 30)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "leakages": [
      {
        "id": "leakage_uuid",
        "leakageType": "MISSING_CHARGE",
        "estimatedAmount": 15000,
        "severity": "HIGH",
        "explanation": "Encounter has no associated charges despite documented procedures",
        "encounterId": "encounter_uuid",
        "recoveryOptions": ["REVIEW_CLINICAL_RECORDS", "CREATE_CHARGES"]
      }
    ],
    "count": 5
  }
}
```

---

### POST /leakage/analyze-claim/:claimId

Analyze charges not included in claim.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "leakages": [
      {
        "id": "leakage_uuid",
        "leakageType": "CHARGE_NOT_CLAIMED",
        "estimatedAmount": 5000,
        "severity": "MEDIUM",
        "explanation": "Procedure CPT 99285 has a charge but was not included in claim",
        "recoveryOptions": ["SUBMIT_AMENDED_CLAIM", "SUBMIT_NEW_CLAIM"]
      }
    ],
    "count": 3,
    "totalEstimatedAmount": 15000
  }
}
```

---

### GET /leakage/report

Generate comprehensive leakage report with analysis and recommendations.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "report": {
      "totalEstimatedLeakage": 2450000,
      "totalRecovered": 850000,
      "recoveryPotential": 1600000,
      "byType": {
        "UNBILLED_PROCEDURE": {
          "count": 45,
          "amount": 1200000
        },
        "CHARGE_NOT_CLAIMED": {
          "count": 23,
          "amount": 850000
        },
        "MISSING_CHARGE": {
          "count": 12,
          "amount": 400000
        }
      },
      "bySeverity": {
        "CRITICAL": {
          "count": 5,
          "amount": 450000
        },
        "HIGH": {
          "count": 32,
          "amount": 1200000
        },
        "MEDIUM": {
          "count": 43,
          "amount": 800000
        }
      },
      "recommendations": [
        "Prioritize recovery of 5 critical items totaling $450k",
        "Implement billing workflow audit - 45 procedures documented but not charged",
        "Focus on claim submission process - 23 charges created but not claimed",
        "Recovery rate is 35% - implement structured recovery process"
      ]
    }
  }
}
```

---

### POST /leakage/:leakageId/approve-recovery

Approve recovery action for leakage item.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "recoveryMethod": "CREATE_AMENDMENT_CLAIM"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Recovery approved",
    "leakageId": "uuid"
  }
}
```

---

### POST /leakage/:leakageId/record-recovery

Record actual recovery of leakage item.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "recoveredAmount": 40500,
  "recoveryMethod": "AMENDED_CLAIM_PAID"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Recovery recorded",
    "leakageId": "uuid"
  }
}
```

---

## Healthcare Intelligence Platform Endpoints (Phase 5)

### GET /intelligence/dashboard-metrics

Get comprehensive real-time metrics across all operational phases.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "metrics": {
      "claimsMetrics": {
        "totalClaims": 342,
        "submittedClaims": 310,
        "paidClaims": 290,
        "deniedClaims": 20,
        "averageProcessingDays": 5,
        "submissionRate": 90.6,
        "paymentRate": 93.5
      },
      "denialMetrics": {
        "denialRate": 6.5,
        "averageRiskProbability": 0.38,
        "highRiskClaims": 28,
        "criticalRiskClaims": 5,
        "topDenialCodes": [
          {"code": "COB", "count": 12, "rate": 3.5},
          {"code": "AUTH", "count": 8, "rate": 2.3}
        ]
      },
      "leakageMetrics": {
        "totalDetectedLeakage": 245000,
        "totalRecoveredLeakage": 85000,
        "recoveryRate": 34.7,
        "highPriorityItems": 5
      },
      "workbenchMetrics": {
        "queueSize": 23,
        "averageTimeInQueue": 2.5,
        "slaBreach": 2,
        "approvalRate": 87.3
      },
      "financialMetrics": {
        "totalBilledAmount": 8500000,
        "totalPaidAmount": 7895000,
        "collectionRate": 92.9,
        "estimatedMonthlyRevenue": 425000,
        "leakageImpact": 2.88
      }
    }
  }
}
```

---

### GET /intelligence/executive-summary

Get high-level executive summary for dashboard.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "summary": {
      "snapshot": {
        "totalClaims": 342,
        "submissionRate": "90.6",
        "paymentRate": "93.5",
        "denialRate": "6.5",
        "collectionRate": "92.9"
      },
      "financialSummary": {
        "totalBilled": 8500000,
        "totalPaid": 7895000,
        "estimatedMonthlyRevenue": 425000,
        "leakagePercentage": "2.88"
      },
      "riskAssessment": {
        "highRiskClaims": 28,
        "criticalRiskClaims": 5,
        "slaBreach": 2,
        "queueBacklog": 23
      },
      "recoveryOpportunities": {
        "totalDetected": 245000,
        "recovered": 85000,
        "recoveryRate": "34.7",
        "highPriority": 5
      }
    }
  }
}
```

---

### GET /intelligence/insights

Get AI-generated insights and recommendations.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "insights": [
      {
        "id": "insight_uuid",
        "insightType": "TREND",
        "title": "Elevated Denial Rate Detected",
        "description": "Denial rate is 6.5%, below industry average of 12-15%",
        "severity": "LOW",
        "potentialImpact": 42500,
        "status": "NEW",
        "createdAt": "2026-08-12T10:30:00Z"
      },
      {
        "id": "insight_uuid",
        "insightType": "OPPORTUNITY",
        "title": "Significant Revenue Recovery Potential",
        "description": "$245,000 in detected leakage with 34.7% recovery rate",
        "severity": "HIGH",
        "potentialImpact": 122500,
        "status": "NEW",
        "createdAt": "2026-08-12T10:30:00Z"
      }
    ],
    "count": 4,
    "critical": 1
  }
}
```

---

### GET /intelligence/forecast/:metric

Get metric forecast with 30 and 90 day projections.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Path Parameters:**
- `metric`: denial_rate | recovery_rate | submission_rate

**Query Parameters:**
- `days`: Historical days to analyze (default 90)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "forecast": {
      "metric": "denial_rate",
      "current": 6.5,
      "projected30Days": 6.8,
      "projected90Days": 7.5,
      "trend": "DECLINING",
      "confidence": 0.65,
      "basis": "Based on 90 days of historical data with stable patterns"
    }
  }
}
```

---

### GET /intelligence/health-check

Get system health status and alerts.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "health": {
      "status": "HEALTHY",
      "score": 85,
      "issues": [
        "SLA breaches: 2 claims",
        "Queue backlog: 23 items pending"
      ]
    }
  }
}
```

---

## Next Endpoints (Future Phases)

The following endpoints will be implemented in future sprints:

### Validation Findings Endpoints
- `GET /claims/{id}/findings` - Get validation findings for claim
- `POST /claims/{id}/validate` - Manually trigger validation
- `GET /claims/{id}/history` - Get claim audit trail (validation events)

### Queue Endpoints
- `GET /queue` - Get work queue (with intelligent filtering)
- `POST /queue/bulk-assign` - Bulk assign claims to users
- `POST /queue/bulk-update-status` - Bulk update claim statuses

### Rules Endpoints
- `GET /rules` - List rules (with filtering)
- `POST /rules` - Create rule (admin only)
- `PUT /rules/{id}` - Update rule (admin only)
- `DELETE /rules/{id}` - Delete rule (admin only)
- `GET /rules/{id}/versions` - Get rule version history

### Analytics Endpoints
- `GET /analytics/dashboard` - Executive dashboard
- `GET /analytics/claims` - Claim analytics
- `GET /analytics/denials` - Denial analysis
- `GET /analytics/leakage` - Revenue leakage metrics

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
**Status:** Phase 1 - Claims API Complete
