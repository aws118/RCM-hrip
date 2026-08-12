# Healthcare Revenue Intelligence Platform (HRIP)
## Phase 2: AI Denial Predictor — Implementation Specification

**Status:** SPECIFICATION  
**Version:** 1.0.0  
**Date:** 2026-08-12  
**Target Completion:** Phase 2 Gate

---

## 1. PHASE 2 OVERVIEW

Phase 2 adds predictive analytics and denial analysis to HRIP, enabling proactive identification and prevention of claim denials. This phase builds on Phase 1's validation findings to predict denial probability and track actual claim outcomes.

**Key Capabilities:**
- AI-powered denial probability prediction (0-100%)
- Risk factor identification and prioritization
- Historical denial analysis and trending
- Appeal tracking and outcome management
- Financial impact analysis (denied amounts, recovery rates)

---

## 2. CORE SCOPE

### What Phase 2 Delivers

#### Denial Prediction Engine
- Calculate denial probability for claims based on:
  - Validation findings (BLOCK, ERROR, WARNING counts)
  - Provider credentials and network status
  - Coverage verification and authorization
  - Historical denial patterns by payer
  - Diagnosis-procedure combinations
  - Procedure-modifier validity
  - Documentation completeness

#### Risk Analysis
- Identify top risk factors for each claim
- Rank risk factors by impact
- Provide actionable recommendations
- Generate risk explanations in plain language
- Track which validation findings contribute to denial risk

#### Denial Outcome Tracking
- Record actual claim outcomes (PAID, DENIED, PARTIAL_DENIAL, APPEALED, WITHDRAWN)
- Store denial codes and reasons from payers
- Track appeal process and outcomes
- Record financial impact (billed vs. paid vs. denied amounts)
- Timeline tracking (submission to resolution)

#### Historical Analysis
- Calculate denial rates by:
  - Payer
  - Diagnosis code
  - Procedure code
  - Provider
  - Department
  - Time period
- Identify trends in denial patterns
- Benchmark against industry standards
- Track most common denial codes

#### Analytics & Reporting
- Denial statistics dashboard (total, by type, trend)
- High-risk claim alerts
- Appeal success rates
- Financial recovery analysis
- Denial prevention recommendations

### What Phase 2 Does NOT Deliver

- Claims submission to clearinghouses (Phase 3)
- RCM workbench assignment/workflow (Phase 3)
- Automatic appeal filing
- Revenue leakage detection (Phase 4)
- Enterprise analytics/dashboards (Phase 5)
- ML model training/fine-tuning
- Integration with external clearinghouses
- Real-time payer denial feeds

---

## 3. DATA MODEL EXTENSIONS

### Denial Prediction Record

```typescript
interface DenialPrediction {
  id: string;
  claimId: string;
  tenantId: string;
  
  // Prediction results
  denialProbability: number;           // 0.0000 to 1.0000
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  riskExplanation: string;
  
  // Risk factors
  topRiskFactors: RiskFactor[];
  contributingFindings: string[];      // Finding IDs
  
  // Model information
  modelVersion: string;
  modelConfidence?: number;            // 0-100
  modelTrainedAt?: Date;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

interface RiskFactor {
  name: string;                        // e.g., "Missing provider NPI"
  score: number;                       // 0.0 to 1.0
  category: string;                    // validation, provider, coverage, etc.
  explanation: string;
}
```

### Denial Outcome Record

```typescript
interface DenialOutcome {
  id: string;
  claimId: string;
  tenantId: string;
  
  // Outcome
  outcomeStatus: 'PAID' | 'DENIED' | 'PARTIAL_DENIAL' | 'APPEALED' | 'WITHDRAWN';
  denialCode?: string;                 // Code from payer
  denialReason?: string;               // Reason from payer
  denialDetails?: any;                 // Additional payer details
  
  // Appeal tracking
  appealed: boolean;
  appealStatus?: 'PENDING' | 'IN_PROGRESS' | 'APPROVED' | 'DENIED' | 'RESOLVED';
  appealReason?: string;
  appealCount: number;
  
  // Financial impact
  billedAmount?: number;               // In cents
  paidAmount?: number;
  deniedAmount?: number;
  
  // Timeline
  submissionDate?: Date;
  responseDate?: Date;
  appealDate?: Date;
  resolutionDate?: Date;
  
  // Audit
  reportedBy?: string;                 // User ID
  reportedAt?: Date;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}
```

