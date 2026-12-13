# =============================================================================
# OmniStock - Production Dockerfile with multi-stage builds
# =============================================================================
# Stage 1: Install dependencies with cache optimization
# =============================================================================
FROM node:24-alpine AS deps
WORKDIR /app

# Install build dependencies for native modules
RUN apk add --no-cache \
    dumb-init \
    python3 \
    make \
    g++ \
    libc6-compat

# Copy package files first (better layer caching)
COPY package.json package-lock.json* ./

# Install production dependencies only with cache mount
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --ignore-scripts --prefer-offline

# =============================================================================
# Stage 2: Build the application
# =============================================================================
FROM node:24-alpine AS build
WORKDIR /app

# Copy node_modules from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# Set build-time environment
ENV NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production

# Generate Drizzle schema and build
RUN npm run db:generate && npm run build

# Prune dev dependencies for smaller runtime image
RUN npm prune --omit=dev

# =============================================================================
# Stage 3: Production runtime (minimal image)
# =============================================================================
FROM node:24-alpine AS runtime
WORKDIR /app

# Install runtime dependencies
RUN apk add --no-cache \
    dumb-init \
    curl \
    tzdata

# Create non-root user with specific UID/GID
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001 -G nodejs

# Set production environment
ENV NODE_ENV=production \
    DB_DRIVER=postgres \
    PORT=3000 \
    HOSTNAME="0.0.0.0" \
    NEXT_TELEMETRY_DISABLED=1 \
    TZ=UTC

# Copy only necessary files from build stage
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=build --chown=nextjs:nodejs /app/public ./public
COPY --from=build --chown=nextjs:nodejs /app/drizzle ./drizzle
COPY --from=build --chown=nextjs:nodejs /app/scripts ./scripts
COPY --from=build --chown=nextjs:nodejs /app/drizzle.config.ts ./drizzle.config.ts
COPY --from=build --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --from=build --chown=nextjs:nodejs /app/package.json ./package.json

# Create directories for logs and temp files
RUN mkdir -p /app/logs /app/tmp && \
    chown -R nextjs:nodejs /app/logs /app/tmp

# Switch to non-root user
USER nextjs

# Expose port
EXPOSE 3000

# Health check with proper timeout and retries
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

# Use dumb-init to handle signals properly (zombie reaping)
ENTRYPOINT ["dumb-init", "--"]

# Start the application with proper signal handling
CMD ["node", "server.js"]

# =============================================================================
# Stage 4: Development image (optional)
# =============================================================================
FROM node:24-alpine AS dev
WORKDIR /app

# Install development dependencies
RUN apk add --no-cache \
    dumb-init \
    curl \
    git \
    openssh-client

# Copy package files
COPY package.json package-lock.json* ./

# Install all dependencies (including dev)
RUN npm ci

# Copy source code
COPY . .

# Set development environment
ENV NODE_ENV=development \
    DB_DRIVER=postgres \
    PORT=3000 \
    HOSTNAME="0.0.0.0" \
    NEXT_TELEMETRY_DISABLED=1

# Expose port and debug port
EXPOSE 3000 9229

# Health check
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

# Use dumb-init
ENTRYPOINT ["dumb-init", "--"]

# Start development server with hot reload
CMD ["npm", "run", "dev"]