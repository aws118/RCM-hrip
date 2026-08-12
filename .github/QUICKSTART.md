# CI/CD Quick Start

Get the CI/CD pipeline up and running in 5 minutes.

## 1. Initial Setup

### GitHub Repository Settings

1. Go to Settings → Secrets and variables → Actions
2. Add required secrets:
   ```
   DEPLOY_KEY_STAGING
   DEPLOY_HOST_STAGING
   DEPLOY_KEY_PROD
   DEPLOY_HOST_PROD
   CODECOV_TOKEN
   ```

3. Go to Settings → Branches → Add rule
4. Protect `main` branch with status checks

### Local Development

```bash
# Clone repository
git clone <repo-url>
cd RCM

# Install dependencies
pnpm install

# Setup environment
cp .env.example .env.local
```

## 2. Run CI Checks Locally

Before pushing, run the same checks as GitHub Actions:

```bash
# Lint & format
pnpm lint
pnpm format

# Type check
pnpm type-check

# Tests
pnpm test

# Coverage
pnpm test:coverage

# Build
pnpm build
```

## 3. Docker Compose

For full stack testing locally:

```bash
# Start services
docker-compose up

# Run migrations
docker-compose exec api pnpm migrate

# Access services
# API: http://localhost:3001
# Web: http://localhost:3000
# Database: localhost:5432

# Clean up
docker-compose down
```

## 4. Push & Deploy

### Feature Branch

```bash
# Create feature branch
git checkout -b feature/my-feature

# Make changes and commit
git add .
git commit -m "feat: my feature"

# Push branch
git push origin feature/my-feature

# Create pull request on GitHub
# CI checks run automatically
```

### Merge to Develop (Staging)

```bash
# All checks must pass
# Then merge pull request on GitHub

# Once merged, staging deployment starts automatically
# Check progress: GitHub Actions → web-ci / deploy-staging
```

### Merge to Main (Production)

```bash
# Requires 2 code reviews
# All checks must pass
# Then merge pull request on GitHub

# Once merged, production deployment starts automatically
# Check progress: GitHub Actions → web-ci / deploy-production
```

## 5. Monitor Deployments

### GitHub Actions Dashboard

```bash
# View all workflow runs
https://github.com/yourorg/hrip/actions

# View specific workflow
https://github.com/yourorg/hrip/actions/workflows/ci.yml

# View PR checks
Pull Request → Checks tab
```

### Command Line

```bash
# Install GitHub CLI
brew install gh

# List recent runs
gh run list --limit 10

# View run details
gh run view <run-id> --log

# View deployment status
gh deployment list
```

## 6. Troubleshooting

### ❌ CI Checks Failed

1. Review error in GitHub Actions log
2. Fix locally: `pnpm lint`, `pnpm test`, `pnpm format`
3. Commit and push again

### ❌ Deployment Failed

1. Check deployment logs: `gh run view <run-id> --log`
2. Verify environment secrets are set
3. Check server connectivity and disk space

### ❌ Test Coverage Too Low

1. Run `pnpm test:coverage`
2. Add tests for uncovered code
3. Update jest.config.js threshold if needed

## Key Commands

```bash
# Development
pnpm dev              # Start dev server

# Testing
pnpm test             # Run tests
pnpm test:watch      # Watch mode
pnpm test:coverage   # Coverage report

# Code quality
pnpm lint            # Run linter
pnpm format          # Format code
pnpm type-check      # Check types

# Building
pnpm build           # Build all packages
pnpm build --filter=@hrip/api   # Build API only
pnpm build --filter=@hrip/web   # Build Web only

# Docker
docker-compose up    # Start services
docker-compose down  # Stop services
docker-compose logs  # View logs
```

## Environment Variables

### Development (.env.local)
```env
NODE_ENV=development
DATABASE_URL=postgresql://user:pass@localhost:5432/hrip
API_PORT=3001
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
```

### GitHub Secrets
```
DEPLOY_KEY_STAGING    # SSH private key
DEPLOY_HOST_STAGING   # IP or hostname
DEPLOY_KEY_PROD       # SSH private key
DEPLOY_HOST_PROD      # IP or hostname
```

## Workflow Status

Check pipeline status:

```
✓ All checks pass
  - Lint & format
  - Type checking
  - Unit tests (>80% coverage)
  - Build successful
  - Security scan

✗ At least one check failed
  → Check GitHub Actions logs
  → Fix locally
  → Push again

⏳ Still running
  → Wait for completion
  → Check progress in Actions tab
```

## Common Issues

| Issue | Solution |
|-------|----------|
| Tests fail locally | `pnpm test:watch` to debug |
| Lint fails | Run `pnpm format` to auto-fix |
| Type errors | Run `pnpm type-check` and fix |
| Docker build fails | Check Dockerfile syntax, rebuild |
| Deployment fails | Check GitHub secrets, verify server |
| Coverage below 80% | Add tests or adjust threshold |

## Next Steps

1. Read full [CI/CD Guide](../docs/CI-CD.md)
2. Review [Deployment Guide](../docs/DEPLOYMENT.md)
3. Check [GitHub Actions Docs](https://docs.github.com/en/actions)
4. Set up monitoring and alerts

## Support

For CI/CD issues:
1. Check GitHub Actions logs
2. Review error messages carefully
3. Run same commands locally to debug
4. Check GitHub Secrets configuration
5. Verify branch protection rules

---

**Ready to deploy?** 🚀

1. Create a feature branch
2. Make your changes
3. Push to GitHub
4. Create a pull request
5. Let CI/CD do the rest!
