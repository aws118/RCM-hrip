# HRIP Architecture Overview

## System Design

```
┌─────────────────────────────────────────────────────────────┐
│                      External Systems                        │
│  TrakCare  |  HL7 Systems  |  FHIR Systems  |  Payers       │
└───────────────────────────┬─────────────────────────────────┘
                            │
                    ┌───────▼────────┐
                    │ Integration    │
                    │ Layer          │
                    │ (Adapters)     │
                    └───────┬────────┘
                            │
                ┌───────────┼───────────┐
                │           │           │
                ▼           ▼           ▼
         ┌──────────────────────────────────┐
         │  Ingestion Service               │
         │  - CSV, JSON, API                │
         │  - HL7 Parser                    │
         │  - FHIR Parser                   │
         │  - Message Queue                 │
         └──────────────┬───────────────────┘
                        │
                        ▼
         ┌──────────────────────────────────┐
         │  Canonical Data Model            │
         │  - Patient                       │
         │  - Encounter                     │
         │  - Diagnosis                     │
         │  - Procedure                     │
         │  - Charge                        │
         │  - Claim                         │
         └──────────────┬───────────────────┘
                        │
                ┌───────┴───────┐
                │               │
                ▼               ▼
         ┌──────────────┐  ┌──────────────┐
         │ Rule Engine  │  │ AI Engine    │
         │              │  │ (Future)     │
         └──────┬───────┘  └──────┬───────┘
                │                 │
                └────────┬────────┘
                         │
                         ▼
         ┌──────────────────────────────────┐
         │  Claim Findings & Results        │
         │  - Validation Errors             │
         │  - Warnings                      │
         │  - AI Recommendations            │
         │  - Audit Trail                   │
         └──────────────┬───────────────────┘
                        │
                ┌───────┴────────┐
                │                │
                ▼                ▼
         ┌────────────────┐  ┌─────────────┐
         │  PostgreSQL    │  │  RCM        │
         │  Database      │  │  Workbench  │
         │                │  │  (Web UI)   │
         └────────────────┘  └─────────────┘
                                    │
                                    ▼
                            ┌──────────────────┐
                            │ RCM Analyst      │
                            │ Reviews/Corrects │
                            │ Claim            │
                            └──────────────────┘
```

## Core Principles

1. **Loose Coupling**: TrakCare is external; adapters abstract integration details
2. **Configurable**: Rules, mappings, and behaviors are database-driven
3. **Auditable**: Every change is logged immutably
4. **Secure**: PHI encryption, RBAC, multi-tenant isolation
5. **Scalable**: Async processing, message queues, modular architecture
6. **AI-Ready**: Foundation for ML models in future phases

## Technology Stack

### Runtime & Build
- **Node.js 20+**: Server-side runtime
- **TypeScript 5+**: Strict typing, compile-time safety
- **pnpm 9+**: Monorepo package management

### Frontend
- **Next.js 14+**: React framework, SSR, API routes
- **Tailwind CSS 4+**: Utility-first styling
- **React Query 5+**: Data fetching and caching

### Backend
- **Express 4.18+**: HTTP server framework
- **PostgreSQL 15+**: Relational database
- **Knex.js 3+**: Query builder and migrations
- **Redis 7+**: Session store and caching
- **RabbitMQ 3.12+**: Message queue for async processing

### Authentication & Security
- **JWT**: Stateless authentication
- **bcryptjs**: Password hashing
- **Helmet**: HTTP headers security
- **CORS**: Cross-origin protection

### Testing & Quality
- **Jest**: Unit and integration testing
- **TypeScript Strict Mode**: Type safety
- **ESLint + Prettier**: Code quality and formatting

## Monorepo Structure

```
apps/
├── api/          - Express server with REST endpoints
└── web/          - Next.js frontend application

services/
├── claim-scrubber/       - Claim validation engine
├── integration-service/  - Data ingestion and processing
└── notification-service/ - Audit logging and alerts

packages/
├── domain/  - Shared type definitions and entities
├── database/ - Data layer with Knex migrations
├── auth/    - JWT and RBAC implementation
├── rules/   - Rule engine
├── audit/   - Audit logging
├── shared/  - Utilities and constants
├── hl7/     - HL7 v2 parser and mapper
├── fhir/    - FHIR resource mapper
└── ai/      - AI provider abstraction

integrations/
├── trakcare/  - TrakCare adapter
├── rhapsody/  - Rhapsody connector
└── payer/     - Payer integration

infra/
├── docker/     - Docker Compose and Dockerfiles
├── kubernetes/ - K8s manifests
└── terraform/  - IaC templates
```

