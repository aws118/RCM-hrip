# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm@8

# Copy root files
COPY pnpm-lock.yaml package.json ./

# Copy all packages
COPY packages ./packages
COPY apps/api ./apps/api

# Install dependencies
RUN pnpm install --frozen-lockfile --prod

# Build API
RUN pnpm build --filter=@hrip/api

# Runtime stage
FROM node:18-alpine

WORKDIR /app

# Install pnpm for runtime
RUN npm install -g pnpm@8

# Copy package files from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
COPY --from=builder /app/pnpm-lock.yaml ./

# Copy built application
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/
COPY --from=builder /app/packages ./packages

# Copy database migrations
COPY --from=builder /app/packages/database ./packages/database

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

USER nodejs

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3001/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)}).on('error', (e) => {throw e})"

# Expose port
EXPOSE 3001

# Set environment
ENV NODE_ENV=production

# Start application
CMD ["node", "apps/api/dist/server.js"]
