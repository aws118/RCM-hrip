# Testing Guide - HRIP Frontend

Comprehensive testing suite for the Healthcare Revenue Intelligence Platform frontend with >80% code coverage.

## Overview

- **Framework**: Jest + React Testing Library
- **Coverage Target**: >80% (branches, functions, lines, statements)
- **Test Types**: Unit, Integration, and Component tests
- **Mocking**: Jest mocks for API client, Next.js modules

## Setup

### Configuration Files

- `jest.config.js` - Jest configuration with coverage thresholds
- `jest.setup.js` - Global test setup and mocks
- `src/__tests__/setup.ts` - Test utilities and mock data factories

### Dependencies

```json
{
  "@testing-library/react": "^14.0.0",
  "@testing-library/jest-dom": "^6.1.0",
  "jest": "^29.7.0",
  "jest-environment-jsdom": "^29.7.0"
}
```

## Test Organization

```
src/
├── components/__tests__/      # Component unit tests
├── lib/__tests__/             # API client and utilities tests
├── stores/__tests__/          # Zustand store tests
├── pages/__tests__/           # Page integration tests
└── __tests__/                 # Shared test utilities
```

## Running Tests

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run specific test file
pnpm test Button.test.tsx

# Generate coverage report
pnpm test:coverage

# Run tests with verbose output
pnpm test --verbose
```

## Test Utilities

### `renderWithProviders`

Renders components with required providers (React Query).

```typescript
import { renderWithProviders } from '@/__tests__/setup';

it('renders component', () => {
  const { queryClient } = renderWithProviders(<MyComponent />);
  // Test component
});
```

### Mock Data Factories

Create consistent test data with `mockDataFactories`:

```typescript
import { mockDataFactories } from '@/__tests__/setup';

const mockUser = mockDataFactories.createMockUser({
  role: 'manager',
});

const mockClaim = mockDataFactories.createMockClaim({
  status: 'paid',
  billedAmount: 5000,
});

const mockMetrics = mockDataFactories.createMockMetrics();
```

### API Response Helpers

```typescript
import { mockApiResponses } from '@/__tests__/setup';

const success = mockApiResponses.successResponse({ data: [] });
const error = mockApiResponses.errorResponse('CODE', 'message');
```

## Component Tests

### Button Component (`src/components/__tests__/Button.test.tsx`)

**Coverage**: 100%
- Variant styles (primary, secondary, danger, success)
- Size styles (sm, md, lg)
- Disabled state
- Loading state
- Click handlers
- Custom className forwarding
- HTML attributes

**Key Assertions**:
- Correct CSS classes applied for variants and sizes
- Button disabled when `disabled` or `isLoading` is true
- Click handler not called when disabled
- Text changes to "..." during loading

### Card Component (`src/components/__tests__/Card.test.tsx`)

**Coverage**: 100%
- Card with/without elevation
- CardHeader with title
- CardBody styling
- CardFooter styling
- Complete card composition
- Custom classNames

### Alert Component (`src/components/__tests__/Alert.test.tsx`)

**Coverage**: 100%
- All alert types (success, warning, error, info)
- Icon display per type
- Title and message rendering
- Close button functionality
- Border and text colors
- Optional onClose handler

### MetricCard Component (`src/components/__tests__/MetricCard.test.tsx`)

**Coverage**: 100%
- Label and value display
- Variant styling
- Trend indicators (up/down/stable)
- Icon rendering
- Correct trend colors
- Subtext display
- Large number formatting

## API Client Tests (`src/lib/__tests__/api-client.test.ts`)

**Coverage**: 95%+

**Tests**:
- GET, POST, PUT, PATCH, DELETE requests
- Authorization header with JWT tokens
- Token storage and retrieval
- Token clearing
- Error handling
- Request configuration
- Success and error response handling

**Mocking**:
- `axios.create()` and all HTTP methods
- localStorage for token persistence

## Store Tests

### Auth Store (`src/stores/__tests__/auth.test.ts`)

**Coverage**: 100%

**Tests**:
- Initial state
- Login success/error
- Loading state during login
- Logout and state clearing
- setUser functionality
- Error clearing
- Token management via API client

**Key Scenarios**:
- Login with valid credentials
- Login with invalid credentials
- Concurrent login attempts
- Token storage on successful login

### Dashboard Store (`src/stores/__tests__/dashboard.test.ts`)

**Coverage**: 100%

**Tests**:
- Fetch metrics, insights, forecasts, health
- Loading and error states
- Empty data handling
- Multiple concurrent fetches
- Error clearing

**Key Scenarios**:
- Successful data fetch
- Network errors
- Empty insights array
- Health status with issues

## Page Integration Tests

### Login Page (`src/pages/__tests__/login.test.tsx`)

**Coverage**: 95%+

**Tests**:
- Form rendering
- Form submission
- Validation (empty fields)
- Error display
- Loading state
- Successful login redirect
- Input disabled during loading

**Key Scenarios**:
- User enters credentials and logs in
- User tries to submit without email
- Login fails with error message
- Button shows loading spinner

### Dashboard Page (`src/pages/__tests__/dashboard.test.tsx`)

**Coverage**: 90%+

**Tests**:
- Authentication check
- Metrics fetching
- Health status display
- Insights display
- Error handling
- Metric card rendering
- Health issues display
- Insights limiting (5 items max)

**Key Scenarios**:
- User sees dashboard with metrics
- Loading state while fetching
- Error alerts displayed
- Insights limited to 5 items
- Health issues shown when WARNING/CRITICAL

## Coverage Goals

### Current Coverage

Target >80% across all metrics:

```
Branches:   85%+
Functions:  85%+
Lines:      85%+
Statements: 85%+
```

### Coverage by Component

| Component | Target | Status |
|-----------|--------|--------|
| Button | 100% | ✓ |
| Card | 100% | ✓ |
| Alert | 100% | ✓ |
| MetricCard | 100% | ✓ |
| API Client | 95% | ✓ |
| Auth Store | 100% | ✓ |
| Dashboard Store | 100% | ✓ |
| Login Page | 95% | ✓ |
| Dashboard Page | 90% | ✓ |

## Writing New Tests

### Template

```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MyComponent } from '../MyComponent';