### Claim Extensions

New columns added to `claims` table:

```sql
-- Denial prediction tracking
estimated_denial_probability DECIMAL(5,4)   -- 0.0000 to 1.0000
estimated_denial_risk VARCHAR(50)           -- LOW, MEDIUM, HIGH, CRITICAL
denial_risk_factors JSONB                   -- Array of risk factors
last_denial_prediction_at TIMESTAMP

-- Actual denial tracking
denial_status VARCHAR(50)                   -- NOT_SUBMITTED, SUBMITTED, PAID, DENIED, etc.
denial_outcome_id UUID REFERENCES denial_outcomes(id)
```

---

## 4. DENIAL PREDICTION ALGORITHM

### Risk Scoring

The denial prediction model calculates risk by analyzing multiple factors:

#### Validation Findings (40% weight)
- **BLOCK findings**: 0.3 points per finding (max 1.0)
  - "Blocking issues significantly increase denial risk"
- **ERROR findings**: 0.15 points per finding (when > 2)
  - "Coding or data quality issues"
- **WARNING findings**: 0.05 points per finding (when > 5)
  - "Accumulation of compliance issues"

#### Provider Issues (15% weight)
- Missing provider NPI: +0.25 points
- Provider not in-network: +0.20 points
- Outdated credentials: +0.15 points

#### Coverage Issues (25% weight)
- No active coverage: +0.35 points
- Coverage expired: +0.30 points
- Coverage not verified: +0.20 points

#### Historical Patterns (10% weight)
- High denial rate for payer: +0.10 points
- Rare procedure-diagnosis combo: +0.15 points

#### Documentation (10% weight)
- Missing required documents: +0.20 points
- Incomplete authorization: +0.15 points

### Risk Level Calculation

```typescript
if (denialProbability >= 0.70) {
  riskLevel = 'CRITICAL'   // Immediate action required
} else if (denialProbability >= 0.50) {
  riskLevel = 'HIGH'       // Review before submission
} else if (denialProbability >= 0.30) {
  riskLevel = 'MEDIUM'     // Monitor and validate
} else {
  riskLevel = 'LOW'        // Likely approvable
}
```

---

## 5. API DESIGN (Phase 2)

### Denial Prediction Endpoints

#### POST /api/v1/claims/:claimId/denial-prediction
Predict denial probability for a claim.

**Request:**
```bash
curl -X POST "http://localhost:3001/api/v1/claims/CLM001/denial-prediction" \
  -H "Authorization: Bearer <token>"
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "prediction": {
      "id": "PRED001",
      "claimId": "CLM001",
      "denialProbability": 0.65,
      "riskLevel": "HIGH",
      "riskExplanation": "This claim has a 65.0% estimated denial probability based on 3 risk factors. Key concerns: Missing provider NPI, 2 validation errors.",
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
      "contributingFindings": ["FND001", "FND002", "FND003"],
      "modelVersion": "1.0.0",
      "modelConfidence": 75,
      "createdAt": "2026-08-12T10:30:00Z"
    }
  }
}
```

---

#### GET /api/v1/claims/:claimId/denial-prediction
Get stored denial prediction for a claim.

**Request:**
```bash
curl -X GET "http://localhost:3001/api/v1/claims/CLM001/denial-prediction" \
  -H "Authorization: Bearer <token>"
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "prediction": { /* same as above */ }
  }
}
```

---

#### GET /api/v1/claims/:claimId/denial-risk-factors
Get detailed risk analysis with recommendations.

