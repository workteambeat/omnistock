# =============================================================================
# OmniStock - Production Dockerfile with multi-stage builds
# =============================================================================
# Stage 1: Install ALL dependencies (incl. dev: necesarias para compilar y para
#          `npm run db:migrate` / `db:seed` dentro del contenedor)
# =============================================================================
FROM node:24-alpine AS deps
WORKDIR /app

RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    libc6-compat

COPY package.json package-lock.json* ./

RUN --mount=type=cache,target=/root/.npm \
    npm ci --ignore-scripts --prefer-offline

# =============================================================================
# Stage 2: Build the application
# =============================================================================
FROM node:24-alpine AS build
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production

# next.config.ts usa output: "standalone" -> genera .next/standalone con server.js
RUN npm run build

# =============================================================================
# Stage 3: Production runtime
# =============================================================================
FROM node:24-alpine AS runtime
WORKDIR /app

RUN apk add --no-cache \
    dumb-init \
    curl \
    tzdata && \
    addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001 -G nodejs

ENV NODE_ENV=production \
    DB_DRIVER=postgres \
    PORT=3000 \
    HOSTNAME="0.0.0.0" \
    NEXT_TELEMETRY_DISABLED=1 \
    TZ=UTC

# App standalone (servidor autocontenido) + estáticos
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=build --chown=nextjs:nodejs /app/public ./public

# Tooling para migraciones y seed en runtime (docker/start.sh ejecuta `npm run db:migrate`)
COPY --from=build --chown=nextjs:nodejs /app/package.json /app/drizzle.config.ts /app/tsconfig.json ./
COPY --from=build --chown=nextjs:nodejs /app/drizzle ./drizzle
COPY --from=build --chown=nextjs:nodejs /app/src ./src
COPY --from=build --chown=nextjs:nodejs /app/scripts ./scripts
COPY --from=build --chown=nextjs:nodejs /app/node_modules ./node_modules

# Directorios para logs y temporales
RUN mkdir -p /app/logs /app/tmp && \
    chown -R nextjs:nodejs /app/logs /app/tmp

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

ENTRYPOINT ["dumb-init", "--"]

CMD ["node", "server.js"]

# =============================================================================
# Stage 4: Development image (hot reload)
# =============================================================================
FROM node:24-alpine AS dev
WORKDIR /app

RUN apk add --no-cache \
    dumb-init \
    curl \
    git \
    openssh-client

COPY package.json package-lock.json* ./

RUN npm ci

COPY . .

ENV NODE_ENV=development \
    DB_DRIVER=postgres \
    PORT=3000 \
    HOSTNAME="0.0.0.0" \
    NEXT_TELEMETRY_DISABLED=1

EXPOSE 3000 9229

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

ENTRYPOINT ["dumb-init", "--"]

CMD ["npm", "run", "dev"]
