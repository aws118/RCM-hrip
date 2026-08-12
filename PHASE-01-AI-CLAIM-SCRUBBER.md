# Healthcare Revenue Intelligence Platform (HRIP)
## Phase 1: AI Claim Scrubber — Implementation Specification

**Status:** SPECIFICATION  
**Version:** 1.0.0  
**Date:** 2026-08-12  
**Target Completion:** Phase 1 Gate

---

## 1. PHASE 1 OVERVIEW

Phase 1 delivers an AI-powered claim validation system that:
- Ingests claims from multiple sources (TrakCare, HL7, FHIR, file import)
- Validates claims against configurable rules
- Identifies errors, warnings, and issues
- Presents findings to RCM professionals for review and correction
- Maintains immutable audit logs
- Supports multi-tenant healthcare environments

**Output states:** PASS, WARNING, ERROR, BLOCK

---

## 2. CORE SCOPE

### What Phase 1 Delivers
- Authentication and RBAC
- Multi-tenant support
- Claim ingestion pipeline
- Claim canonical data model
- Rule engine with configurable validation rules
- Claim validation findings engine
- RCM work queue interface
- Claim detail view with AI explanations
- Audit logging system
- REST API (v1)
- CSV/JSON import capability
- HL7/FHIR ingestion foundation (no clinical parsing yet)
- TrakCare adapter framework (simulated + production-ready interface)
- Integration monitoring dashboard
- Docker development environment
- Unit and integration tests
- Security foundation (secrets, encryption, audit)

### What Phase 1 Does NOT Deliver
- Denial prediction model (Phase 2)
- RCM workbench assignment/workflow (Phase 3)
- Revenue leakage detection (Phase 4)
- Enterprise analytics/dashboards (Phase 5)
- Claims submission to clearinghouses
- Automatic claim modification
- Clinical decision support beyond validation
- Machine learning model training

---

## 3. TECHNICAL ARCHITECTURE

### 3.1 Monorepo Structure

```
hrip/
├── apps/
│   ├── web/                    # Next.js frontend
│   │   ├── src/
│   │   │   ├── components/     # React components
│   │   │   ├── pages/          # Next.js pages
│   │   │   ├── hooks/          # Custom React hooks
│   │   │   ├── lib/            # Client utilities
│   │   │   └── styles/         # Tailwind CSS
│   │   ├── public/
│   │   ├── next.config.js
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── api/                    # Express API server
│       ├── src/
│       │   ├── routes/         # API endpoints
│       │   ├── middleware/     # Auth, logging, etc.
│       │   ├── controllers/    # Request handlers
│       │   ├── services/       # Business logic
│       │   ├── config/         # Configuration
│       │   └── server.ts       # Express setup
│       ├── tsconfig.json
│       └── package.json
│
├── services/
│   ├── claim-scrubber/         # Claim validation service
│   │   ├── src/
│   │   │   ├── engine/         # Validation engine
│   │   │   ├── rules/          # Rule management
│   │   │   ├── validators/     # Specific validators
│   │   │   ├── findings/       # Finding generation
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── integration-service/    # Data ingestion
│   │   ├── src/
│   │   │   ├── ingestion/      # Data ingestion pipelines
│   │   │   ├── processors/     # Message processors
│   │   │   ├── queue/          # Message queue handling
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── notification-service/   # Audit & notifications
│       ├── src/
│       │   ├── audit/          # Audit logging
│       │   ├── notifications/  # User notifications
│       │   └── index.ts
│       └── package.json
│
├── packages/
│   ├── domain/                 # Domain models
│   │   ├── src/
│   │   │   ├── entities/       # Claim, Patient, etc.
│   │   │   ├── types/          # TypeScript types
│   │   │   ├── enums/          # Enumerations
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── database/               # Database layer
│   │   ├── src/
│   │   │   ├── migrations/     # Knex migrations
│   │   │   ├── seeds/          # Test data
│   │   │   ├── schema/         # Schema definitions
│   │   │   ├── repositories/   # Data access
│   │   │   └── client.ts       # DB client
│   │   ├── knexfile.js
│   │   └── package.json
│   │
│   ├── auth/                   # Authentication
│   │   ├── src/
│   │   │   ├── jwt/            # JWT handling
│   │   │   ├── rbac/           # Role-based access
│   │   │   ├── permissions/    # Permission definitions
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── hl7/                    # HL7 v2 support
│   │   ├── src/
│   │   │   ├── parser/         # HL7 parser
│   │   │   ├── segments/       # Segment handlers
│   │   │   ├── mapper/         # Canonical mapping
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── fhir/                   # FHIR support
│   │   ├── src/
│   │   │   ├── resources/      # FHIR resources
│   │   │   ├── mapper/         # Canonical mapping
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── ai/                     # AI abstraction layer
│   │   ├── src/
│   │   │   ├── providers/      # OpenAI, Azure, etc.
│   │   │   ├── prompts/        # Prompt templates
│   │   │   ├── models/         # AI model interface
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── rules/                  # Rule engine
│   │   ├── src/
│   │   │   ├── engine/         # Rule evaluation
│   │   │   ├── compiler/       # Rule compilation
│   │   │   ├── validators/     # Built-in validators
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── audit/                  # Audit system
│   │   ├── src/
│   │   │   ├── logger/         # Audit logger
│   │   │   ├── events/         # Event definitions
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── shared/                 # Shared utilities
│       ├── src/
│       │   ├── utils/          # Helper functions
│       │   ├── constants/      # Constants
│       │   ├── errors/         # Error classes
│       │   └── index.ts
│       └── package.json
│
├── integrations/
│   ├── trakcare/               # TrakCare integration
│   │   ├── src/
│   │   │   ├── connector.ts    # TrakCare adapter
│   │   │   ├── api/            # API client (mock + real)
│   │   │   ├── mapper/         # Data mapping
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── rhapsody/               # Rhapsody integration
│   │   ├── src/
│   │   │   ├── connector.ts    # Rhapsody adapter
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── payer/                  # Payer integration
│       ├── src/
│       │   └── index.ts
│       └── package.json
│
├── infra/
│   ├── docker/
│   │   ├── Dockerfile.api
│   │   ├── Dockerfile.web
│   │   ├── Dockerfile.postgres
│   │   └── docker-compose.yml
│   ├── kubernetes/
│   ├── terraform/
│   └── scripts/
│       ├── seed-db.ts
│       ├── init-dev.sh
│       └── reset-db.sh
│
├── docs/
│   ├── ARCHITECTURE.md
│   ├── TRAKCARE-INTEGRATION.md
│   ├── HL7-INTEGRATION.md
│   ├── FHIR-INTEGRATION.md
│   ├── SECURITY.md
│   ├── DATABASE.md
│   ├── API.md
│   ├── RULE-ENGINE.md
│   ├── TESTING.md
│   └── DEPLOYMENT.md
│
├── .env.example
├── .env.test
├── .env.development
├── .gitignore
├── .prettierrc
├── .eslintrc.json
├── tsconfig.json
├── package.json
├── pnpm-workspace.yaml
├── README.md
└── PHASE-01-AI-CLAIM-SCRUBBER.md
```

