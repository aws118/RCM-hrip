# HRIP Database Schema Documentation

## Overview

HRIP uses PostgreSQL 15+ as the primary data store. All schema is managed through Knex.js migrations, ensuring version control and reproducibility.

## Core Principles

1. **Immutability**: Audit logs are immutable; modifications tracked in separate records
2. **Multi-tenancy**: `tenant_id` on every table ensures data isolation
3. **ULID IDs**: Sortable, distributed-friendly unique identifiers
4. **Cents for Amounts**: All monetary values stored as `bigint` (cents, not dollars)
5. **Temporal Data**: All tables have `created_at` and `updated_at` timestamps
6. **Indexing**: Strategic indexes on query-heavy columns for performance

## Schema Diagram

```
┌─────────────┐
│   tenants   │ (Hospital systems)
└──────┬──────┘
       │
       ├─────────────────────────────────────────────────┐
       │                                                 │
       ▼                        ▼                        ▼
    ┌──────────┐          ┌──────────┐          ┌──────────────┐
    │  users   │          │ patients │          │ encounters   │
    └────┬─────┘          └─────┬────┘          └────┬─────────┘
         │                      │                    │
         │         ┌────────────┴────────────┐      │
         │         │                        │       │
         ▼         ▼                        ▼       ▼
      ┌──────────────────────────────────────────┐
      │          claims (central entity)          │
      └──────┬────────────────────────────┬───────┘
             │                            │
    ┌────────┴────────┬──────────────┐   │
    │                 │              │   │
    ▼                 ▼              ▼   ▼
┌──────────┐  ┌────────────┐  ┌──────────────┐
│diagnoses │  │procedures  │  │claim_findings│
└──────────┘  └─────┬──────┘  └──────────────┘
                    │
                    ▼
              ┌──────────────┐
              │   charges    │
              └──────────────┘

Other Tables:
- audit_logs (immutable)
- claim_notes (versioned)
- rules (configurable)
- integration_messages (tracking)
```

## Tables

### 1. tenants

Represents hospital systems/organizations.

