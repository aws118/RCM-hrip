# Healthcare Revenue Intelligence Platform (HRIP)
## Phase 4: Revenue Leakage Detection — Implementation Specification

**Status:** SPECIFICATION  
**Version:** 1.0.0  
**Date:** 2026-08-12  
**Target Completion:** Phase 4 Gate

---

## 1. PHASE 4 OVERVIEW

Phase 4 adds Revenue Leakage Detection, identifying unbilled services and financial gaps in the claim lifecycle. The system compares clinical activity (encounters, procedures) to charges, claims, and payments to detect:

- **Unbilled Procedures** - Documented procedures with no associated charge
- **Missing Charges** - Encounters with no charges despite procedures
- **Unclaimed Charges** - Charges created but not included in submitted claims
- **Unpaid Claims** - Claims submitted but not paid by payer
- **Underpaid Claims** - Claims paid less than billed amount
- **Duplicate Billing** - Services billed multiple times

---

## 2. CORE SCOPE

### What Phase 4 Delivers

#### Leakage Detection
- Compare clinical activity to charges
- Identify unbilled services and missing charges
- Analyze claim coverage gaps
- Detect duplicate billing
- Track payment discrepancies

#### Impact Analysis
- Estimated financial impact (in cents)
- Severity assessment (LOW/MEDIUM/HIGH/CRITICAL)
- Confidence scoring (0-1)
- Days-since-service tracking
- Statute of limitations enforcement

#### Recovery Management
- Approve leakage for recovery
- Record actual recovery with amounts
- Track recovery method (new claim, amendment, etc.)
- Calculate recovery rate and metrics
- Maintain recovery timeline

#### Analytics & Reporting
- Leakage statistics by type, severity, status
- Recovery rate and trends
- Top leak sources (departments, procedures)
- Financial projections
- Recovery recommendations

#### Aging Analysis
- Identify services past statute of limitations
- Track days since service
- Highlight time-sensitive items
- Legal compliance checking

### What Phase 4 Does NOT Deliver

- Automatic claim submission
- Automated appeals filing
- Machine learning for leakage prediction (Phase 5+)
- Integration with external clearinghouses
- Real-time payer reconciliation
- Accounting system integration

---

## 3. DATA MODEL

### Leakage Record

```typescript
interface RevenueLeakage {
  id: string;
  tenantId: string;
  encounterId?: string;
  patientId?: string;
  
  // Leakage info
  leakageType: 'UNBILLED_PROCEDURE' | 'UNBILLED_SERVICE' | 'MISSING_CHARGE' | 
              'CHARGE_NOT_CLAIMED' | 'CLAIM_NOT_SUBMITTED' | 'CLAIM_NOT_PAID' |
              'UNDERPAID_CLAIM' | 'DUPLICATE_BILLING';
  estimatedAmount: number;        // In cents
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  confidenceScore: number;        // 0-1
  
  // Clinical details
  clinicalCode?: string;          // ICD/CPT code
  clinicalDescription?: string;
  serviceDate?: Date;
  explanation: string;
  evidence?: any;
  
  // Related entities
  claimId?: string;
  chargeId?: string;
  
  // Status tracking
  status: 'DETECTED' | 'UNDER_REVIEW' | 'APPROVED_FOR_RECOVERY' | 
          'RECOVERED' | 'EXCLUDED' | 'CANNOT_BILL';
  resolutionNotes?: string;
  resolvedBy?: string;
  resolvedAt?: Date;
  
  // Recovery
  recoveredAmount?: number;
  recoveryDate?: Date;
  recoveryMethod?: string;        // NEW_CLAIM, AMENDMENT, etc.
  
  // Legal
  daysSinceService?: number;
  statuteExpired: boolean;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}
```

### Leakage Analytics Record

```typescript
interface LeakageAnalytics {
  id: string;
  tenantId: string;
  analysisDate: Date;
  periodType: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
  
  // Metrics
  totalEncounters: number;
  totalLeakagesDetected: number;
  leakagesUnderReview: number;
  leakagesRecovered: number;
  
  // Financial
  totalEstimatedLeakage: number;  // In cents
  totalRecoveredAmount: number;
  totalPendingRecovery: number;
  
  // Breakdowns
  leakageByType: Record<string, {count, amount}>;
  recoveryByType?: Record<string, {count, amount}>;
  leakageBySeverity: Record<string, {count, amount}>;
  
  // Analysis
  topLeakSources?: Array<{source: string, amount: number}>;
  topProceduresNotBilled?: Array<{code: string, description: string, count: number}>;
  
  // Metrics
  recoveryRatePct: number;
  avgDaysToRecovery?: number;
  
  // Audit
  analyzedBy?: string;
  createdAt: Date;
}
```