### 3.2 Technology Stack

| Layer | Technology | Version | Notes |
|-------|-----------|---------|-------|
| **Runtime** | Node.js | 20+ LTS | TypeScript-first |
| **Package Manager** | pnpm | 9+ | Monorepo support |
| **Frontend** | Next.js | 14+ | React, SSR, API routes |
| **Styling** | Tailwind CSS | 4+ | Utility-first CSS |
| **Backend** | Express | 4.18+ | RESTful API |
| **Language** | TypeScript | 5.0+ | Strict typing |
| **Database** | PostgreSQL | 15+ | Relational data |
| **ORM** | Knex.js | 3+ | Query builder + migrations |
| **Cache** | Redis | 7+ | Session + caching |
| **Message Queue** | RabbitMQ | 3.12+ | Async processing |
| **Auth** | JWT + bcrypt | Latest | Session security |
| **AI** | OpenAI-compatible | Latest | Provider-agnostic |
| **Testing** | Jest + Vitest | Latest | Unit + integration |
| **CI/CD** | Docker | Latest | Containerization |
| **Documentation** | Markdown + OpenAPI | v3.1 | API docs |

---

## 4. CANONICAL DATA MODEL

All external data (TrakCare, HL7, FHIR) maps to this model.

### 4.1 Core Entities

