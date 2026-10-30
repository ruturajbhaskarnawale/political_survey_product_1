# ==========================================
# Multi-Stage Production Dockerfile for NestJS
# Field Survey Engine (DPDP Act 2023 Compliant)
# ==========================================

# Stage 1: Build & Prune Dependencies
FROM node:20-alpine AS builder

WORKDIR /app

# Install build tools for native compilation if required
RUN apk add --no-cache python3 make g++

# Copy dependency manifests
COPY package*.json tsconfig.json ./

# Install full dependencies (including devDependencies for build)
RUN npm ci

# Copy source code
COPY src/ ./src/

# Compile strict TypeScript
RUN npm run build

# Prune devDependencies to keep container footprint lean
RUN npm prune --production

# Stage 2: Hardened Production Runtime
FROM node:20-alpine AS runner

# Security: Install dumb-init for PID 1 signal forwarding and curl for healthcheck
RUN apk add --no-cache dumb-init curl

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8000

# Copy pruned node_modules and compiled dist from builder stage
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

# Security: Run as non-privileged user
USER node

EXPOSE 8000

# Container Healthcheck verifying service vitality
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:8000/health || exit 1

ENTRYPOINT ["/usr/bin/dumb-init", "--"]
CMD ["node", "dist/src/main.js"]