---

## 4. LEAKAGE TYPES & DETECTION

### UNBILLED_PROCEDURE
**What:** Procedure documented in encounter but no charge created  
**Severity:** Based on procedure cost (>$50k = CRITICAL)  
**Recovery:** Create new charge and claim  
**Example:** Cardiac catheterization documented, no charge  

### MISSING_CHARGE
**What:** Encounter with procedures but no charges at all  
**Severity:** HIGH (complete gap)  
**Recovery:** Review clinical records, create charges  
**Example:** 3-day inpatient stay with no charges  

### CHARGE_NOT_CLAIMED
**What:** Charge exists but not included in claim submitted  
**Severity:** MEDIUM (charge exists, just not claimed)  
**Recovery:** Submit amended claim or new claim  
**Example:** ER visit charge created but not on the submitted claim  

### CLAIM_NOT_SUBMITTED
**What:** Claim created but never submitted to payer  
**Severity:** HIGH (total revenue loss)  
**Recovery:** Submit claim immediately  
**Example:** Claim stuck in draft status  

### CLAIM_NOT_PAID
**What:** Claim submitted but no payment received  
**Severity:** HIGH (time-sensitive)  
**Recovery:** Follow up with payer, appeal if denied  
**Example:** Claim submitted 60 days ago, no EOB received  

### UNDERPAID_CLAIM
**What:** Claim paid for less than billed amount  
**Severity:** MEDIUM (partial recovery)  
**Recovery:** Appeal underpayment  
**Example:** Billed $10,000, paid $7,500  

### DUPLICATE_BILLING
**What:** Service billed multiple times for same encounter  
**Severity:** CRITICAL (revenue risk/compliance)  
**Recovery:** Identify and remove duplicate  
**Example:** Surgery charge appears twice in claim  

---

## 5. API DESIGN (Phase 4)

### Leakage List Endpoint

#### GET /api/v1/leakage/leakages

List detected revenue leakages with filtering.

**Query Parameters:**
- `leakageType`: Filter by type
- `status`: Filter by status (DETECTED, UNDER_REVIEW, RECOVERED, etc.)
- `severity`: Filter by HIGH|CRITICAL
- `minAmount`: Filter by minimum estimated amount (in cents)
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

### Encounter Analysis Endpoint

#### POST /api/v1/leakage/analyze-encounter/:encounterId

Analyze single encounter for leakage.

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
        "explanation": "...",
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

### Patient Analysis Endpoint

#### POST /api/v1/leakage/analyze-patient/:patientId

Analyze all encounters for patient.

**Response:** Same structure, aggregated across all encounters

---

### Missing Charges Scan

#### POST /api/v1/leakage/scan-missing-charges

Identify encounters older than threshold with no charges.

**Query Parameters:**
- `days`: Threshold (default 30 days)

**Response:** List of MISSING_CHARGE leakages

---

### Claim Coverage Analysis

#### POST /api/v1/leakage/analyze-claim/:claimId

Identify charges not included in submitted claim.

**Response:** List of CHARGE_NOT_CLAIMED leakages

---

### Leakage Report

#### GET /api/v1/leakage/report