```typescript
// Patient
interface Patient {
  id: string;                    // Internal ULID
  tenantId: string;              // Multi-tenant
  mrn: string;                   // Medical Record Number
  firstName: string;
  lastName: string;
  dateOfBirth: string;           // YYYY-MM-DD
  gender: "M" | "F" | "O" | "U"; // ICD-10-CM standard
  nationality?: string;
  language?: string;
  address?: Address;
  phone?: string;
  email?: string;
  externalIds: {                 // Map external identifiers
    trakcare?: string;
    hl7?: string;
    fhir?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

// Encounter
interface Encounter {
  id: string;
  tenantId: string;
  patientId: string;
  mrn: string;
  encounterNumber: string;
  encounterType: "inpatient" | "outpatient" | "emergency" | "other";
  admissionDate: string;         // ISO 8601
  dischargeDate?: string;
  location: string;              // Department/unit
  attendingProvider: Provider;
  admittingProvider?: Provider;
  referringProvider?: Provider;
  diagnoses: DiagnosisRecord[];
  procedures: ProcedureRecord[];
  charges: Charge[];
  coverage: Coverage;
  authorization?: Authorization;
  documents: Document[];
  status: "active" | "discharged" | "cancelled";
  externalIds: {
    trakcare?: string;
    hl7?: string;
    fhir?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

// Diagnosis
interface DiagnosisRecord {
  id: string;
  code: string;                  // ICD-10-CM code
  codeSystem: "ICD-10-CM" | "ICD-9-CM" | "SNOMED-CT";
  description: string;
  type: "primary" | "secondary" | "external" | "comorbidity";
  onsetDate?: string;
  resolvedDate?: string;
  sequenceNumber?: number;
  presentOnAdmission?: "Y" | "N" | "U" | "W"; // CMS POA indicator
}

// Procedure
interface ProcedureRecord {
  id: string;
  code: string;                  // CPT/HCPCS code
  codeSystem: "CPT" | "HCPCS" | "ICD-10-PCS" | "SNOMED-CT";
  description: string;
  serviceDate: string;           // ISO 8601
  provider: Provider;
  units?: number;
  modifiers?: string[];
  laterality?: "left" | "right" | "bilateral";
  relatedDiagnoses: string[];    // Diagnosis codes
  intraoperativeMonitoring?: boolean;
}

// Charge
interface Charge {
  id: string;
  procedureId?: string;
  diagnosisId?: string;
  chargeCode: string;
  description: string;
  amount: number;                // In cents to avoid floating point
  units: number;
  rate: number;                  // Amount per unit in cents
  createdDate: string;
  serviceDate: string;
  sequenceNumber?: number;
}

// Coverage
interface Coverage {
  id: string;
  payerId: string;
  policyNumber: string;
  planName: string;
  subscriberName: string;
  subscriberId: string;
  relationship: "self" | "spouse" | "child" | "parent" | "other";
  effectiveDate: string;
  terminationDate?: string;
  groupNumber?: string;
  authorizationRequired: boolean;
  copay?: number;
  coinsurance?: number;
  deductible?: number;
  outOfPocketMax?: number;
  status: "active" | "inactive" | "terminated";
}

// Authorization
interface Authorization {
  id: string;
  coverageId: string;
  authorizationNumber: string;
  procedureCodes: string[];
  diagnosisCodes: string[];
  issuedDate: string;
  expiryDate: string;
  approvedAmount?: number;
  approvedUnits?: number;
  provider: Provider;
  status: "approved" | "denied" | "expired" | "cancelled";
  notes?: string;
}

// Provider
interface Provider {
  id: string;
  tenantId: string;
  npi: string;                   // National Provider Identifier
  firstName: string;
  lastName: string;
  specialty: string;
  credentials: string;
  phone: string;
  fax: string;
  taxonomy: string;              // NUCC code
  externalIds: {
    trakcare?: string;
  };
}

// Claim (the central entity)
interface Claim {
  id: string;
  tenantId: string;
  claimId: string;               // External claim ID
  patientId: string;
  encounterId: string;
  payerId: string;
  providerNPI: string;
  billType: string;              // UB-04
  frequencyCode: string;
  admissionDate: string;
  dischargeDate?: string;
  diagnoses: DiagnosisRecord[];
  procedures: ProcedureRecord[];
  charges: Charge[];
  coverage: Coverage;
  authorization?: Authorization;
  documents: Document[];
  
  // Validation state
  validationStatus: ValidationStatus;
  findings: ClaimFinding[];
  
  // AI analysis
  validationSummary?: ValidationSummary;
  
  // Workflow
  workflowStatus: WorkflowStatus;
  assignedTo?: string;           // User ID
  notes: ClaimNote[];
  
  // Audit
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
  sourceSystem: "trakcare" | "hl7" | "fhir" | "csv" | "json" | "manual";
  externalId?: string;
}

// Validation Finding
interface ClaimFinding {
  id: string;
  claimId: string;
  findingType: FindingType;      // CODING, DEMOGRAPHIC, etc.
  severity: "PASS" | "WARNING" | "ERROR" | "BLOCK";
  title: string;
  description: string;
  explanation: string;           // Why this is flagged
  evidence: string;              // Supporting data
  recommendedAction: string;
  relatedEntity?: {              // What entity triggered this
    type: "diagnosis" | "procedure" | "charge" | "coverage" | "provider" | "patient";
    id: string;
    value?: string;
  };
  ruleId?: string;               // Which rule generated this
  ruleVersion?: string;
  confidenceScore?: number;      // 0-1 for AI-generated
  source: "deterministic" | "ai";
  createdAt: Date;
}

// Validation Summary
interface ValidationSummary {
  totalFindings: number;
  passCount: number;
  warningCount: number;
  errorCount: number;
  blockCount: number;
  canSubmit: boolean;            // true if no BLOCKs
  estimatedDenialRisk?: number;  // 0-1 (phase 2)
  lastValidatedAt: Date;
}

// Workflow Status
type WorkflowStatus = 
  | "DRAFT"
  | "INGESTED"
  | "VALIDATING"
  | "VALIDATION_FAILED"
  | "REVIEW_REQUIRED"
  | "READY_FOR_SUBMISSION"
  | "SUBMITTED"
  | "ACCEPTED"
  | "DENIED"
  | "APPEAL"
  | "PAID"
  | "CLOSED";

// Document
interface Document {
  id: string;
  claimId: string;
  documentType: string;          // "EOB", "Authorization", "Lab Result", etc.
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: Date;
  uploadedBy: string;
  s3Key: string;
  description?: string;
}

// Claim Note
interface ClaimNote {
  id: string;
  claimId: string;
  author: string;                // User ID
  text: string;
  type: "internal" | "correction" | "review";
  createdAt: Date;
}
```

---

## 5. CLAIM VALIDATION RULES

### 5.1 Rule Engine Architecture

