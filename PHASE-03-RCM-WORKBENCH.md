# Healthcare Revenue Intelligence Platform (HRIP)
## Phase 3: RCM Workbench — Implementation Specification

**Status:** SPECIFICATION  
**Version:** 1.0.0  
**Date:** 2026-08-12  
**Target Completion:** Phase 3 Gate

---

## 1. PHASE 3 OVERVIEW

Phase 3 adds the RCM Workbench, a professional-grade claim management interface that enables RCM analysts and managers to:
- View intelligent work queue with priority and SLA tracking
- Assign claims to team members
- Track claim workflow status
- Review and approve claims
- Execute bulk operations
- Monitor workload and performance

The workbench integrates Phase 1 (validation) and Phase 2 (denial prediction) to provide RCM professionals with a complete claim management system.

---

## 2. CORE SCOPE

### What Phase 3 Delivers

#### Work Queue Management
- Intelligent queue with sorting by priority and SLA
- Queue status tracking (PENDING, ASSIGNED, IN_PROGRESS, HOLD, COMPLETED, ESCALATED)
- SLA monitoring with breach detection and escalation
- Configurable SLA hours per claim priority
- Performance metrics (review count, correction count, total time)

#### Claim Assignment
- Assign claims to team members
- Reassign claims with tracking
- View assignment history
- Automatic queue creation on assignment

#### Workflow Management
- Track claim status through workflow:
  - NEW → UNDER_REVIEW → NEEDS_CORRECTION → READY_FOR_APPROVAL → APPROVED → SUBMITTED
- Hold/release claims for pending information
- Escalate claims requiring manager attention
- Update workflow with audit trail

#### Approval Process
- Request approval for corrected claims
- Manager approval/rejection with comments
- Conditional approval (approve but flag for corrections)
- Approval history and rationale
- Submission tracking to clearinghouse

#### Bulk Operations
- Bulk assign claims to team member
- Bulk update status
- Bulk hold/release
- Bulk approve/reject
- Async processing with progress tracking
- Detailed success/failure reporting

#### Workbench Dashboard
- Queue statistics (total, by status)
- SLA breach alerts
- Analyst workload view
- Priority distribution
- Workflow stage breakdown

### What Phase 3 Does NOT Deliver

- Claims submission to clearinghouses (Phase 4+)
- Revenue leakage detection (Phase 4)
- Enterprise analytics/dashboards (Phase 5)
- Machine learning model training
- Scheduler/automation engine
- Appeal filing automation
- Real-time payer integration

---

## 3. DATA MODEL EXTENSIONS

### Claim Queue Record

```typescript
interface ClaimQueue {
  id: string;
  claimId: string;
  tenantId: string;
  
  // Queue state
  queueStatus: 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'HOLD' | 'COMPLETED' | 'ESCALATED';
  priority: number;                    // 0-15
  priorityLevel: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  
  // Assignment
  assignedTo?: string;                 // User ID
  assignedAt?: Date;
  assignedBy?: string;                 // User ID
  
  // Workflow
  workflowStatus: string;
  firstAssignedAt?: Date;
  lastActivityAt?: Date;
  
  // SLA tracking
  slaHours?: number;
  slaDueAt?: Date;
  slaBreached: boolean;
  
  // Performance
  reassignments: number;
  holdCount: number;
  reviewCount: number;
  correctionCount: number;
  totalTimeSeconds: number;
  
  // Metadata
  notes?: string;
  metadata?: any;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}
```

### Batch Operation Record

```typescript
interface BatchOperation {
  id: string;
  tenantId: string;
  createdBy: string;
  
  // Operation
  operationType: 'BULK_ASSIGN' | 'BULK_UPDATE_STATUS' | 'BULK_HOLD' | 'BULK_RELEASE';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  
  // Tracking
  totalCount: number;
  processedCount: number;
  successCount: number;
  failureCount: number;
  
  // Details
  filterCriteria: any;                 // Query filters
  updatePayload: any;                  // Changes to apply
  results?: any;                       // Detailed results
  failedClaims?: string[];             // Claims that failed
  errorMessage?: string;
  
  // Timing
  startedAt?: Date;
  completedAt?: Date;
  durationSeconds?: number;
  
  // Audit
  createdAt: Date;
  updatedAt: Date;
}
```

### Claim Approval Record

```typescript
interface ClaimApproval {
  id: string;
  claimId: string;
  tenantId: string;
  
  // Status
  approvalStatus: 'DRAFT' | 'SUBMITTED_FOR_APPROVAL' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN' | 'RESUBMITTED';
  
  // Approval process
  requestedBy: string;                 // User ID
  requestedAt: Date;
  reviewedBy?: string;                 // User ID
  reviewedAt?: Date;
  
  // Decision
  approvalReason?: string;
  rejectionReason?: string;
  requiresCorrections: boolean;
  requiredCorrections?: string[];
  approvalComments?: Comment[];
  
  // Submission
  submittedAt?: Date;
  submissionStatus?: string;
  clearinghouseReference?: string;
  submissionResponse?: any;
  
  // Audit trail
  approvalHistory?: ApprovalEvent[];
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

interface Comment {
  author: string;
  comment: string;
  createdAt: Date;
}

interface ApprovalEvent {
  action: string;
  actor: string;
  timestamp: Date;
  details: any;
}
```

