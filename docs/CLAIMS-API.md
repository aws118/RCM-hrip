# Claims API Documentation

## Overview

The Claims API provides comprehensive CRUD operations for managing healthcare claims, including support for diagnoses, procedures, charges, notes, and assignments. It integrates with the validation engine and audit system for complete claim lifecycle management.

## Core Entities

### Claim
The central claim record containing header information and relationships to diagnoses, procedures, and charges.

**Fields:**
- `id`: ULID claim identifier
- `claimId`: External claim identifier (unique per tenant)
- `patientId`: Reference to patient
- `encounterId`: Reference to clinical encounter
- `payerId`: Insurance payer identifier
- `providerNPI`: Provider National Provider Identifier
- `billType`: UB-04 bill type code
- `frequencyCode`: Claim frequency code
- `admissionDate`: Encounter start date
- `dischargeDate`: Encounter end date (optional)
- `validationStatus`: pending | passed | failed
- `workflowStatus`: DRAFT | INGESTED | VALIDATING | etc.
- `assignedTo`: User ID of assigned analyst (optional)
- `sourceSystem`: trakcare | hl7 | fhir | csv | json | manual
- `externalId`: External system reference (optional)

### Diagnosis
ICD-10-CM or other coded diagnoses linked to claims.

**Fields:**
- `id`: ULID
- `code`: ICD-10-CM or other diagnosis code
- `codeSystem`: ICD-10-CM | ICD-9-CM | SNOMED-CT
- `description`: Human-readable diagnosis description
- `diagnosisType`: primary | secondary | external | comorbidity
- `sequenceNumber`: Order of diagnosis
- `presentOnAdmission`: Y | N | U | W (CMS indicator)
- `onsetDate`: When diagnosis occurred (optional)
- `resolvedDate`: When diagnosis resolved (optional)

### Procedure
CPT, HCPCS, or other coded procedures linked to claims.

**Fields:**
- `id`: ULID
- `code`: CPT or HCPCS code
- `codeSystem`: CPT | HCPCS | ICD-10-PCS | SNOMED-CT
- `description`: Human-readable procedure description
- `serviceDate`: When procedure occurred
- `providerNPI`: Performing provider
- `units`: Quantity of billable units
- `modifiers`: Array of procedure modifiers
- `laterality`: left | right | bilateral (optional)
- `relatedDiagnoses`: Array of diagnosis codes (optional)

### Charge
Billable charges linked to procedures or claims.

**Fields:**
- `id`: ULID
- `procedureId`: Reference to procedure (optional)
- `chargeCode`: Internal charge code
- `description`: Charge description
- `amount`: Amount in cents
- `units`: Billable units
- `rate`: Rate per unit in cents
- `serviceDate`: Date of service
- `sequenceNumber`: Order of charge

### Claim Note
User annotations on claims for tracking corrections, reviews, or internal communication.

**Fields:**
- `id`: ULID
- `claimId`: Reference to claim
- `authorId`: User who added note
- `text`: Note text
- `noteType`: internal | correction | review
- `createdAt`: Timestamp

## API Operations

### Create Claim

**Endpoint:** `POST /api/v1/claims`

**Permissions Required:** `claims:create`

**Request Body:**
```json
{
  "claimId": "CLM-2026-08-00001",
  "patientId": "patient_uuid",
  "encounterId": "encounter_uuid",
  "payerId": "BCBS",
  "providerNPI": "1234567890",
  "billType": "11",
  "frequencyCode": "1",
  "admissionDate": "2026-08-01T00:00:00Z",
  "dischargeDate": "2026-08-05T00:00:00Z",
  "sourceSystem": "csv",
  "externalId": "EXT123"
}
```

**Response (201):**
- Returns full claim with empty diagnoses, procedures, charges arrays
- Sets workflow status to DRAFT
- Sets validation status to pending

### List Claims

**Endpoint:** `GET /api/v1/claims`

**Permissions Required:** `claims:view`