Rules are NOT hard-coded. They are:
- Defined in the database
- Versioned
- Configurable by severity
- Scoped (global, tenant, payer, department)
- Time-bound (effective/expiry dates)
- Enable/disable toggles

```typescript
interface Rule {
  id: string;
  tenantId?: string;             // null = global rule
  payerId?: string;
  departmentId?: string;
  name: string;
  description: string;
  category: RuleCategory;
  severity: "WARNING" | "ERROR" | "BLOCK";
  condition: RuleCondition;      // Evaluable expression
  action: RuleAction;
  priority: number;              // Execution order
  enabled: boolean;
  effectiveDate: Date;
  expiryDate?: Date;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

type RuleCategory = 
  | "CODING"
  | "DEMOGRAPHIC"
  | "COVERAGE"
  | "AUTHORIZATION"
  | "DUPLICATION"
  | "BUNDLING"
  | "MEDICAL_NECESSITY"
  | "DOCUMENTATION"
  | "PROVIDER"
  | "PAYER"
  | "CLAIM"
  | "ENCOUNTER"
  | "CHARGE"
  | "MODIFIER"
  | "UNITS"
  | "DATE"
  | "CONTRACT";

interface RuleCondition {
  logic: "AND" | "OR";
  conditions: Condition[];
}

interface Condition {
  field: string;                 // e.g. "diagnoses.length", "coverage.active"
  operator: "eq" | "neq" | "gt" | "lt" | "in" | "notIn" | "exists" | "contains";
  value: any;
}

interface RuleAction {
  type: "validate" | "flag" | "calculate";
  message: string;
  explanation?: string;
}
```

### 5.2 Phase 1 Core Rules

#### CODING Rules
- ICD code validity (check against AAPC/CMS database)
- CPT code validity
- HCPCS code validity
- Valid diagnosis-procedure combinations
- Gender-specific procedures (e.g., hysterectomy on male patient)
- Age-specific procedures/diagnoses
- Invalid procedure modifiers
- Conflicting procedures (mutually exclusive)

#### DEMOGRAPHIC Rules
- Required patient fields (name, DOB, gender, MRN)
- Gender code valid
- Date of birth in the past
- Age vs. diagnosis/procedure consistency

#### COVERAGE Rules
- Coverage active on service date
- Coverage active on admission date
- Primary vs. secondary coverage properly sequenced
- Payer authorized to provide services in location

#### AUTHORIZATION Rules
- Authorization required by payer (rule lookup)
- Authorization present if required
- Authorization not expired
- Procedure code within authorized scope
- Diagnosis code within authorized scope
- Service date within authorization dates

#### DUPLICATION Rules
- Same procedure not billed twice in same encounter
- Same diagnosis not listed twice
- Same charge not duplicated
- Same claim not submitted twice

#### BUNDLING Rules
- Procedure not included in higher-level bundled procedure
- Component procedures billed correctly when bundled
- Unbundled procedures have supporting documentation

#### DOCUMENTATION Rules
- Required documents present for high-cost procedures
- Operative reports present for surgical procedures
- Pathology reports for applicable diagnoses

#### PROVIDER Rules
- Provider NPI valid and active
- Provider authorized for procedure
- Provider within coverage network

#### MODIFIER Rules
- Modifiers valid for procedure code
- Modifier combinations valid
- Modifier not overused

#### UNITS Rules
- Units > 0
- Units reasonable for procedure
- Units match procedural intensity
- Anesthesia units within expected range

#### DATE Rules
- Service date not in future
- Service date not prior to admission
- Service date not after discharge
- Diagnosis onset before service
- Valid date format

---

## 6. CLAIM INGESTION PIPELINE

### 6.1 Supported Data Sources

**Phase 1 MVP:**
- CSV import (claim line items)
- JSON import (structured claims)
- REST API (programmatic submission)
- HL7 DFT parser (foundational—no full clinical interpretation)
- FHIR Claim resource (foundational—no full interpretation)

**Phase 1 Advanced:**
- TrakCare adapter (simulated + production framework)
- Rhapsody message listening (foundational)

### 6.2 Ingestion Flow

```
Input Data (CSV/JSON/HL7/FHIR/API)
    ↓
Validation (format, encoding, schema)
    ↓
Parsing (extract fields)
    ↓
Canonical Mapping (to internal model)
    ↓
Enrichment (add tenant, provider lookups, etc.)
    ↓
Claim Creation (persist to database)
    ↓
Validation Engine (apply rules)
    ↓
Finding Generation (create validation results)
    ↓
RCM Queue (ready for review)
```

### 6.3 CSV Import Format

```csv
claim_id,mrn,patient_first_name,patient_last_name,patient_dob,patient_gender,encounter_date,discharge_date,diagnosis_codes,procedure_codes,charge_amount,payer_id,coverage_id,provider_npi
CLM001,MRN001,John,Doe,1970-01-15,M,2026-08-01,2026-08-05,I10:E11,99285:26:1,25000,PAY001,COV001,1234567890
```

---

## 7. RULE ENGINE IMPLEMENTATION

### 7.1 Rule Evaluation