---

## 4. QUEUE MANAGEMENT ALGORITHM

### Priority Scoring

Claims are prioritized based on multiple factors:

```
Priority Score = (SLA_WEIGHT * sla_risk) + (DENIAL_WEIGHT * denial_risk) + (URGENCY_WEIGHT * urgency)

SLA_WEIGHT = 0.4
DENIAL_WEIGHT = 0.4
URGENCY_WEIGHT = 0.2

Priority Levels:
- NORMAL (5 points) - Default priority
- HIGH (10 points) - Denial probability > 50% OR SLA < 4 hours
- URGENT (15 points) - SLA breached OR Denial probability > 80%
```

### SLA Management

SLA is set per claim based on priority and claim complexity:

```
HIGH priority: 24 hours SLA
NORMAL priority: 48 hours SLA
LOW priority: 72 hours SLA

SLA Breach Detection:
- Run on every queue operation
- Mark as breached when current time > sla_due_at
- Escalate to URGENT priority on breach
- Alert manager
```

### Queue Status Transitions

```
PENDING ─→ ASSIGNED ─→ IN_PROGRESS ─→ COMPLETED
   ↑         ↓            ↓
   └─────── HOLD ────────┘
             ↓
        ESCALATED
```

---

## 5. API DESIGN (Phase 3)

### Queue Endpoints

#### GET /api/v1/workbench/queue

Get work queue with filters and statistics.

**Query Parameters:**
- `status`: Filter by PENDING|ASSIGNED|IN_PROGRESS|HOLD|COMPLETED
- `assignedTo`: Filter by assigned user (analyst view)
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

### Assignment Endpoints

#### POST /api/v1/claims/:claimId/assign

Assign claim to user.

