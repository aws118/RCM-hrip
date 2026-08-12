# Healthcare Revenue Intelligence Platform (HRIP)

TrakCare-Compatible Enterprise RCM AI Platform

## Overview

HRIP is a production-ready healthcare revenue intelligence platform designed to integrate with hospital environments without replacing existing EHR systems. The platform validates claims, detects errors, and supports RCM professionals through an intelligent workbench.

**Phase 1 Focus:** AI Claim Scrubber - Validate claims before submission, detect errors, and provide AI-powered explanations.

## Quick Start

### Prerequisites

- Node.js 20+ LTS
- pnpm 9+
- Docker & Docker Compose
- PostgreSQL 15+ (via Docker)

### Development Setup

```bash
# 1. Clone repository
git clone <repo-url>
cd hrip

# 2. Install dependencies
pnpm install

# 3. Start Docker services
pnpm docker:up

# 4. Run database migrations
pnpm db:migrate

# 5. Seed test data
pnpm db:seed

# 6. Start dev servers
pnpm dev
```

Services will be available at:
- **Web UI:** http://localhost:3000
- **API:** http://localhost:3001
- **Database:** postgres://hrip_user:secure_password@localhost:5432/hrip
- **RabbitMQ:** http://localhost:15672 (guest/guest)
- **Redis:** redis://localhost:6379

## Project Structure

```
hrip/
├── apps/
│   ├── web/              # Next.js frontend
│   └── api/              # Express backend API
├── services/
│   ├── claim-scrubber/   # Validation engine
│   ├── integration-service/
│   └── notification-service/
├── packages/
│   ├── domain/           # Shared types
│   ├── database/         # Data layer
│   ├── auth/             # Authentication
│   ├── rules/            # Rule engine
│   ├── audit/            # Audit logging
│   └── shared/           # Utilities
├── integrations/
│   ├── trakcare/         # TrakCare adapter
│   ├── rhapsody/         # Rhapsody connector
│   └── payer/            # Payer integration
├── infra/
│   ├── docker/           # Docker setup
│   ├── kubernetes/       # K8s manifests
│   └── terraform/        # IaC templates
└── docs/                 # Documentation
```

## Documentation

- **[PHASE-01-AI-CLAIM-SCRUBBER.md](./PHASE-01-AI-CLAIM-SCRUBBER.md)** - Phase 1 implementation specification
- **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)** - System architecture
- **[docs/API.md](./docs/API.md)** - REST API documentation
- **[docs/DATABASE.md](./docs/DATABASE.md)** - Database schema
- **[docs/TRAKCARE-INTEGRATION.md](./docs/TRAKCARE-INTEGRATION.md)** - TrakCare adapter guide
- **[docs/SECURITY.md](./docs/SECURITY.md)** - Security guidelines
- **[docs/TESTING.md](./docs/TESTING.md)** - Testing strategy

## Key Features (Phase 1)

- ✅ **Multi-tenant architecture** - Support multiple hospitals
- ✅ **Claim ingestion** - CSV, JSON, REST API, HL7, FHIR
- ✅ **Rule-based validation** - Configurable, versioned, audited rules
- ✅ **Finding generation** - Detailed explanations of validation errors
- ✅ **RCM workbench** - Professional claim queue and detail views
- ✅ **Audit logging** - Immutable trail of all changes
- ✅ **Authentication & RBAC** - JWT + role-based access control
- ✅ **TrakCare integration** - Adapter framework (simulated + production)
- ✅ **Docker ready** - Complete dev environment

## Development Commands

```bash
# Install dependencies
pnpm install

# Start development servers (all services in parallel)
pnpm dev

# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Type checking
pnpm type-check

# Linting
pnpm lint

# Code formatting
pnpm format

# Database commands
pnpm db:migrate       # Run pending migrations
pnpm db:rollback      # Rollback last migration
pnpm db:seed          # Seed test data
pnpm db:reset         # Reset database completely

# Docker commands
pnpm docker:up        # Start services
pnpm docker:down      # Stop services
pnpm docker:logs      # View logs
```

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