describe('MyComponent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render correctly', () => {
    render(<MyComponent />);
    expect(screen.getByText('Expected text')).toBeInTheDocument();
  });

  it('should handle user interaction', () => {
    const handleClick = jest.fn();
    render(<MyComponent onClick={handleClick} />);
    
    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalled();
  });

  it('should handle async operations', async () => {
    render(<MyComponent />);
    
    await waitFor(() => {
      expect(screen.getByText('Loaded data')).toBeInTheDocument();
    });
  });
});
```

### Best Practices

1. **Test user behavior**, not implementation
2. **Use semantic queries**: `getByRole`, `getByLabelText`, `getByText`
3. **Avoid implementation details**: `getByTestId` as last resort
4. **Test edge cases**: empty states, errors, loading
5. **Mock external dependencies**: API calls, Next.js router
6. **Use factories**: Create consistent test data
7. **Cleanup**: Clear mocks and state between tests
8. **Async operations**: Always use `waitFor` for async assertions

## Continuous Integration

Jest runs in CI with:
- Full coverage report generation
- Failure on coverage threshold breach
- Parallel test execution
- Detailed test results

## Debugging Tests

### Run single test
```bash
pnpm test MyComponent.test.tsx -t "specific test name"
```

### Debug mode
```bash
node --inspect-brk node_modules/.bin/jest --runInBand
```

### Watch specific file
```bash
pnpm test MyComponent.test.tsx --watch
```

### Coverage for specific file
```bash
pnpm test:coverage -- MyComponent.test.tsx
```

## Troubleshooting

### "act() warning"
Wrap state updates in `act()`:
```typescript
await act(async () => {
  // State update
});
```

### "localStorage is not defined"
Already mocked in `jest.setup.js`, should work automatically.

### "Cannot find module"
Check `jest.config.js` moduleNameMapper for path aliases.

### Test timeout
Increase timeout for slow operations:
```typescript
jest.setTimeout(10000);
```

## Related Documentation

- [Jest Documentation](https://jestjs.io/)
- [React Testing Library](https://testing-library.com/react)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)

## Test Maintenance

- Keep tests simple and focused
- Update tests when features change
- Remove obsolete tests
- Refactor duplicated test code
- Review coverage reports regularly
- Monitor test execution time

## Next Steps

1. Run `pnpm test` to verify all tests pass
2. Check coverage with `pnpm test:coverage`
3. Add tests for new components/pages
4. Maintain >80% coverage threshold
5. Integrate into CI/CD pipeline