Generate comprehensive leakage report with recommendations.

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
        "UNBILLED_PROCEDURE": {"count": 45, "amount": 1200000},
        "CHARGE_NOT_CLAIMED": {"count": 23, "amount": 850000},
        "MISSING_CHARGE": {"count": 12, "amount": 400000}
      },
      "bySeverity": {
        "CRITICAL": {"count": 5, "amount": 450000},
        "HIGH": {"count": 32, "amount": 1200000},
        "MEDIUM": {"count": 43, "amount": 800000}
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

### Approve Recovery

#### POST /api/v1/leakage/:leakageId/approve-recovery

Approve recovery action for leakage item.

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

### Record Recovery

#### POST /api/v1/leakage/:leakageId/record-recovery

Record actual recovery of leakage.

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

## 6. DATABASE SCHEMA (Phase 4)

### revenue_leakage table
- Tracks detected leakage items
- Indexes: tenant_id, leakage_type, status, severity, service_date

### leakage_analytics table
- Aggregated metrics by period
- Indexes: tenant_id, analysis_date, period_type

---

## 7. REPOSITORIES

### RevenueLeakageRepository
- `create()` - Record detected leakage
- `findById()` - Get specific leakage
- `listByTenant()` - Query with filtering
- `updateStatus()` - Change status with resolution notes
- `recordRecovery()` - Record recovery details
- `getLeakageStats()` - Aggregated statistics
- `getLeakageByEncounter()` - All leakages for encounter
- `getHighPriorityLeakages()` - Critical/High items

### LeakageAnalyticsRepository
- `create()` - Create analytics record
- `findLatestByPeriod()` - Get latest report
- `listByTenant()` - Query analytics history
- `getTrendData()` - Historical trends

---

## 8. SERVICE LAYER

**LeakageDetectionService:**
- `analyzeEncounterLeakage()` - Detect unbilled procedures
- `analyzePatientLeakage()` - Aggregate by patient
- `identifyMissingCharges()` - Find encounters with no charges
- `analyzeClaimCoverage()` - Find unclaimed charges
- `generateLeakageReport()` - Create comprehensive report
- `approveLeakageRecovery()` - Mark for recovery
- `recordLeakageRecovery()` - Record actual recovery

---

## 9. DETECTION ALGORITHM

### Severity Calculation

```
Amount-based:
> $50,000     → CRITICAL
> $20,000     → HIGH
> $5,000      → MEDIUM
< $5,000      → LOW

Age adjustment:
> 365 days    → Increase severity 1 level (approaching statute)
> 730 days    → CANNOT_BILL (statute expired)
```

### Confidence Score

- Unbilled procedure (documented but no charge): 0.95
- Missing charge (no procedures or charges): 0.80
- Charge not claimed (charge exists, not in claim): 0.85
- Unpaid claim (submitted, no EOB): 0.90

---

## 10. AUDIT & COMPLIANCE

### Statute of Limitations
- Tracks days since service
- Marks items as statute_expired at 730 days (2 years)
- Prevents billing after expiration

### Audit Logging
- Every detection logged
- Every status change logged
- Every recovery recorded
- User and timestamp tracked

---

## 11. IMPLEMENTATION ROADMAP

### Phase 4a: Core Detection (Current)
- [x] Database schema for leakage tracking
- [x] RevenueLeakageRepository
- [x] LeakageAnalyticsRepository
- [x] LeakageDetectionService
- [x] API endpoints for detection and recovery
- [x] Encounter and patient analysis
- [x] Claim coverage analysis
- [x] Reporting and recommendations

### Phase 4b: Advanced Analysis (Future)
- [ ] Claim vs. payment reconciliation
- [ ] Payer-specific denial patterns
- [ ] Appeal success prediction
- [ ] Recovery timeline optimization
- [ ] Provider-specific leak patterns

### Phase 4c: ML Integration (Future)
- [ ] Leakage prediction model
- [ ] Anomaly detection
- [ ] Recovery priority optimization
- [ ] Automated recovery recommendations

---

## 12. TESTING REQUIREMENTS

### Unit Tests
- Severity calculation
- Confidence scoring
- Statute expiration logic
- Statistics aggregation

### Integration Tests
- Detect unbilled procedures
- Identify missing charges
- Analyze claim coverage
- Record recovery
- Generate reports

### Test Data
- Various leakage types
- Different severity levels
- Statute-expired items
- Multi-encounter patients

---

## 13. MONITORING & ALERTS

### Key Metrics
- Total estimated leakage
- Recovery rate (recovered / detected)
- Average days to recovery
- Items by severity
- Items approaching statute

### Alerts
- Items approaching statute limit (< 30 days)
- High-value leakage items (> $50k)
- Unclaimed charges (> 30 days old)
- Low recovery rate (< 20%)

---

## 14. PERFORMANCE

### Query Optimization
- Indexes on tenant_id, leakage_type, status, severity
- Filtered queries with pagination
- Aggregation queries with GROUP BY

### Caching
- Cache analytics for 24 hours
- Cache top leak sources for 12 hours
- Invalidate on new leakage detection

---

## Questions?

- **API**: See [docs/API.md](./docs/API.md) for all endpoints
- **Phase 1**: Validation system
- **Phase 2**: Denial prediction
- **Phase 3**: RCM Workbench
- **Phase 5**: Intelligence platform

---

**Last Updated**: 2026-08-12  
**Status**: Phase 4 - Core Implementation Complete