```bash
# API
NODE_ENV=development
API_PORT=3001
API_LOG_LEVEL=debug

# Database
DATABASE_URL=postgres://hrip_user:secure_password@localhost:5432/hrip

# JWT
JWT_SECRET=your-super-secret-key-minimum-32-chars
JWT_EXPIRES_IN=24h
REFRESH_TOKEN_SECRET=your-refresh-secret-key-minimum-32-chars
REFRESH_TOKEN_EXPIRES_IN=30d

# AI/OpenAI
OPENAI_API_KEY=sk-...
OPENAI_API_BASE=https://api.openai.com/v1

# Storage (S3-compatible)
S3_BUCKET=hrip-claims
S3_REGION=us-east-1
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...

# Redis
REDIS_URL=redis://localhost:6379

# RabbitMQ
RABBITMQ_URL=amqp://guest:guest@localhost:5672

# TrakCare (mock by default)
TRAKCARE_MODE=demo  # demo | simulated | production
TRAKCARE_API_URL=https://trakcare.hospital.local/api
TRAKCARE_API_KEY=...
```

## API Overview

### Authentication
```bash
POST /api/v1/auth/login
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
```

### Claims
```bash
POST   /api/v1/claims              # Create claim
GET    /api/v1/claims              # List claims (paginated)
GET    /api/v1/claims/{id}         # Get claim detail
PUT    /api/v1/claims/{id}         # Update claim
GET    /api/v1/claims/{id}/findings # Get validation findings
POST   /api/v1/claims/{id}/validate # Manually validate
GET    /api/v1/claims/{id}/history  # Get audit trail
```

### Queue
```bash
GET    /api/v1/queue              # Get work queue
```

### Rules
```bash
GET    /api/v1/rules              # List rules
POST   /api/v1/rules              # Create rule (admin)
PUT    /api/v1/rules/{id}         # Update rule (admin)
```

## Integration Modes

### Demo Mode (Default)
- Mock TrakCare API with synthetic data
- No credentials required
- Perfect for development and testing

### Simulated Mode
- Real TrakCare credentials required
- Read-only access
- For integration testing with customer environment

### Production Mode
- Full integration with customer's TrakCare
- Requires sign-off
- Error handling and retry logic

## Testing

Run the test suite:

```bash
# All tests
pnpm test

# Watch mode
pnpm test --watch

# Coverage report
pnpm test:coverage
```

## Security

This platform handles healthcare PHI (Protected Health Information). Security is critical:

- Never commit `.env` files or secrets
- Always use HTTPS in production
- Encrypt sensitive data at rest
- Audit all claim modifications
- Use strong passwords (bcrypt)
- Validate all input
- Never log PHI

See [docs/SECURITY.md](./docs/SECURITY.md) for detailed security guidelines.

## Deployment

### Docker Compose (Development)
```bash
pnpm docker:up
```

### Production (Kubernetes)
See [infra/kubernetes/](./infra/kubernetes/) for K8s manifests.

### Production (Terraform)
See [infra/terraform/](./infra/terraform/) for IaC templates.

## Architecture Phases

**Phase 1:** AI Claim Scrubber (current)
- Validate claims against rules
- Detect errors and anomalies
- Provide AI-powered explanations

**Phase 2:** AI Denial Predictor
- Predict claim denial probability
- Analyze historical patterns
- Recommend actions to reduce denials

**Phase 3:** RCM Workbench
- Assign claims to analysts
- Track claim corrections
- Manage approval workflow

**Phase 4:** Revenue Leakage Detection
- Identify unbilled services
- Compare clinical activity to claims
- Quantify financial impact

**Phase 5:** Healthcare Revenue Intelligence
- Executive dashboards
- Predictive analytics
- Forecasting and recommendations

## Contributing

1. Create feature branch: `git checkout -b feature/your-feature`
2. Make changes with tests
3. Run `pnpm format` and `pnpm lint`
4. Commit with descriptive message
5. Submit pull request

## Support

- **Documentation:** See [docs/](./docs/) directory
- **Issues:** GitHub Issues
- **Questions:** Open a discussion

## License

Copyright © 2026 Healthcare Revenue Intelligence Platform. All rights reserved.

## Status

**Current Phase:** Phase 1 - In Development  
**Last Updated:** 2026-08-12

---

**Next Steps:**
1. Review [PHASE-01-AI-CLAIM-SCRUBBER.md](./PHASE-01-AI-CLAIM-SCRUBBER.md)
2. Run `pnpm install` and `pnpm docker:up`
3. Start implementing Sprint 1
