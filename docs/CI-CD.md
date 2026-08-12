# CI/CD Pipeline Guide - HRIP

Comprehensive guide to the GitHub Actions-based CI/CD pipeline for Healthcare Revenue Intelligence Platform.

## Overview

The CI/CD pipeline automates:
- Code quality checks (linting, formatting, type checking)
- Unit and integration testing (>80% coverage)
- Security scanning (dependencies, secrets)
- Docker image building and pushing
- Automated deployment to staging and production
- Performance monitoring and health checks

## Pipeline Architecture

```
Source Code
    ↓
GitHub Actions (CI/CD)
    ├─ Lint & Format
    ├─ Type Check
    ├─ Unit Tests
    ├─ Integration Tests
    ├─ Build
    ├─ Security Scan
    └─ Push to Registry
         ↓
    [develop branch]          [main branch]
         ↓                          ↓
    Deploy to Staging        Deploy to Production
         ↓                          ↓
    Auto-rollback            Manual approval
    on failure               on deployment
```

## Workflows

### 1. Main CI Workflow (`.github/workflows/ci.yml`)

Runs on every push and pull request to `main` or `develop`.

**Jobs:**

#### a. setup
- Generates cache key from lockfile

#### b. install-dependencies
- Installs pnpm and Node modules
- Caches dependencies for faster builds

#### c. lint-and-format
- Runs ESLint on all packages
- Checks code formatting with Prettier
- Validates TypeScript types
- **Fails if**: Code style violations or type errors found

#### d. test-all
- Starts PostgreSQL test database
- Runs Jest test suite
- Generates coverage reports
- Uploads coverage to Codecov
- **Fails if**: Tests fail or coverage < 80%

#### e. build-all
- Builds API with tsc
- Builds Web with Next.js
- Builds database package
- **Fails if**: Build errors occur

#### f. security-checks
- Runs `pnpm audit` for vulnerable dependencies
- Scans for hardcoded secrets with TruffleHog
- **Reports**: Vulnerabilities and secrets (non-blocking)

#### g. status-check
- Aggregates results from all jobs
- Fails if any required job failed

**Triggers:**
- Push to main/develop
- Pull request to main/develop
- Manual dispatch

**Example:**
```yaml
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]
```

### 2. API CI Workflow (`.github/workflows/api-ci.yml`)

Focuses on API-specific checks and deployment.

**Jobs:**

#### a. lint
- ESLint validation
- TypeScript type checking

#### b. test
- Starts PostgreSQL service
- Runs API test suite
- Generates coverage
- Uploads to Codecov

#### c. build
- Multi-stage Docker build
- Generates optimized image
- Minimal final image size

#### d. security-scan
- OWASP Dependency Check
- Vulnerability scanning

#### e. deploy-staging
- Triggered on `develop` push
- Deploys API to staging environment
- Environment: `https://api-staging.example.com`

#### f. deploy-production
- Triggered on `main` push
- Creates GitHub deployment
- Deploys API to production
- Environment: `https://api.example.com`

### 3. Web CI Workflow (`.github/workflows/web-ci.yml`)

Focuses on frontend-specific checks and deployment.

**Jobs:**

#### a. lint
- ESLint validation
- Type checking
- Formatting checks

#### b. test
- Runs Jest test suite
- Generates coverage reports
- Validates coverage threshold (80%)

#### c. build
- Next.js build with optimizations
- Uploads build artifact

#### d. lighthouse
- Runs Lighthouse CI
- Validates performance metrics
- Checks accessibility and best practices

#### e. docker-build
- Multi-stage Docker build
- Optimized for production

#### f. deploy-staging & deploy-production
- Similar to API workflow
- Deploys frontend to staging/production

### 4. Scheduled Workflow (`.github/workflows/scheduled.yml`)

Runs daily at 2 AM UTC for health checks.

**Jobs:**

#### a. dependency-updates
- Checks for outdated packages
- Runs security audit

#### b. performance-tests
- Analyzes Next.js bundle
- Checks bundle size limits

#### c. health-check
- Full test suite run
- Coverage verification
- Data integrity checks

#### d. code-quality
- Comprehensive linting
- Type checking
- Dead code detection

#### e. documentation
- Validates documentation exists
- Checks for stale docs

## Environment Configuration

### Branch Protection Rules

Configure in GitHub repository settings:

```
main branch:
✓ Require pull request reviews (2 approvals)
✓ Dismiss stale pull request approvals
✓ Require status checks to pass:
  - ci / lint-and-format
  - ci / test-all
  - ci / build-all
  - api-ci / security-scan
  - web-ci / lighthouse
✓ Require branches to be up to date
✓ Include administrators
✓ Restrict who can push
```

### Secrets Configuration

Required GitHub repository secrets:

```
# Container Registry
GITHUB_TOKEN          # Automatically provided

# Deployment
DEPLOY_KEY_STAGING    # SSH key for staging
DEPLOY_HOST_STAGING   # Staging server address
DEPLOY_KEY_PROD       # SSH key for production
DEPLOY_HOST_PROD      # Production server address

# API Configuration
API_URL               # Production API URL
DATABASE_URL          # Database connection string (for testing)

# Monitoring
CODECOV_TOKEN         # Codecov integration token
SENTRY_DSN            # Sentry error tracking DSN
```

