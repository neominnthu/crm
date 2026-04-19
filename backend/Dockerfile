# Backend Dockerfile - Multi-stage for Development, Testing, and Production
FROM node:18-alpine AS base

WORKDIR /app

# Install system dependencies
RUN apk update && apk add --no-cache curl

# ==========================================
# Development Stage
# ==========================================
FROM base AS development

WORKDIR /app/backend

# Copy root package files
COPY package*.json ../
COPY backend/package*.json ./

# Install all dependencies (including dev)
RUN npm install

# Copy backend source
COPY backend/src ./src
COPY backend/tsconfig.json ./
COPY backend/nest-cli.json ./

# Expose ports
EXPOSE 3000 9229

# Run in development mode with hot reload
CMD ["npm", "run", "start:dev"]

# ==========================================
# Testing Stage
# ==========================================
FROM base AS testing

WORKDIR /app/backend

# Copy root package files
COPY package*.json ../
COPY backend/package*.json ./

# Install all dependencies (including dev)
RUN npm install

# Copy backend source
COPY backend/src ./src
COPY backend/test ./test
COPY backend/tsconfig.json ./
COPY backend/jest.config.js ./
COPY backend/nest-cli.json ./

EXPOSE 3000

# Run tests by default
CMD ["npm", "test"]

# ==========================================
# Builder Stage
# ==========================================
FROM base AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY backend/package*.json ./backend/

# Install production dependencies only
RUN npm ci --only=production && \
    cd backend && npm ci --only=production

# Copy backend source
COPY backend/src ./backend/src
COPY backend/tsconfig.json ./backend/tsconfig.json
COPY backend/nest-cli.json ./backend/nest-cli.json

# Build the backend
WORKDIR /app/backend
RUN npm run build

# ==========================================
# Production Stage
# ==========================================
FROM node:18-alpine AS production

RUN addgroup -g 1001 -S nodejs
RUN adduser -S nestjs -u 1001

WORKDIR /app

# Install curl for health checks
RUN apk add --no-cache curl

# Copy package files
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/backend/package*.json ./backend/
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/node_modules ./backend/node_modules

USER nestjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

CMD ["node", "backend/dist/main"]