**Query Parameters:**
```
limit=50         # 1-100 (default: 50)
offset=0         # Pagination offset
status=pending   # Filter: pending|passed|failed
payer_id=BCBS    # Filter by payer
workflow_status=DRAFT  # Filter by workflow status
assigned_to=user_id    # Filter by assigned analyst
```

**Response (200):**
- Returns paginated array of claims
- Each claim includes digest info (no nested relationships in list)
- Pagination metadata included

### Get Claim Detail

**Endpoint:** `GET /api/v1/claims/:id`

**Permissions Required:** `claims:view`

**Response (200):**
- Returns complete claim with:
  - All diagnoses (ordered by sequence)
  - All procedures (ordered by service date)
  - All charges (ordered by sequence)
  - All notes (ordered by creation date, newest first)

### Update Claim

**Endpoint:** `PUT /api/v1/claims/:id`

**Permissions Required:** `claims:edit`

**Request Body:**
```json
{
  "payerId": "AETNA",
  "providerNPI": "9876543210",
  "billType": "12"
}
```

**Updatable Fields:**
- payerId
- providerNPI
- billType
- frequencyCode
- admissionDate
- dischargeDate

**Response (200):**
- Returns updated claim
- Logs audit event with before/after state

### Add Diagnosis

**Endpoint:** `POST /api/v1/claims/:id/diagnoses`

**Permissions Required:** `claims:edit`

**Request Body:**
```json
{
  "code": "I10",
  "codeSystem": "ICD-10-CM",
  "description": "Essential hypertension",
  "diagnosisType": "primary",
  "sequenceNumber": 1,
  "presentOnAdmission": "Y"
}
```

**Response (201):**
- Returns created diagnosis
- Logs audit event

### Add Procedure

**Endpoint:** `POST /api/v1/claims/:id/procedures`

**Permissions Required:** `claims:edit`

**Request Body:**
```json
{
  "code": "99285",
  "codeSystem": "CPT",
  "description": "Emergency evaluation, moderate",
  "serviceDate": "2026-08-01T00:00:00Z",
  "providerNPI": "1234567890",
  "units": 1,
  "modifiers": ["25"]
}
```

**Response (201):**
- Returns created procedure
- Logs audit event

### Add Charge

**Endpoint:** `POST /api/v1/claims/:id/charges`

**Permissions Required:** `claims:edit`

**Request Body:**
```json
{
  "chargeCode": "CH001",
  "description": "ER visit - moderate severity",
  "amount": 2500000,
  "units": 1,
  "rate": 2500000,
  "serviceDate": "2026-08-01T00:00:00Z",
  "procedureId": "procedure_uuid"
}
```

**Response (201):**
- Returns created charge
- Logs audit event

### Add Note

**Endpoint:** `POST /api/v1/claims/:id/notes`

**Permissions Required:** `claims:view`

**Request Body:**
```json
{
  "text": "Verified patient coverage with insurance company",
  "noteType": "internal"
}
```

**Note Types:**
- `internal`: Internal team communication
- `correction`: Documentation of claim corrections
- `review`: Review checkpoints

**Response (201):**
- Returns created note
- Logs audit event

### Get Notes

**Endpoint:** `GET /api/v1/claims/:id/notes`

**Permissions Required:** `claims:view`

**Response (200):**
- Returns array of notes for claim
- Ordered by creation date (newest first)
- Includes author and timestamp

### Assign Claim

**Endpoint:** `POST /api/v1/claims/:id/assign`

**Permissions Required:** `claims:assign`

**Request Body:**
```json
{
  "userId": "analyst_user_id"
}
```

**Response (200):**
- Returns success message
- Logs audit event
- Updates claim assignedTo field

## Validation & Error Handling

### Required Fields

**Claim Creation:**
- claimId (must be unique per tenant)
- patientId (must reference existing patient)
- encounterId (must reference existing encounter)
- payerId
- providerNPI
- billType
- frequencyCode
- admissionDate (valid ISO 8601 date)
- sourceSystem (enum)

### Validation Rules