### Variables Configuration

Set in GitHub repository settings:

```
API_PORT=3001
WEB_PORT=3000
NODE_VERSION=18
PNPM_VERSION=8
```

## Local Workflow

### Before Pushing

```bash
# 1. Install dependencies
pnpm install

# 2. Lint code
pnpm lint

# 3. Check types
pnpm type-check

# 4. Format code
pnpm format

# 5. Run tests
pnpm test

# 6. Verify coverage
pnpm test:coverage

# 7. Build (optional)
pnpm build
```

### Commit Best Practices

```bash
# Good commit message format
git commit -m "feat(api): implement claim validation

- Add validation for diagnosis codes
- Add tests for edge cases
- Update documentation"

# Use semantic commit types:
# feat:     New feature
# fix:      Bug fix
# docs:     Documentation only
# style:    Code style (formatting, missing semi-colons, etc.)
# refactor: Code change that neither fixes a bug nor adds a feature
# perf:     Performance improvement
# test:     Add or update tests
# chore:    Update dependencies or other housekeeping
```

## Troubleshooting

### Lint Failures

```bash
# Check specific file
pnpm lint apps/api/src/index.ts

# Auto-fix issues
pnpm format

# View detailed errors
pnpm lint --format detailed
```

### Test Failures

```bash
# Run specific test
pnpm test Button.test.tsx

# Debug mode
pnpm test --debug

# Watch mode
pnpm test:watch

# See what's not covered
pnpm test:coverage --collectCoverageFrom='src/**'
```

### Build Issues

```bash
# Clean and rebuild
rm -rf dist .next node_modules
pnpm install
pnpm build

# Check for circular dependencies
npm ls --depth=0
```

### Docker Build Failures

```bash
# Build locally
docker build -t hrip-api:test -f apps/api/Dockerfile .

# Check build logs
docker build --progress=plain -f apps/api/Dockerfile .

# Validate Dockerfile syntax
docker run --rm -i hadolint/hadolint < apps/api/Dockerfile
```

## Performance Optimization

### Caching Strategy

GitHub Actions caches:
- `node_modules` (by pnpm lockfile)
- Docker layers (by registry)
- Test coverage artifacts

Cache keys:
```yaml
cache:
  path: ~/.pnpm-store
  key: ${{ runner.os }}-pnpm-${{ hashFiles('**/pnpm-lock.yaml') }}
```

### Parallel Execution

Jobs run in parallel when possible:
```
lint ──┐
test ──┤── build ── docker ── deploy
       │
       └─ security-scan
```

### Build Time Optimization

- Skip tests for documentation-only PRs
- Use `--filter` flag for monorepo
- Cache Docker layers
- Use multi-stage builds

## Deployment Strategy

### Staging Deployment

- Automatic on `develop` branch push
- Quick feedback loop
- Testing environment
- May break temporarily

### Production Deployment

- Automatic on `main` branch push
- Only after code review (2 approvals)
- Status checks must pass
- Creates GitHub deployment

### Rollback Strategy

If production deployment fails:

1. **Automatic**: No deployment attempt
2. **Manual**: Use `kubectl rollout undo` or `git revert`
3. **Data**: Database remains unchanged (no auto-migrate)

## Monitoring & Reporting

### Coverage Reports

Coverage uploaded to Codecov:
- View at `codecov.io/gh/org/repo`
- Compare pull request vs. main
- Track coverage trends

### Performance Metrics

Lighthouse CI results:
- Accessibility score
- Best practices
- Performance score
- SEO score

### Dependency Health

OWASP Dependency Check reports:
- Known vulnerabilities
- Severity levels
- Remediation guidance

## Best Practices

1. **Keep builds fast** (<10 minutes target)
2. **Fail fast** (lint before tests)
3. **Cache aggressively** (dependencies, Docker layers)
4. **Test thoroughly** (unit, integration, e2e)
5. **Security first** (scan early, scan often)
6. **Clear error messages** (logs, annotations)
7. **Atomic commits** (one feature per commit)
8. **Meaningful PRs** (clear description, related issues)

## Monitoring CI/CD Health

### Metrics to Track

- Build success rate
- Average build time
- Test coverage trend
- Deployment frequency
- Deployment success rate
- Time to detect issues

### Weekly Review

```bash
# Check recent workflow runs
gh run list --branch main --limit 10

# View failed jobs
gh run view <run-id> --log

# Check deployment history
gh deployment list
```

## Common Issues

### Issue: "Cache key miss"
**Solution**: Push `pnpm-lock.yaml` after updating dependencies

### Issue: "Port already in use"
**Solution**: Change port in `.env.local` or kill existing process

### Issue: "Docker build fails"
**Solution**: Check Dockerfile syntax, verify images exist

### Issue: "Tests timeout"
**Solution**: Increase timeout in jest.config.js, optimize tests

### Issue: "Coverage threshold not met"
**Solution**: Write more tests or adjust threshold in jest.config.js

## References

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Docker Documentation](https://docs.docker.com)
- [Jest Documentation](https://jestjs.io)
- [Kubernetes Documentation](https://kubernetes.io/docs/)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