```typescript
class RuleEngine {
  async evaluateClaim(claim: Claim, rules: Rule[]): Promise<ClaimFinding[]> {
    const findings: ClaimFinding[] = [];
    const applicableRules = this.getApplicableRules(claim, rules);
    
    for (const rule of applicableRules) {
      if (!rule.enabled || !this.isEffective(rule)) continue;
      
      const conditionMet = this.evaluateCondition(claim, rule.condition);
      if (conditionMet) {
        const finding = this.createFinding(claim, rule);
        findings.push(finding);
      }
    }
    
    return findings;
  }
  
  private getApplicableRules(claim: Claim, rules: Rule[]): Rule[] {
    // Filter by tenant, payer, department, date
    // Sort by priority
    return rules
      .filter(r => this.isApplicable(claim, r))
      .sort((a, b) => a.priority - b.priority);
  }
  
  private evaluateCondition(claim: Claim, condition: RuleCondition): boolean {
    const results = condition.conditions.map(c => 
      this.evaluateSingleCondition(claim, c)
    );
    
    return condition.logic === "AND" 
      ? results.every(r => r)
      : results.some(r => r);
  }
}
```

---

## 8. API DESIGN (Phase 1)

### 8.1 Claim Endpoints

```
POST   /api/v1/claims              # Create claim
GET    /api/v1/claims              # List claims (paginated)
GET    /api/v1/claims/{id}         # Get claim detail
PUT    /api/v1/claims/{id}         # Update claim (soft corrections only)
GET    /api/v1/claims/{id}/findings # Get validation findings
POST   /api/v1/claims/{id}/validate # Manually trigger validation
GET    /api/v1/claims/{id}/history  # Get audit trail
POST   /api/v1/claims/{id}/notes   # Add claim note
```

### 8.2 Validation Findings Endpoint

```
GET    /api/v1/claims/{id}/findings
Response:
{
  "claimId": "CLM001",
  "validationSummary": {
    "totalFindings": 5,
    "passCount": 12,
    "warningCount": 2,
    "errorCount": 2,
    "blockCount": 1,
    "canSubmit": false
  },
  "findings": [
    {
      "id": "FND001",
      "findingType": "CODING",
      "severity": "BLOCK",
      "title": "Invalid ICD-10 Code",
      "description": "Diagnosis code I10X is not valid.",
      "explanation": "I10X is not a valid ICD-10-CM code. Did you mean I10?",
      "evidence": "Code submitted: I10X. Valid code structure: I10",
      "recommendedAction": "Change I10X to I10 (Essential hypertension)",
      "ruleId": "ICD-VALIDITY-001",
      "severity": "BLOCK",
      "confidenceScore": 1.0,
      "source": "deterministic",
      "relatedEntity": {
        "type": "diagnosis",
        "id": "DG001",
        "value": "I10X"
      }
    },
    // ... more findings
  ]
}
```

### 8.3 Import Endpoints

```
POST   /api/v1/import/csv          # CSV claim import
POST   /api/v1/import/json         # JSON claim import
POST   /api/v1/import/hl7          # HL7 message import
```

### 8.4 Queue Endpoint

```
GET    /api/v1/queue
Query params:
  - status=REVIEW_REQUIRED
  - severity=BLOCK|ERROR|WARNING
  - payer_id=PAY001
  - assigned_to=USER001
  - sort=created_at:desc
  - limit=50
  - offset=0

Response:
{
  "total": 156,
  "claims": [
    {
      "id": "CLM001",
      "claimId": "CLM-2026-08-00001",
      "mrn": "MRN001",
      "patientName": "John Doe",
      "payer": "Blue Cross",
      "amount": 25000,
      "blockingIssues": 1,
      "errorIssues": 2,
      "warningIssues": 3,
      "workflowStatus": "REVIEW_REQUIRED",
      "assignedTo": "user@hospital.com",
      "createdAt": "2026-08-12T10:30:00Z"
    }
  ]
}
```

### 8.5 Rule Management Endpoints

```
GET    /api/v1/rules               # List rules with filters
GET    /api/v1/rules/{id}          # Get rule detail
POST   /api/v1/rules               # Create rule (admin)
PUT    /api/v1/rules/{id}          # Update rule (admin)
DELETE /api/v1/rules/{id}          # Delete rule (admin)
GET    /api/v1/rules/{id}/versions # Get rule version history
```

---

## 9. AUTHENTICATION & AUTHORIZATION

### 9.1 Authentication Flow

1. User submits email + password
2. API verifies credentials against bcrypt hash
3. API generates JWT (access token + refresh token)
4. Frontend stores JWT in HttpOnly cookie
5. Frontend includes JWT in Authorization header
6. API validates JWT signature and expiry

### 9.2 RBAC Permissions (Phase 1)

| Permission | Role | Scope |
|------------|------|-------|
| claims:view | Analyst, Manager, Admin | Own claims; tenant claims |
| claims:create | Analyst, Manager, Admin | Tenant claims |
| claims:edit | Analyst, Manager | Soft corrections only |
| claims:submit | Manager, Admin | Claims without blocking issues |
| claims:assign | Manager, Admin | Reassign to analysts |
| findings:view | All roles | Linked to accessible claims |
| rules:view | Analyst, Manager, Admin | Tenant rules |
| rules:manage | Admin | Create/edit/delete rules |
| audit:view | Manager, Admin | Tenant audit logs |
| integration:manage | Admin | Configure integrations |
| users:manage | Admin | Create/update users |