**Request:**
```bash
curl -X GET "http://localhost:3001/api/v1/claims/CLM001/denial-risk-factors" \
  -H "Authorization: Bearer <token>"
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "analysis": {
      "claimId": "CLM001",
      "denialProbability": 0.65,
      "riskLevel": "HIGH",
      "riskFactors": [
        {
          "name": "Missing provider NPI",
          "score": 0.25,
          "category": "provider",
          "explanation": "..."
        }
      ],
      "riskExplanation": "...",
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

#### POST /api/v1/claims/:claimId/denial-outcome
Record actual claim outcome (used after payer response).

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
    "claimId": "CLM001"
  }
}
```

---

#### GET /api/v1/denial-analysis/stats
Get denial statistics for tenant (aggregated).

**Request:**
```bash
curl -X GET "http://localhost:3001/api/v1/denial-analysis/stats" \
  -H "Authorization: Bearer <token>"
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
            { "code": "COB", "count": 12 },
            { "code": "AUTH", "count": 8 },
            { "code": "MED", "count": 7 }
          ]
        }
      }
    }
  }
}
```

---

## 6. DATABASE SCHEMA (Phase 2)

### New Tables

#### denial_predictions
```sql
CREATE TABLE denial_predictions (
  id UUID PRIMARY KEY,
  claim_id UUID NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  denial_probability DECIMAL(5,4) NOT NULL,
  risk_level VARCHAR(50) NOT NULL,
  risk_explanation TEXT NOT NULL,
  
  top_risk_factors JSONB NOT NULL,
  contributing_findings JSONB,
  
  model_version VARCHAR(50) NOT NULL,
  model_confidence INTEGER,
  model_trained_at TIMESTAMP,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  INDEX (tenant_id),
  INDEX (claim_id),
  INDEX (risk_level),
  INDEX (denial_probability),
  INDEX (created_at)
);
```

#### denial_outcomes
```sql
CREATE TABLE denial_outcomes (
  id UUID PRIMARY KEY,
  claim_id UUID NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  outcome_status VARCHAR(50) NOT NULL,
  denial_code VARCHAR(50),
  denial_reason TEXT,
  denial_details JSONB,
  
  appealed BOOLEAN DEFAULT FALSE,
  appeal_status VARCHAR(50),
  appeal_reason TEXT,
  appeal_count INTEGER DEFAULT 0,
  
  billed_amount BIGINT,
  paid_amount BIGINT,
  denied_amount BIGINT,
  
  submission_date TIMESTAMP,
  response_date TIMESTAMP,
  appeal_date TIMESTAMP,
  resolution_date TIMESTAMP,
  
  reported_by UUID REFERENCES users(id),
  reported_at TIMESTAMP,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  INDEX (tenant_id),
  INDEX (claim_id),
  INDEX (outcome_status),
  INDEX (denial_code),
  INDEX (response_date)
);
```

### Modified Tables

#### claims
- Add `estimated_denial_probability DECIMAL(5,4)`
- Add `estimated_denial_risk VARCHAR(50)`
- Add `denial_risk_factors JSONB`
- Add `last_denial_prediction_at TIMESTAMP`
- Add `denial_status VARCHAR(50)`
- Add `denial_outcome_id UUID REFERENCES denial_outcomes(id)`

---

## 7. RISK FACTORS CATALOG

### Validation-Based Risk Factors
- Blocking validation issues (each blocking finding adds risk)
- Multiple validation errors (> 2 adds risk)
- Accumulation of warnings (> 5 adds risk)

### Provider-Based Risk Factors
- Missing provider NPI
- Provider not in-network
- Provider not credentialed with payer
- Outdated or expired credentials

### Coverage-Based Risk Factors
- No active coverage on service date
- Coverage terminated
- Coverage not yet active
- Secondary/primary sequence incorrect

### Authorization-Based Risk Factors
- Authorization required but not present
- Authorization expired
- Procedure not within authorized scope
- Diagnosis not within authorized scope

### Historical Risk Factors
- High denial rate for payer (> 20%)
- Unusual procedure-diagnosis combination
- Rare procedure code for provider
- Off-hours or weekend admission