**Dates:**
- Must be valid ISO 8601 format
- dischargeDate must be after admissionDate if provided
- serviceDate must be within encounter dates

**Codes:**
- ICD-10: Format validation
- CPT: Format validation
- Payer validation if configured

**Amounts:**
- Must be positive integers (in cents)
- Units must be positive

**Notes:**
- Text cannot be empty
- noteType must be valid enum

### Error Responses

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Charge amount must be greater than 0",
    "details": {
      "field": "amount",
      "reason": "positive_required"
    }
  }
}
```

**Common Error Codes:**
- `VALIDATION_ERROR` (400): Invalid input data
- `NOT_FOUND` (404): Claim, patient, or encounter not found
- `UNAUTHORIZED` (401): Missing or invalid JWT
- `FORBIDDEN` (403): Insufficient permissions
- `CONFLICT` (409): Duplicate claim ID in tenant

## Audit Logging

All claim operations are logged:

| Action | Details |
|--------|---------|
| claim_created | claimId, patientId, payer |
| claim_updated | before/after state of changed fields |
| diagnosis_added | code, claimId |
| procedure_added | code, claimId |
| charge_added | amount, claimId |
| claim_note_added | noteType, claimId |
| claim_assigned | assigned user ID |

## Multi-Tenancy

All claim operations automatically scoped by `tenant_id`:

- Claims created by user in tenant A cannot be accessed by users in tenant B
- Patient references must be in same tenant
- Encounter references must be in same tenant
- Audit logs record tenant context

## Permission Matrix

| Action | Analyst | Manager | Admin |
|--------|---------|---------|-------|
| View claims | ✓ | ✓ | ✓ |
| Create claims | ✓ | ✓ | ✓ |
| Edit claims | ✓ | ✓ | ✓ |
| Add diagnoses | ✓ | ✓ | ✓ |
| Add procedures | ✓ | ✓ | ✓ |
| Add charges | ✓ | ✓ | ✓ |
| Add notes | ✓ | ✓ | ✓ |
| Assign claims | ✗ | ✓ | ✓ |
| Submit claims | ✗ | ✓ | ✓ |

## Usage Examples

### Create and Populate a Claim

```bash
# 1. Create claim
CLAIM_ID=$(curl -s -X POST http://localhost:3001/api/v1/claims \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "claimId": "CLM-001",
    "patientId": "patient_uuid",
    "encounterId": "encounter_uuid",
    "payerId": "BCBS",
    "providerNPI": "1234567890",
    "billType": "11",
    "frequencyCode": "1",
    "admissionDate": "2026-08-01T00:00:00Z",
    "sourceSystem": "csv"
  }' | jq -r '.data.claim.id')

# 2. Add diagnosis
curl -X POST http://localhost:3001/api/v1/claims/$CLAIM_ID/diagnoses \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "I10",
    "codeSystem": "ICD-10-CM",
    "description": "Essential hypertension",
    "diagnosisType": "primary",
    "sequenceNumber": 1
  }'

# 3. Add procedure
curl -X POST http://localhost:3001/api/v1/claims/$CLAIM_ID/procedures \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "99285",
    "codeSystem": "CPT",
    "description": "ER evaluation",
    "serviceDate": "2026-08-01T00:00:00Z",
    "providerNPI": "1234567890",
    "units": 1
  }'

# 4. Add charge
curl -X POST http://localhost:3001/api/v1/claims/$CLAIM_ID/charges \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "chargeCode": "CH001",
    "description": "ER visit",
    "amount": 2500000,
    "units": 1,
    "rate": 2500000,
    "serviceDate": "2026-08-01T00:00:00Z"
  }'

# 5. Add note
curl -X POST http://localhost:3001/api/v1/claims/$CLAIM_ID/notes \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Verified coverage with insurer",
    "noteType": "internal"
  }'

# 6. Get claim with all relationships
curl -X GET http://localhost:3001/api/v1/claims/$CLAIM_ID \
  -H "Authorization: Bearer $TOKEN"
```

---

**Last Updated:** 2026-08-12  
**Status:** Phase 1 Complete
