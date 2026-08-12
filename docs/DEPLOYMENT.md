# Deployment Guide - HRIP

Complete guide for deploying the Healthcare Revenue Intelligence Platform to production.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Prerequisites](#prerequisites)
3. [CI/CD Pipeline](#cicd-pipeline)
4. [Local Development](#local-development)
5. [Staging Deployment](#staging-deployment)
6. [Production Deployment](#production-deployment)
7. [Monitoring & Observability](#monitoring--observability)
8. [Rollback Procedures](#rollback-procedures)
9. [Troubleshooting](#troubleshooting)

## Architecture Overview

### Components

```
┌─────────────────────────────────────────────────────────────┐
│                    GitHub (Git Repository)                   │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
┌───────▼────────┐      ┌────────▼──────────┐
│ GitHub Actions │      │ Container Registry │
│   (CI/CD)      │      │  (ghcr.io)        │
└───────┬────────┘      └────────┬──────────┘
        │                         │
    ┌───┴─────────────────────────┴────┐
    │  Lint → Test → Build → Push      │
    └───┬─────────────────────────────┬┘
        │                             │
   ┌────▼─────┐              ┌───────▼────┐
   │  Staging  │              │ Production │
   │ (develop) │              │   (main)   │
   └──────────┘              └────────────┘
```

### Deployment Flow

1. **Pull Request**: Feature branch → Runs CI tests
2. **Merge to develop**: Deploys to staging
3. **Merge to main**: Deploys to production (after review)

## Prerequisites

### Required Tools

- Docker & Docker Compose
- Node.js 18+
- pnpm 8+
- PostgreSQL 15+
- kubectl (for Kubernetes deployments)
- Helm (optional, for Kubernetes)

### Environment Variables

Create `.env.production` for production deployments:

```env
# Database
DATABASE_URL=postgresql://user:pass@host:5432/hrip
DB_POOL_MAX=20
DB_SSL=true

# API
NODE_ENV=production
API_PORT=3001
JWT_SECRET=<generated-secure-secret>
JWT_EXPIRY=24h
CORS_ORIGIN=https://app.example.com

# Web
NEXT_PUBLIC_API_URL=https://api.example.com/api/v1

# Security
RATE_LIMIT_WINDOW=15m
RATE_LIMIT_MAX_REQUESTS=100

# Monitoring
LOG_LEVEL=info
SENTRY_DSN=<sentry-url>
```

## CI/CD Pipeline

### GitHub Actions Workflows

#### Main CI Workflow (`.github/workflows/ci.yml`)

Runs on:
- Push to main/develop
- Pull requests to main/develop
- Manual dispatch

**Jobs**:
1. **Lint & Format**: Code quality checks
2. **Type Check**: TypeScript validation
3. **Unit Tests**: API and Web tests with coverage
4. **Integration Tests**: Database and API integration
5. **Build**: Build both API and Web
6. **Security**: Dependency audit and secret scanning

#### API CI Workflow (`.github/workflows/api-ci.yml`)

**Jobs**:
- Lint and type check
- Unit and integration tests
- Build and push Docker image
- Security scanning
- Deploy to staging (develop branch)
- Deploy to production (main branch)

#### Web CI Workflow (`.github/workflows/web-ci.yml`)

**Jobs**:
- Lint, format, type check
- Jest tests with coverage
- Build Next.js application
- Lighthouse CI performance testing
- Build and push Docker image
- Deploy to staging (develop branch)
- Deploy to production (main branch)

#### Scheduled Workflow (`.github/workflows/scheduled.yml`)

Runs nightly (2 AM UTC):
- Dependency updates check
- Security audit
- Performance testing
- Coverage health check
- Code quality analysis

### Pipeline Status Checks

All of these must pass before merging to main:
- ✓ Lint & format
- ✓ Type checks
- ✓ Unit tests (>80% coverage)
- ✓ Integration tests
- ✓ Build successful
- ✓ Security audit passed
- ✓ Code review approved

## Local Development

### Using Docker Compose

```bash
# Start full stack
docker-compose up

# With debug services (pgAdmin, Adminer)
docker-compose --profile debug up

# Build images
docker-compose build

# Run migrations
docker-compose exec api pnpm migrate

# View logs
docker-compose logs -f api
docker-compose logs -f web

# Stop services
docker-compose down
```

### Environment Setup

```bash
# Copy example env files
cp .env.example .env.local

# Start services
pnpm dev

# Runs:
# - API on http://localhost:3001
# - Web on http://localhost:3000
# - PostgreSQL on localhost:5432
```

### Testing Locally

```bash
# Run all tests
pnpm test

# With coverage
pnpm test:coverage

# Watch mode
pnpm test:watch

# Specific test file
pnpm test Button.test.tsx
```

## Staging Deployment

### Prerequisites

- Kubernetes cluster with ingress controller
- Database provisioned
- Container registry access

### Deployment Steps

1. **Merge to develop branch**
   ```bash
   git checkout develop
   git pull origin develop
   ```

2. **GitHub Actions runs automatically**
   - Builds Docker images
   - Pushes to container registry
   - Deploys to staging via kubectl

3. **Verify deployment**
   ```bash
   kubectl get pods -n staging
   kubectl logs -f deployment/hrip-api -n staging
   kubectl logs -f deployment/hrip-web -n staging
   ```

4. **Run smoke tests**
   ```bash
   curl https://api-staging.example.com/health
   curl https://app-staging.example.com/
   ```

5. **Manual testing**
   - Test all Phase workflows
   - Verify data persistence
   - Check API responses

### Rollback Staging

```bash
# If deployment fails
kubectl rollout undo deployment/hrip-api -n staging
kubectl rollout undo deployment/hrip-web -n staging

# Check rollout history
kubectl rollout history deployment/hrip-api -n staging
```

## Production Deployment

### Release Process

1. **Code review & approval** (required before merge to main)

2. **Merge to main**
   ```bash
   # After PR approval
   git merge feature/something
   git push origin main
   ```

3. **Tag release** (optional but recommended)
   ```bash
   git tag -a v1.0.0 -m "Release version 1.0.0"
   git push origin v1.0.0
   ```

4. **GitHub Actions automatic deployment**
   - Builds production images
   - Runs full test suite
   - Performs security scanning
   - Deploys to production

### Pre-Deployment Checklist

- [ ] All tests passing
- [ ] Code coverage >80%
- [ ] Security audit passed
- [ ] Documentation updated
- [ ] Database migrations tested
- [ ] Performance acceptable
- [ ] Error handling complete
- [ ] Logging configured
- [ ] Monitoring alerts set up

### Deployment Verification

```bash
# Check deployment
kubectl get pods -n production
kubectl get svc -n production

# View logs
kubectl logs -f deployment/hrip-api -n production
kubectl logs -f deployment/hrip-web -n production

# Check endpoints
curl https://api.example.com/health
curl https://app.example.com/

# Monitor metrics
# Access Prometheus/Grafana dashboards
```

### Production Deployment Manifest

```yaml
# kubernetes/production/api-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: hrip-api
  namespace: production
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 1
      maxSurge: 1
  selector:
    matchLabels:
      app: hrip-api
  template:
    metadata:
      labels:
        app: hrip-api
        version: v1
    spec:
      containers:
      - name: api
        image: ghcr.io/org/hrip/api:latest
        imagePullPolicy: IfNotPresent
        ports:
        - containerPort: 3001
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: hrip-secrets
              key: database-url
        - name: NODE_ENV
          value: production
        livenessProbe:
          httpGet:
            path: /health
            port: 3001
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 3001
          initialDelaySeconds: 5
          periodSeconds: 5
        resources:
          requests:
            cpu: 100m
            memory: 256Mi
          limits:
            cpu: 500m
            memory: 512Mi
      restartPolicy: Always
```

## Monitoring & Observability

### Logging

Configure structured logging to aggregation service:

```typescript
// apps/api/src/middleware/request-logger.ts
logger.info('Request received', {
  requestId: req.id,
  method: req.method,
  path: req.path,
  userId: req.auth?.userId,
  tenantId: req.auth?.tenantId,
  timestamp: new Date().toISOString(),
});
```

### Metrics Collection

Export Prometheus metrics:

```bash
# API metrics endpoint
GET /metrics

# Includes:
# - Request latency
# - Error rate
# - Database connection pool
# - Cache hit rate
```

### Alerting Rules

```yaml
# prometheus/rules.yml
groups:
- name: hrip_alerts
  rules:
  - alert: HighErrorRate
    expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.05
    for: 5m
    annotations:
      summary: "High error rate detected"

  - alert: DatabaseConnPoolExhausted
    expr: db_pool_available < 2
    for: 1m
    annotations:
      summary: "Database connection pool running low"

  - alert: HighDenialRate
    expr: denial_rate > 0.25
    for: 15m
    annotations:
      summary: "Denial rate above 25%"
```

### Health Checks

```bash
# API health
curl https://api.example.com/health

# Response
{
  "status": "ok",
  "timestamp": "2026-08-12T10:30:00Z"
}
```

## Rollback Procedures

### Immediate Rollback (Production Emergency)

```bash
# Option 1: Rollback last deployment
kubectl rollout undo deployment/hrip-api -n production
kubectl rollout undo deployment/hrip-web -n production

# Option 2: Deploy previous Docker image
kubectl set image deployment/hrip-api \
  api=ghcr.io/org/hrip/api:v1.0.0 \
  -n production

# Option 3: Git revert
git revert <commit-sha>
git push origin main
# GitHub Actions will redeploy
```

### Database Rollback

If migrations fail:

```bash
# Rollback to previous migration
pnpm migrate:rollback

# Verify data integrity
pnpm db:validate

# Re-run migrations
pnpm migrate:latest
```

## Troubleshooting

### Deployment Fails

1. Check GitHub Actions logs
2. Review build errors
3. Verify Docker image pushed
4. Check Kubernetes events: `kubectl describe pod <pod-name> -n staging`
5. View logs: `kubectl logs <pod-name> -n staging`

### API Health Degraded

```bash
# Check database connectivity
kubectl exec -it <api-pod> -- psql $DATABASE_URL

# Check environment variables
kubectl exec -it <api-pod> -- env | grep DATABASE

# Restart pod
kubectl rollout restart deployment/hrip-api -n production
```

### Web Not Loading

```bash
# Check Next.js build
kubectl logs <web-pod> -n production | grep "error"

# Verify API connectivity from web
kubectl exec -it <web-pod> -- curl http://hrip-api:3001/health

# Rebuild if necessary
docker-compose build --no-cache web
```

### Database Issues

```bash
# Connect to database
psql postgresql://user:pass@host:5432/hrip

# Check migrations status
SELECT * FROM knex_migrations ORDER BY migration_time DESC LIMIT 5;

# Verify data integrity
SELECT COUNT(*) FROM claims;
SELECT COUNT(*) FROM findings;

# Monitor connections
SELECT count(*) as connections FROM pg_stat_activity;
```

## Additional Resources

- [Kubernetes Documentation](https://kubernetes.io/docs/)
- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)
- [GitHub Actions Docs](https://docs.github.com/en/actions)
- [PostgreSQL Administration](https://www.postgresql.org/docs/15/admin.html)
- [Next.js Deployment](https://nextjs.org/docs/deployment/static-exports)

## Support

For deployment issues:
1. Check CI/CD logs in GitHub Actions
2. Review application logs in container
3. Verify environment configuration
4. Contact DevOps team for infrastructure issues