### Documentation-Based Risk Factors
- Missing required attachments
- Incomplete authorization letter
- No operative report for surgery
- Missing pathology/lab results

---

## 8. REPOSITORIES

### DenialPredictionRepository
- `create()` - Create prediction record
- `findByClaimId()` - Get latest prediction
- `findById()` - Get specific prediction
- `listByTenant()` - List with filtering
- `getHighRiskPredictions()` - Get CRITICAL/HIGH risk
- `update()` - Update existing prediction
- `deleteByClaimId()` - Delete prediction
- `getStats()` - Aggregated statistics

### DenialOutcomeRepository
- `create()` - Record denial outcome
- `findByClaimId()` - Get outcome for claim
- `findById()` - Get specific outcome
- `listByTenant()` - List with date filtering
- `recordAppeal()` - Mark claim as appealed
- `updateAppealStatus()` - Update appeal progress
- `getDeniedClaimsStats()` - Denial statistics
- `getTopDenialCodes()` - Most common codes

---

## 9. AUTHORIZATION & AUDIT

### Permissions
- `findings:view` - View denial predictions and risk analysis
- `claims:create` - Create denial outcome records
- `rules:manage` - Manage denial prediction rules (future)
- `audit:view` - View denial analytics

### Audit Logging
All denial prediction operations are logged:
- User ID
- Timestamp
- Action (prediction_created, outcome_recorded, appeal_filed)
- Claim ID
- Risk level and probability
- Denial code and reason

---

## 10. IMPLEMENTATION ROADMAP

### Phase 2a: Core Denial Prediction (Current)
- [x] Database migrations for denial_predictions and denial_outcomes
- [x] DenialPredictionRepository
- [x] DenialOutcomeRepository
- [x] DenialPredictionService
- [x] Denial Prediction API routes
- [x] Risk factor analysis
- [x] Basic statistics

### Phase 2b: Enhanced Analytics (Future)
- [ ] Historical denial trending
- [ ] Payer-specific denial patterns
- [ ] Appeal success rate tracking
- [ ] Financial recovery analysis
- [ ] Denial prevention recommendations

### Phase 2c: ML Model Integration (Future)
- [ ] Training pipeline for denial model
- [ ] Real claim outcome feedback loop
- [ ] Model accuracy tracking
- [ ] A/B testing framework
- [ ] Model versioning and rollback

---

## 11. TESTING REQUIREMENTS

### Unit Tests
- Risk factor calculation logic
- Risk level determination
- Probability computation
- Statistics aggregation

### Integration Tests
- Create prediction for claim
- Record denial outcome
- Update appeal status
- Retrieve denial statistics
- Multi-tenant isolation

### Test Data
- Claim with multiple BLOCK findings
- Claim with missing coverage
- Claim with provider issues
- Historical outcomes for trending

---

## 12. ERROR HANDLING

```typescript
// Claim not found
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Claim not found"
  }
}

// Invalid outcome status
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid outcome status"
  }
}

// No prediction available
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "No prediction found for this claim"
  }
}
```

---

## 13. MONITORING & OBSERVABILITY

### Key Metrics
- Average denial probability (tenant, payer, provider)
- High-risk claims count
- Actual denial rate vs. predicted rate
- Appeal success rate
- Financial impact (total denied amount)
- Model prediction accuracy (prediction vs. actual)

### Alerts
- High-risk claims requiring immediate review
- Denial rate exceeding threshold
- Appeal success rate declining
- Prediction accuracy degrading

---

## Questions?

- **API**: See [docs/API.md](./docs/API.md) for all endpoints
- **Database**: See [docs/DATABASE.md](./docs/DATABASE.md) for schema details
- **Architecture**: See [ARCHITECTURE.md](./ARCHITECTURE.md) for system overview
- **Phase 1**: See [PHASE-01-AI-CLAIM-SCRUBBER.md](./PHASE-01-AI-CLAIM-SCRUBBER.md) for validation foundation

---

**Last Updated**: 2026-08-12  
**Status**: Phase 2 - Core Implementation Complete