```sql
CREATE TABLE tenants (
  id UUID PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Columns:**
- `id`: ULID primary key
- `name`: Hospital system name (unique)
- `status`: 'active' or 'inactive'

**Indexes:**
- PRIMARY on `id`
- UNIQUE on `name`
- INDEX on `status`

### 2. users

Application users (RCM analysts, managers, admins).

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  email VARCHAR(255) UNIQUE NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  password_hash VARCHAR(255),
  role VARCHAR(50) DEFAULT 'analyst',
  status VARCHAR(50) DEFAULT 'active',
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Columns:**
- `password_hash`: bcryptjs hash (never plain text)
- `role`: 'admin', 'manager', or 'analyst'
- `status`: 'active' or 'inactive'

**Indexes:**
- PRIMARY on `id`
- UNIQUE on `email`
- INDEX on `tenant_id`
- INDEX on `status`

**Constraints:**
- Foreign key to tenants (CASCADE on delete)

### 3. patients

Patient demographics and identifiers.

```sql
CREATE TABLE patients (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  mrn VARCHAR(50) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender VARCHAR(10),
  nationality VARCHAR(100),
  language VARCHAR(100),
  external_ids JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Columns:**
- `mrn`: Medical Record Number (unique per tenant)
- `gender`: 'M', 'F', 'O', or 'U'
- `external_ids`: Map of external system IDs (TrakCare, HL7, FHIR)

**Indexes:**
- PRIMARY on `id`
- UNIQUE on `(tenant_id, mrn)`
- INDEX on `mrn`
- INDEX on `(first_name, last_name)`

### 4. encounters

Clinical encounters (hospital visits, outpatient visits).

```sql
CREATE TABLE encounters (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  patient_id UUID REFERENCES patients(id),
  encounter_number VARCHAR(50) NOT NULL,
  encounter_type VARCHAR(50),
  admission_date TIMESTAMP NOT NULL,
  discharge_date TIMESTAMP,
  location VARCHAR(100),
  attending_provider_npi VARCHAR(20),
  status VARCHAR(50) DEFAULT 'active',
  external_ids JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Columns:**
- `encounter_type`: 'inpatient', 'outpatient', 'emergency', 'other'
- `status`: 'active', 'discharged', 'cancelled'

**Indexes:**
- PRIMARY on `id`
- INDEX on `(tenant_id, patient_id)`
- INDEX on `encounter_number`
- INDEX on `status`

### 5. claims (Central Entity)

The core claim record linking patient, encounter, and payer.

```sql
CREATE TABLE claims (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  claim_id VARCHAR(100) NOT NULL,
  patient_id UUID REFERENCES patients(id),
  encounter_id UUID REFERENCES encounters(id),
  payer_id VARCHAR(50),
  provider_npi VARCHAR(20),
  bill_type VARCHAR(50),
  frequency_code VARCHAR(50),
  admission_date DATE,
  discharge_date DATE,
  validation_status VARCHAR(50) DEFAULT 'pending',
  workflow_status VARCHAR(50) DEFAULT 'DRAFT',
  assigned_to UUID REFERENCES users(id),
  source_system VARCHAR(50) NOT NULL,
  external_id VARCHAR(100),
  created_by UUID REFERENCES users(id),
  updated_by UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Columns:**
- `claim_id`: External claim identifier (unique per tenant)
- `validation_status`: 'pending', 'passed', 'failed'
- `workflow_status`: See WorkflowStatus enum (DRAFT → CLOSED)
- `source_system`: 'trakcare', 'hl7', 'fhir', 'csv', 'json', 'manual'

**Indexes:**
- PRIMARY on `id`
- UNIQUE on `(tenant_id, claim_id)`
- INDEX on `tenant_id`
- INDEX on `workflow_status`
- INDEX on `validation_status`
- INDEX on `payer_id`
- INDEX on `assigned_to`

### 6. diagnoses

Diagnosis codes and descriptions for claims.

```sql
CREATE TABLE diagnoses (
  id UUID PRIMARY KEY,
  claim_id UUID REFERENCES claims(id) ON DELETE CASCADE,
  code VARCHAR(50) NOT NULL,
  code_system VARCHAR(50),
  description TEXT,
  diagnosis_type VARCHAR(50),
  sequence_number INTEGER,
  present_on_admission VARCHAR(10),
  onset_date DATE,
  resolved_date DATE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Columns:**
- `code_system`: 'ICD-10-CM', 'ICD-9-CM', 'SNOMED-CT'
- `diagnosis_type`: 'primary', 'secondary', 'external', 'comorbidity'
- `present_on_admission`: 'Y', 'N', 'U', 'W'

**Indexes:**
- PRIMARY on `id`
- INDEX on `claim_id`
- INDEX on `code`

### 7. procedures

Procedure codes for claims.

```sql
CREATE TABLE procedures (
  id UUID PRIMARY KEY,
  claim_id UUID REFERENCES claims(id) ON DELETE CASCADE,
  code VARCHAR(50) NOT NULL,
  code_system VARCHAR(50),
  description TEXT,
  service_date DATE,
  provider_npi VARCHAR(20),
  units DECIMAL(10,2),
  modifiers JSONB,
  laterality VARCHAR(50),
  related_diagnoses JSONB,
  intraoperative_monitoring BOOLEAN,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Columns:**
- `code_system`: 'CPT', 'HCPCS', 'ICD-10-PCS', 'SNOMED-CT'
- `modifiers`: Array of modifier codes (e.g., ['25', 'RT'])
- `related_diagnoses`: Array of diagnosis IDs

**Indexes:**
- PRIMARY on `id`
- INDEX on `claim_id`
- INDEX on `code`

### 8. charges

Billable charges for procedures.

```sql
CREATE TABLE charges (
  id UUID PRIMARY KEY,
  claim_id UUID REFERENCES claims(id) ON DELETE CASCADE,
  procedure_id UUID REFERENCES procedures(id),
  charge_code VARCHAR(50),
  description TEXT,
  amount BIGINT,  -- in cents
  units DECIMAL(10,2),
  rate BIGINT,    -- in cents
  service_date DATE,
  sequence_number INTEGER,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Columns:**
- `amount`: Charge amount in cents (e.g., 2500000 = $25,000)
- `units`: Quantity of billable units
- `rate`: Price per unit in cents

**Indexes:**
- PRIMARY on `id`
- INDEX on `claim_id`
- INDEX on `service_date`

### 9. claim_findings

Validation findings for claims.

```sql
CREATE TABLE claim_findings (
  id UUID PRIMARY KEY,
  claim_id UUID REFERENCES claims(id) ON DELETE CASCADE,
  finding_type VARCHAR(50) NOT NULL,
  severity VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  explanation TEXT,
  evidence TEXT,
  recommended_action TEXT,
  related_entity JSONB,
  rule_id UUID,
  rule_version INTEGER,
  confidence_score DECIMAL(3,2),
  source VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Key Columns:**
- `finding_type`: CODING, DEMOGRAPHIC, COVERAGE, AUTHORIZATION, etc.
- `severity`: PASS, WARNING, ERROR, BLOCK
- `confidence_score`: 0-1 (for AI-generated findings)
- `source`: 'deterministic' or 'ai'

**Indexes:**
- PRIMARY on `id`
- INDEX on `claim_id`
- INDEX on `finding_type`
- INDEX on `severity`

### 10. rules

Configurable validation rules.

```sql
CREATE TABLE rules (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),  -- NULL = global
  payer_id VARCHAR(50),
  department_id VARCHAR(50),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL,
  severity VARCHAR(50) NOT NULL,
  condition JSONB NOT NULL,
  action JSONB NOT NULL,
  priority INTEGER DEFAULT 100,
  enabled BOOLEAN DEFAULT TRUE,
  effective_date TIMESTAMP NOT NULL,
  expiry_date TIMESTAMP,
  version INTEGER DEFAULT 1,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Columns:**
- `tenant_id`: NULL for global rules; set for tenant-specific rules
- `category`: Rule category (CODING, DEMOGRAPHIC, etc.)
- `condition`: JSONB rule expression
- `priority`: Execution order (lower = first)

**Indexes:**
- PRIMARY on `id`
- INDEX on `tenant_id`
- INDEX on `category`
- INDEX on `enabled`
- INDEX on `priority`

### 11. audit_logs (Immutable)

Immutable audit trail of all claim modifications.

```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  user_id UUID REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(100) NOT NULL,
  before JSONB,
  after JSONB,
  reason TEXT,
  ip_address VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Key Columns:**
- `action`: 'create', 'update', 'delete', 'approve', 'submit', etc.
- `before`/`after`: State before and after modification
- `created_at`: Only timestamp (immutable once created)

**Indexes:**
- PRIMARY on `id`
- INDEX on `(entity_type, entity_id)`
- INDEX on `created_at`

**Note**: This table is append-only; no updates or deletes.

### 12. claim_notes

User notes on claims (versioned).

```sql
CREATE TABLE claim_notes (
  id UUID PRIMARY KEY,
  claim_id UUID REFERENCES claims(id) ON DELETE CASCADE,
  author_id UUID REFERENCES users(id),
  text TEXT NOT NULL,
  note_type VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Columns:**
- `note_type`: 'internal', 'correction', 'review'

**Indexes:**
- PRIMARY on `id`
- INDEX on `claim_id`

### 13. integration_messages

Tracking inbound/outbound integration messages.

```sql
CREATE TABLE integration_messages (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  source_system VARCHAR(50) NOT NULL,
  destination_system VARCHAR(50),
  message_type VARCHAR(50) NOT NULL,
  external_id VARCHAR(100),
  payload JSONB,
  status VARCHAR(50) DEFAULT 'RECEIVED',
  retry_count INTEGER DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  processed_at TIMESTAMP
);
```

**Key Columns:**
- `status`: RECEIVED, PROCESSING, PROCESSED, FAILED, RETRYING, DEAD_LETTER, REPLAYED
- `retry_count`: Number of retry attempts

**Indexes:**
- PRIMARY on `id`
- INDEX on `(source_system, destination_system)`
- INDEX on `status`

## Migration Management

### Running Migrations

```bash
# Run all pending migrations
pnpm db:migrate

# Rollback last migration batch
pnpm db:rollback

# Create new migration
pnpm -F @hrip/database run migrate:make create_example_table
```

### Migration Naming

```
001_create_tenants_table.ts
002_create_users_table.ts
003_add_index_on_claims_created_at.ts
```

**Convention:** `NNN_description.ts` where NNN is zero-padded sequence number.

## Seeding Test Data

```bash
# Seed initial test data
pnpm db:seed

# Create specific seed file
pnpm -F @hrip/database run seed:make seed_validation_rules
```

## Performance Tuning

### Indexing Strategy

1. **Primary Keys**: All tables use ULID primary keys
2. **Foreign Keys**: Indexed for JOIN performance
3. **Query Filters**: Indexes on `tenant_id`, `status`, `workflow_status`
4. **Time-based**: Indexes on `created_at`, `admission_date`
5. **Lookups**: Indexes on natural keys (MRN, claim_id)

### Query Patterns

```sql
-- Find claims by tenant and status (expected to be frequent)
SELECT * FROM claims 
WHERE tenant_id = ? AND workflow_status = ?
ORDER BY created_at DESC;
-- Uses: INDEX(tenant_id), INDEX(workflow_status)

-- Find patient encounters
SELECT * FROM encounters 
WHERE tenant_id = ? AND patient_id = ?
ORDER BY admission_date DESC;
-- Uses: COMPOSITE INDEX on (tenant_id, patient_id)

-- Find claim findings
SELECT * FROM claim_findings 
WHERE claim_id = ? 
ORDER BY created_at DESC;
-- Uses: INDEX(claim_id)
```

## Multi-Tenancy

All tables (except `tenants`) include `tenant_id`:

```typescript
// ALWAYS filter by tenant_id to ensure isolation
const claims = await db('claims')
  .where('tenant_id', tenantId)
  .where('workflow_status', 'REVIEW_REQUIRED');
```

## Temporal Data

### Timestamps

- `created_at`: Set once on creation (never modified)
- `updated_at`: Automatic, updated on every modification

```sql
table.timestamps(true, true);  // Column names: created_at, updated_at
```

### Soft Deletes

Not used. Physical deletion with CASCADE or audit-only approach.

## Data Types

| Type | Usage | Example |
|------|-------|---------|
| UUID | Primary/Foreign keys | ULID |
| VARCHAR(N) | Codes, statuses, names | 'ICD-10', 'DRAFT', 'John' |
| TEXT | Long text | Descriptions, explanations |
| DATE | Dates (no time) | '2026-08-12' |
| TIMESTAMP | Dates with time | Now with microseconds |
| BIGINT | Amounts in cents | 2500000 (= $25,000) |
| DECIMAL(10,2) | Quantities | 1.5 units |
| JSONB | Flexible data | Modifiers, mappings, metadata |
| BOOLEAN | Flags | true/false |

## Backup Strategy

```bash
# Full backup
pg_dump hrip > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore
psql hrip < backup_20260812_123456.sql

# Docker backup
docker exec hrip-postgres pg_dump -U hrip_user hrip > backup.sql
```

## Monitoring Queries

```sql
-- Check table sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables 
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Check slow queries
SELECT * FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 10;

-- Check index usage
SELECT schemaname, tablename, indexname, idx_scan 
FROM pg_stat_user_indexes 
ORDER BY idx_scan DESC;
```

## Security

### Sensitive Data

- **PHI**: Do NOT store in logs; use masking for display
- **Passwords**: Always use bcryptjs hashing
- **Secrets**: Never in database; use environment variables
- **Encryption**: At-rest encryption for production (PG extension)

---

**Last Updated:** 2026-08-12  
**Status:** Phase 1 Complete