---

## 10. DATABASE SCHEMA (Phase 1)

### 10.1 Core Tables

```sql
-- Tenants (hospitals)
CREATE TABLE tenants (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Users
CREATE TABLE users (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  email VARCHAR(255) NOT NULL UNIQUE,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  password_hash VARCHAR(255),
  role VARCHAR(50),
  status VARCHAR(50) DEFAULT 'active',
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Patients
CREATE TABLE patients (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  mrn VARCHAR(50) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender VARCHAR(10),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(tenant_id, mrn)
);

-- Encounters
CREATE TABLE encounters (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  patient_id UUID REFERENCES patients(id),
  encounter_number VARCHAR(50),
  encounter_type VARCHAR(50),
  admission_date TIMESTAMP NOT NULL,
  discharge_date TIMESTAMP,
  location VARCHAR(100),
  attending_provider_npi VARCHAR(20),
  status VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Claims
CREATE TABLE claims (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  claim_id VARCHAR(100) NOT NULL,
  patient_id UUID REFERENCES patients(id),
  encounter_id UUID REFERENCES encounters(id),
  payer_id VARCHAR(50),
  provider_npi VARCHAR(20),
  validation_status VARCHAR(50),
  workflow_status VARCHAR(50),
  assigned_to UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES users(id),
  updated_by UUID REFERENCES users(id),
  UNIQUE(tenant_id, claim_id)
);

-- Diagnoses (on claims)
CREATE TABLE diagnoses (
  id UUID PRIMARY KEY,
  claim_id UUID REFERENCES claims(id),
  code VARCHAR(50) NOT NULL,
  code_system VARCHAR(50),
  description TEXT,
  diagnosis_type VARCHAR(50),
  sequence_number INT
);

-- Procedures (on claims)
CREATE TABLE procedures (
  id UUID PRIMARY KEY,
  claim_id UUID REFERENCES claims(id),
  code VARCHAR(50) NOT NULL,
  code_system VARCHAR(50),
  description TEXT,
  service_date DATE,
  provider_npi VARCHAR(20),
  units DECIMAL(10, 2),
  modifiers TEXT -- JSON array
);

-- Charges
CREATE TABLE charges (
  id UUID PRIMARY KEY,
  claim_id UUID REFERENCES claims(id),
  procedure_id UUID REFERENCES procedures(id),
  charge_code VARCHAR(50),
  description TEXT,
  amount BIGINT, -- In cents
  units DECIMAL(10, 2),
  rate BIGINT, -- In cents
  service_date DATE
);

-- Claims Findings (validation results)
CREATE TABLE claim_findings (
  id UUID PRIMARY KEY,
  claim_id UUID REFERENCES claims(id),
  finding_type VARCHAR(50),
  severity VARCHAR(50),
  title VARCHAR(255),
  description TEXT,
  explanation TEXT,
  evidence TEXT,
  recommended_action TEXT,
  rule_id UUID,
  rule_version INT,
  confidence_score DECIMAL(3, 2),
  source VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Rules
CREATE TABLE rules (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id), -- NULL = global
  payer_id VARCHAR(50),
  department_id VARCHAR(50),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(50),
  severity VARCHAR(50),
  condition JSONB, -- Rule condition tree
  action JSONB,
  priority INT,
  enabled BOOLEAN DEFAULT TRUE,
  effective_date TIMESTAMP,
  expiry_date TIMESTAMP,
  version INT DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES users(id)
);

-- Audit Logs (immutable)
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  user_id UUID REFERENCES users(id),
  action VARCHAR(100),
  entity_type VARCHAR(50),
  entity_id VARCHAR(100),
  before JSONB,
  after JSONB,
  reason TEXT,
  ip_address VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Claim Notes
CREATE TABLE claim_notes (
  id UUID PRIMARY KEY,
  claim_id UUID REFERENCES claims(id),
  author_id UUID REFERENCES users(id),
  text TEXT NOT NULL,
  note_type VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Integration Messages (inbound/outbound)
CREATE TABLE integration_messages (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  source_system VARCHAR(50),
  destination_system VARCHAR(50),
  message_type VARCHAR(50),
  external_id VARCHAR(100),
  payload JSONB,
  status VARCHAR(50),
  retry_count INT DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  processed_at TIMESTAMP
);
```

---

## 11. FRONTEND PAGES (Phase 1)

### 11.1 Page Structure

```
/dashboard          # High-level KPIs
/claims             # Claim list/queue
/claims/[id]        # Claim detail + findings
/rules              # Rule management (admin)
/payers             # Payer management (admin)
/integrations       # Integration config (admin)
/audit              # Audit log viewer (admin)
/profile            # User profile
/login              # Authentication
```

### 11.2 Claim Queue Page

- Table with sortable columns: claim ID, MRN, patient name, payer, amount, blocking issues, status
- Filters: status, payer, severity, assigned user, date range
- Bulk actions: assign to user, change status, export
- Clicking row opens detail panel

### 11.3 Claim Detail Page