## Data Flow

### Claim Ingestion
1. **Source**: CSV, JSON, REST API, HL7, FHIR, or TrakCare
2. **Validation**: Format and schema validation
3. **Parsing**: Extract fields from source format
4. **Mapping**: Convert to canonical data model
5. **Enrichment**: Add tenant, lookups, references
6. **Persistence**: Store in PostgreSQL

### Claim Validation
1. **Rule Engine**: Load applicable rules (global, tenant, payer)
2. **Evaluation**: Check each rule condition against claim
3. **Finding Generation**: Create validation results with severity
4. **Explanation**: Add context and recommendations
5. **Storage**: Persist findings to database
6. **Notification**: Alert RCM team if blocking issues

### RCM Workflow
1. **Queue**: Display validated claims in work queue
2. **Filtering**: Analyst filters by status, severity, payer
3. **Detail View**: Review claim information and findings
4. **Correction**: Make soft corrections (diagnoses, procedures)
5. **Approval**: Approve for submission if no blocking issues
6. **Submission**: Submit to clearinghouse (Phase 2+)
7. **Tracking**: Monitor claim status and denials

## Key Entities

### Patient
- MRN, demographics, insurance information
- External IDs from TrakCare, HL7, FHIR

### Encounter
- Admission/discharge, location, providers
- Diagnoses, procedures, charges
- Coverage and authorization

### Claim
- Central entity linking patient, encounter, and payer
- Holds validation findings and workflow status
- Tracks all modifications with audit trail

### Finding
- Validation result (PASS, WARNING, ERROR, BLOCK)
- Explanation, evidence, recommended action
- Links to triggering rule or entity

### Rule
- Configurable validation logic
- Scoped by tenant, payer, department, effective dates
- Versioned and auditable

## Security Model

### Authentication
- Email + password → bcrypt validation
- JWT token generation with 24h expiry
- Refresh tokens for extended sessions
- HttpOnly cookies to prevent XSS

### Authorization
- Role-based access control (RBAC)
- Permissions scoped to resources
- Tenant isolation enforced at database level
- Audit logging of all access

### Data Protection
- PostgreSQL encryption at rest
- HTTPS enforced in production
- PHI masking in logs
- Secure secrets in environment variables
- No sensitive data in error messages

## Scalability Considerations

### Horizontal Scaling
- Stateless API servers (JWT auth)
- Shared PostgreSQL database
- Redis for distributed sessions
- RabbitMQ for async workloads

### Performance
- Database indexing on query-heavy fields
- Redis caching of rules and configurations
- Async validation for long-running checks
- Batch processing for bulk imports

### Observability
- Structured logging (JSON format)
- Audit trail of all claim modifications
- Health check endpoints
- Prometheus metrics (future)

## Integration Architecture

### Adapter Pattern
```typescript
interface IConnector {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  getPatient(mrn: string): Promise<Patient>;
  getEncounter(id: string): Promise<Encounter>;
  // ... other methods
}
```

Each external system (TrakCare, Rhapsody, Payer) has:
- **Connector**: Implements IConnector interface
- **API Client**: HTTP or native calls
- **Mapper**: Converts external format to canonical model
- **Configuration**: Database-driven settings

### Integration Modes
- **Demo**: Mock data, no credentials
- **Simulated**: Real credentials, read-only
- **Production**: Full integration with error handling

## Future Expansion (Phases 2-5)

### Phase 2: Denial Prediction
- Historical claim analysis
- ML model for denial probability
- Root cause analysis

### Phase 3: RCM Workbench
- Claim assignment and tracking
- Approval workflow
- Bulk operations

### Phase 4: Revenue Leakage
- Clinical activity vs. charges comparison
- Unbilled service detection
- Financial impact analysis

### Phase 5: Healthcare Intelligence
- Executive dashboards
- Predictive analytics
- Forecasting and recommendations

---

**Last Updated**: 2026-08-12  
**Status**: Phase 1 - In Development