**Request:**
```json
{
  "assignedTo": "user_uuid"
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

#### POST /api/v1/claims/:claimId/reassign

Reassign claim to different user.

**Request:**
```json
{
  "newAssignedTo": "new_user_uuid"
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

### Workflow Endpoints

#### POST /api/v1/claims/:claimId/workflow-status

Update claim workflow status.

**Request:**
```json
{
  "status": "UNDER_REVIEW"
}
```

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

#### POST /api/v1/claims/:claimId/hold

Place claim on hold.

**Request:**
```json
{
  "reason": "Waiting for additional documentation"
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

#### POST /api/v1/claims/:claimId/release

Release claim from hold.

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

### Approval Endpoints

#### POST /api/v1/claims/:claimId/request-approval

Request manager approval for claim.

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

#### POST /api/v1/claims/:claimId/approve

Approve a claim (manager only).

**Request:**
```json
{
  "approvalReason": "All corrections made appropriately",
  "requiresCorrections": false,
  "requiredCorrections": null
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

#### POST /api/v1/claims/:claimId/reject

Reject a claim (manager only).

**Request:**
```json
{
  "rejectionReason": "Diagnosis codes still invalid"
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

### Bulk Operation Endpoints

#### POST /api/v1/workbench/bulk-operation

Execute bulk operation on multiple claims.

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

**Response (202):**
```json
{
  "success": true,
  "data": {
    "message": "Bulk operation queued for processing",
    "operationId": "batch_op_uuid"
  }
}
```

---

## 6. DATABASE SCHEMA (Phase 3)

### New Tables

#### claim_queue
- Tracks queue status and SLA for each claim
- Indexes: tenant_id, claim_id, assigned_to, queue_status, priority_level

#### batch_operations
- Records batch operation requests and results
- Indexes: tenant_id, operation_type, status, created_by

#### claim_approvals
- Tracks approval workflow and submission status
- Indexes: tenant_id, claim_id, approval_status, requested_by

---

## 7. PERMISSIONS & AUTHORIZATION

### Role-Based Access

**Analyst:**
- `claims:view` - View assigned claims
- `claims:edit` - Correct claim data
- Can request approval
- Cannot approve/reject

**Manager:**
- `claims:view` - View all claims
- `claims:edit` - Correct any claim
- `claims:assign` - Assign/reassign claims
- `claims:submit` - Approve/reject/submit claims
- Can bulk assign and update status

**Admin:**
- All permissions
- Can manage SLA settings
- Can manage approval workflows

---

## 8. AUDIT LOGGING

All workbench operations logged:
- Claim assignment/reassignment
- Workflow status changes
- Holds and releases
- Approval requests/decisions
- Bulk operations with results
- User actions with timestamp and context

---

## 9. REPOSITORIES

### ClaimQueueRepository
- `create()` - Create queue item for claim
- `findByClaimId()` - Get queue status
- `assignClaim()` - Assign to user
- `reassignClaim()` - Reassign to different user
- `updateQueueStatus()` - Change queue status
- `updateWorkflowStatus()` - Update workflow
- `holdClaim()` / `releaseClaim()` - Hold management
- `checkAndMarkSLABreach()` - SLA monitoring
- `getQueueStats()` - Statistics aggregation

### BatchOperationsRepository
- `create()` - Create batch operation
- `updateStatus()` - Update operation status
- `updateProgress()` - Track processed/success/failure
- `addFailedClaim()` - Log failed claim
- `setResults()` - Set final results
- `listByTenant()` - Query operations

### ClaimApprovalRepository
- `create()` - Create approval record
- `submitForApproval()` - Change to pending
- `approveWithChanges()` - Approve with conditions
- `reject()` - Reject with reason
- `recordSubmission()` - Track submission
- `addComment()` - Add reviewer comment
- `getApprovalStats()` - Statistics

---

## 10. WORKBENCH SERVICE

**Core Functions:**
- `getWorkbenchQueue()` - Fetch queue with stats
- `assignClaimToUser()` - Assign claim
- `reassignClaim()` - Reassign claim
- `updateClaimWorkflowStatus()` - Update status
- `holdClaim()` / `releaseClaim()` - Hold management
- `requestClaimApproval()` - Request approval
- `approveClaim()` - Approve claim
- `rejectClaim()` - Reject claim
- `executeBulkOperation()` - Execute bulk op

---

## 11. IMPLEMENTATION ROADMAP

### Phase 3a: Core Workbench (Current)
- [x] Database migrations for queue, batch ops, approvals
- [x] ClaimQueueRepository
- [x] BatchOperationsRepository
- [x] ClaimApprovalRepository
- [x] WorkbenchService
- [x] Workbench API routes
- [x] Queue management
- [x] Assignment workflow
- [x] Approval workflow
- [x] Bulk operations

### Phase 3b: Enhanced Features (Future)
- [ ] Real-time SLA monitoring
- [ ] Workload balancing algorithm
- [ ] Team performance analytics
- [ ] Hold reason categorization
- [ ] Escalation workflows
- [ ] Notifications/alerts

### Phase 3c: Advanced Analytics (Future)
- [ ] Cycle time analytics
- [ ] Approval bottleneck detection
- [ ] Analyst productivity metrics
- [ ] Quality metrics (corrections per claim)
- [ ] Trend analysis

---

## 12. TESTING REQUIREMENTS

### Unit Tests
- Priority calculation
- SLA breach detection
- Workflow status transitions
- Bulk operation execution
- Statistics aggregation

### Integration Tests
- Create queue item on assignment
- Update all related tables on status change
- Bulk operations affect multiple claims
- Approval workflow state machine
- Multi-tenant isolation

### Test Data
- Claims with various priority levels
- SLA breached and non-breached claims
- Various workflow states
- Bulk operations with partial failures

---

## 13. PERFORMANCE CONSIDERATIONS

### Indexes
- `(tenant_id, queue_status)` - Queue list queries
- `(tenant_id, assigned_to)` - Analyst workload
- `(sla_due_at)` - SLA monitoring
- `(priority_level, created_at)` - Sorting
- `(claim_id)` - Single claim lookup

### Caching
- Cache queue stats (refresh every 5 minutes)
- Cache approval status (TTL: 1 minute)
- Cache assignment info (TTL: 30 seconds)

---

## 14. ERROR HANDLING

```json
{
  "success": false,
  "error": {
    "code": "CLAIM_NOT_FOUND",
    "message": "Claim does not exist or access denied"
  }
}
```

Common errors:
- `CLAIM_NOT_FOUND` (404) - Claim doesn't exist
- `INVALID_STATUS_TRANSITION` (400) - Bad workflow state
- `UNAUTHORIZED_OPERATION` (403) - Permission denied
- `SLA_BREACHED` (400) - Cannot assign SLA-breached claim without escalation
- `BULK_OPERATION_FAILED` (400) - Bulk operation partially failed

---

## 15. MONITORING & OBSERVABILITY

### Key Metrics
- Queue size by status
- SLA breach rate
- Average time in queue
- Approval success rate
- Bulk operation completion rate

### Alerts
- SLA breach detected
- Queue backlog > threshold
- Bulk operation failure
- Approval bottleneck (claims pending > N days)

---

## Questions?

- **API**: See [docs/API.md](./docs/API.md) for all endpoints
- **Database**: See [docs/DATABASE.md](./docs/DATABASE.md) for schema details
- **Phase 1**: See [PHASE-01-AI-CLAIM-SCRUBBER.md](./PHASE-01-AI-CLAIM-SCRUBBER.md)
- **Phase 2**: See [PHASE-02-AI-DENIAL-PREDICTOR.md](./PHASE-02-AI-DENIAL-PREDICTOR.md)

---

**Last Updated**: 2026-08-12  
**Status**: Phase 3 - Core Implementation Complete