**Sections:**
- Patient information (read-only)
- Encounter summary
- Diagnoses (editable for soft corrections)
- Procedures (editable for soft corrections)
- Charges
- Coverage
- Authorization status
- Validation findings (with explanations)
- Documents (upload capability)
- Notes (add internal notes)
- Timeline (creation, validation, updates)
- Audit trail (who changed what)

**Actions:**
- Mark as reviewed
- Assign to user
- Add note
- Upload document
- Correct diagnosis/procedure (with audit)
- Submit for approval (if no blocking issues)
- Reject with reason
- Archive

---

## 12. RCM WORKBENCH (Phase 1 Scope)

Phase 1 implements view-only workbench. Phase 3 adds workflow.

**Features:**
- Persistent work queue
- Filtering and sorting
- Claim detail view
- Validation findings explanation
- Internal notes
- Document upload
- Audit history
- Assignment view (assigned claims)

---

## 13. TRAKCARE INTEGRATION (Phase 1 Foundation)

### 13.1 Adapter Pattern

```typescript
interface ITrakCareConnector {
  // Non-blocking
  getPatient(mrn: string): Promise<TrakCarePatient>;
  getEncounter(encounterNumber: string): Promise<TrakCareEncounter>;
  getCoverage(patientId: string): Promise<TrakCareCoverage[]>;
  
  // These require specific TrakCare configuration
  getDiagnoses(encounterId: string): Promise<TrakCareDiagnosis[]>;
  getProcedures(encounterId: string): Promise<TrakCareProcedure[]>;
  getCharges(encounterId: string): Promise<TrakCareCharge[]>;
}
```

### 13.2 Phase 1 Implementation States

**DEMO Mode (default for Phase 1):**
- Mock TrakCare API returning synthetic data
- No credentials required
- For development and testing

**SIMULATED Mode (optional):**
- Real TrakCare API configuration
- Credentials provided by customer
- Read-only mode (no modifications)
- Logs all API calls

**PRODUCTION-INTEGRATED Mode (post-Phase 1):**
- Full integration tested with customer's TrakCare instance
- Error handling for network failures
- Retry logic
- Credentials in secure vault

### 13.3 TrakCare Mock Implementation

```typescript
class MockTrakCareConnector implements ITrakCareConnector {
  async getPatient(mrn: string): Promise<TrakCarePatient> {
    // Return synthetic data based on MRN pattern
    return {
      id: "TC-PAT-001",
      mrn,
      firstName: "John",
      lastName: "Doe",
      dateOfBirth: "1970-01-15",
      gender: "M"
    };
  }
  
  // ... other methods
}
```

---

## 14. TESTING STRATEGY (Phase 1)

### 14.1 Test Types

**Unit Tests** (Jest)
- Rule engine evaluation
- Validation finding generation
- Data mapping (HL7, FHIR, CSV)
- Authentication
- RBAC checks

**Integration Tests** (Jest with test database)
- Claim creation via API
- Claim ingestion workflow
- Database repositories
- Rule execution on actual claims
- Audit logging

**API Tests**
- REST endpoint validation
- Error handling
- Authorization checks
- Payload validation

**UI Tests** (Playwright—post-MVP)
- Claim queue rendering
- Filter functionality
- Detail page interactions

### 14.2 Test Data

**Synthetic Claims:**
- Valid claim (all checks pass)
- Missing diagnosis
- Invalid diagnosis code
- Missing authorization
- Duplicate procedure
- Gender mismatch
- Age mismatch
- Expired coverage
- Multiple issues (complex case)

---

## 15. SECURITY CHECKLIST (Phase 1)

- [ ] HTTPS enforced
- [ ] JWT tokens signed with strong secret
- [ ] Password hashing (bcrypt with salt rounds ≥ 12)
- [ ] SQL injection protection (parameterized queries)
- [ ] XSS protection (output encoding, CSP headers)
- [ ] CSRF protection (SameSite cookies)
- [ ] Rate limiting on auth endpoints
- [ ] Input validation on all external data
- [ ] PHI encryption at rest (PostgreSQL encryption)
- [ ] Secrets in environment variables (not source control)
- [ ] Audit logging of all claim modifications
- [ ] Multi-tenant data isolation
- [ ] RBAC enforcement on all endpoints
- [ ] No credentials in logs
- [ ] No sensitive data in error messages
- [ ] Secure headers (X-Frame-Options, X-Content-Type-Options, etc.)

---

## 16. DOCKER DEPLOYMENT

### 16.1 Docker Compose Stack

```yaml
version: "3.9"
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: hrip
      POSTGRES_USER: hrip_user
      POSTGRES_PASSWORD: secure_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  rabbitmq:
    image: rabbitmq:3.12-alpine
    environment:
      RABBITMQ_DEFAULT_USER: hrip
      RABBITMQ_DEFAULT_PASS: secure_password
    ports:
      - "5672:5672"
      - "15672:15672"

  api:
    build:
      context: .
      dockerfile: infra/docker/Dockerfile.api
    environment:
      NODE_ENV: development
      DATABASE_URL: postgres://hrip_user:secure_password@postgres:5432/hrip
      REDIS_URL: redis://redis:6379
      RABBITMQ_URL: amqp://hrip:secure_password@rabbitmq:5672
    ports:
      - "3001:3001"
    depends_on:
      - postgres
      - redis
      - rabbitmq

  web:
    build:
      context: .
      dockerfile: infra/docker/Dockerfile.web
    ports:
      - "3000:3000"
    depends_on:
      - api
```

