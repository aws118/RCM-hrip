# HRIP Web Frontend

Healthcare Revenue Intelligence Platform - React/Next.js UI

## Features

- **Dashboard**: Real-time metrics and KPIs across all phases
- **Claims Management**: View, filter, and manage healthcare claims
- **Denial Prediction**: AI-powered denial risk analysis and queue management
- **RCM Workbench**: Work queue, assignments, and approval workflows
- **Revenue Leakage Detection**: Identify and track unbilled and underpaid claims
- **Healthcare Intelligence**: Insights, forecasts, and health monitoring

## Tech Stack

- **Framework**: Next.js 14
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **API Client**: Axios
- **Data Fetching**: TanStack React Query
- **Forms**: React Hook Form
- **Charts**: Recharts (future)

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm

### Installation

```bash
# Install dependencies
pnpm install

# Create local environment file
cp .env.example .env.local

# Edit .env.local with your API URL
```

### Development

```bash
# Start development server
pnpm dev

# Open http://localhost:3000
```

### Build

```bash
# Build for production
pnpm build

# Start production server
pnpm start
```

## Project Structure

```
src/
├── components/        # Reusable UI components
├── pages/            # Next.js pages and routes
├── layouts/          # Layout components
├── stores/           # Zustand stores (auth, dashboard, etc.)
├── types/            # TypeScript type definitions
├── lib/              # Utilities (API client, helpers)
└── styles/           # Global styles and Tailwind config
```

## Pages

### Authentication
- `/login` - Login page

### Dashboard
- `/dashboard` - Main dashboard with metrics and insights

### Phase 1: Claims Validation
- `/claims` - Claims list and management
- `/claims/:id` - Individual claim details with findings

### Phase 2: Denial Prediction
- `/denial-prediction/queue` - Denial prediction queue

### Phase 3: RCM Workbench
- `/workbench/queue` - Work queue management
- `/workbench/approvals` - Approval workflows

### Phase 4: Revenue Leakage
- `/leakage/detection` - Leakage detection and tracking
- `/leakage/recovery` - Recovery management

### Phase 5: Intelligence
- `/analytics/metrics` - Metric dashboard
- `/analytics/insights` - AI-generated insights
- `/analytics/forecasts` - Predictive forecasting

## Authentication

The frontend uses JWT tokens for authentication:

- Access tokens (24h expiry) stored in localStorage
- Refresh tokens (30d expiry) for auto-refresh
- Automatic redirect to login on 401 response

### Demo Credentials
- Email: admin@example.com
- Password: password

## API Integration

The frontend communicates with the HRIP API:

```typescript
import { apiClient } from '@/lib/api-client';

// GET request
const response = await apiClient.get<Data>('/endpoint');

// POST request
const response = await apiClient.post<Data>('/endpoint', {
  /* payload */
});
```

## State Management

### Auth Store (Zustand)

```typescript
import { useAuthStore } from '@/stores/auth';

const { user, login, logout, isAuthenticated } = useAuthStore();
```

### Dashboard Store

```typescript
import { useDashboardStore } from '@/stores/dashboard';

const { metrics, insights, fetchMetrics } = useDashboardStore();
```

## Component Library

### Basic Components
- `Button` - Primary, secondary, danger, success variants
- `Card` - Container with header, body, footer
- `MetricCard` - KPI display with trends
- `Alert` - Success, warning, error, info alerts
- `LoadingSpinner` - Loading indicator

### Layout Components
- `Navigation` - Top navigation bar
- `Sidebar` - Side navigation with collapsible items
- `MainLayout` - Wrapper for authenticated pages

## Styling

Uses Tailwind CSS with custom color palette:

```css
--primary: #1e40af (blue-600)
--secondary: #64748b (slate-500)
--success: #16a34a (green-600)
--warning: #ea580c (orange-600)
--error: #dc2626 (red-600)
--critical: #991b1b (red-900)
```

## Testing

```bash
# Run unit tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Generate coverage report
pnpm test:coverage
```

## Linting & Formatting

```bash
# Check code quality
pnpm lint

# Format code
pnpm format

# Type checking
pnpm type-check
```

## Environment Variables

```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1

# Feature Flags
NEXT_PUBLIC_ENABLE_EXPORT=true
NEXT_PUBLIC_ENABLE_ADVANCED_ANALYTICS=true
```

## Performance

- Image optimization with Next.js Image component
- Code splitting per route
- Dynamic imports for large components
- Query caching with TanStack React Query
- SWR/Stale-While-Revalidate for fresh data

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Deployment

### Vercel (Recommended)

```bash
# Deploy to Vercel
vercel deploy
```

### Docker

```bash
# Build Docker image
docker build -t hrip-web .

# Run container
docker run -p 3000:3000 hrip-web
```

## Contributing

1. Create feature branch: `git checkout -b feature/name`
2. Make changes with tests
3. Format code: `pnpm format`
4. Check types: `pnpm type-check`
5. Commit: `git commit -m "feat: description"`
6. Push: `git push origin feature/name`
7. Create pull request

## License

Proprietary - Healthcare Revenue Intelligence Platform