---

## 17. IMPLEMENTATION ROADMAP (Phase 1)

### Sprint 1: Foundation (Weeks 1-2)
- [ ] Repository initialization
- [ ] Monorepo setup (pnpm workspaces)
- [ ] Base TypeScript configuration
- [ ] Docker Compose environment
- [ ] Database schema and migrations
- [ ] Authentication system (JWT + RBAC)
- [ ] User management API
- [ ] Tenant management

### Sprint 2: Data Model & API (Weeks 3-4)
- [ ] Canonical claim data model
- [ ] Claim repository (CRUD)
- [ ] Patient repository
- [ ] Encounter repository
- [ ] Rule engine framework
- [ ] Claim API endpoints (POST, GET, PUT)
- [ ] Queue endpoint
- [ ] Audit logging system

### Sprint 3: Validation Engine (Weeks 5-6)
- [ ] Rule evaluation engine
- [ ] Finding generation
- [ ] Core validation rules (coding, demographic, coverage)
- [ ] Validation findings API
- [ ] Rule management API
- [ ] Testing

### Sprint 4: Data Ingestion (Weeks 7-8)
- [ ] CSV importer
- [ ] JSON importer
- [ ] HL7 parser (foundational)
- [ ] FHIR mapper (foundational)
- [ ] TrakCare adapter (mock)
- [ ] Integration monitoring

### Sprint 5: Frontend - Claims (Weeks 9-10)
- [ ] Claim queue page (table, filters, sort)
- [ ] Claim detail page
- [ ] Finding display with explanations
- [ ] Notes management
- [ ] Document upload
- [ ] Audit trail viewer

### Sprint 6: Admin & Polish (Weeks 11-12)
- [ ] Rule management UI
- [ ] User management UI
- [ ] Payer management UI
- [ ] Integration configuration UI
- [ ] Dashboard KPIs
- [ ] Error handling and edge cases
- [ ] Documentation

---

## 18. PHASE 1 ACCEPTANCE CRITERIA

**Functional**
- [ ] Claim ingestion from CSV, JSON, API, HL7, FHIR
- [ ] Claims persist to database with canonical model
- [ ] Rule engine evaluates claims and generates findings
- [ ] Validation produces PASS/WARNING/ERROR/BLOCK results
- [ ] Each finding explains what, why, and recommended action
- [ ] RCM queue displays claims with filtering and sorting
- [ ] Claim detail page shows all information and findings
- [ ] Users can add notes and upload documents
- [ ] Audit logs track all claim modifications
- [ ] Mock TrakCare connector works in demo mode

**Technical**
- [ ] All code in TypeScript with strict mode
- [ ] Unit tests > 80% coverage on core logic
- [ ] Integration tests for claim workflow
- [ ] API documented with OpenAPI/Swagger
- [ ] Database migrations versioned
- [ ] Docker Compose runs full stack locally
- [ ] Environment variables for all secrets
- [ ] Error handling on all API endpoints

**Security**
- [ ] JWT authentication working
- [ ] RBAC enforced on all endpoints
- [ ] No credentials in logs
- [ ] PHI not exposed in error messages
- [ ] SQL injection protection verified
- [ ] XSS protection in place
- [ ] Multi-tenant isolation tested

**Operational**
- [ ] README with setup instructions
- [ ] Architecture documentation
- [ ] API documentation
- [ ] Database schema documented
- [ ] Troubleshooting guide
- [ ] Health check endpoints
- [ ] Structured logging

---

## 19. RISKS & MITIGATION

| Risk | Impact | Mitigation |
|------|--------|-----------|
| TrakCare API undocumented | High | Use mock; customer provides API docs before integration |
| Rule explosion | Medium | Enforce rule naming, review process, sunset old rules |
| Data mapping complexity | Medium | Create mapping UI; customer validates mappings |
| Performance at scale | Medium | Use async processing; add caching; test with load |
| Compliance (HIPAA) | High | Audit everything; encrypt PHI; never log full identifiers |

---

## 20. SUCCESS METRICS

1. **Functional:** All MVP features working, no critical bugs
2. **Performance:** <200ms API response time (p95)
3. **Reliability:** <0.1% error rate on claim validation
4. **Security:** 0 security findings in code review
5. **Coverage:** >80% unit test coverage
6. **Documentation:** All APIs and modules documented
7. **Deliverable:** Docker Compose runs locally without issues

---

## 21. NEXT STEPS

1. **Immediate:** Initialize repository structure
2. **Week 1-2:** Complete Sprint 1 (foundation)
3. **Review:** Validate with stakeholders before proceeding to Sprint 2
4. **Iterate:** Adjust based on feedback

---

**Document End**

This specification is the authoritative blueprint for Phase 1 implementation. All deviations must be approved by stakeholders before proceeding.
