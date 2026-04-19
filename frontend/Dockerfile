# Frontend Dockerfile - Multi-stage for Development, Testing, and Production
FROM node:18-alpine AS base

WORKDIR /app

# ==========================================
# Development Stage
# ==========================================
FROM base AS development

WORKDIR /app/frontend

# Copy root package files
COPY package*.json ../
COPY frontend/package*.json ./

# Install all dependencies (including dev)
RUN npm install

# Copy frontend source
COPY frontend/src ./src
COPY frontend/index.html ./
COPY frontend/vite.config.ts ./
COPY frontend/tsconfig.json ./

EXPOSE 5173

# Run Vite dev server
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# ==========================================
# Testing Stage
# ==========================================
FROM base AS testing

WORKDIR /app/frontend

# Copy root package files
COPY package*.json ../
COPY frontend/package*.json ./

# Install all dependencies (including dev)
RUN npm install

# Copy frontend source
COPY frontend/src ./src
COPY frontend/index.html ./
COPY frontend/vite.config.ts ./
COPY frontend/tsconfig.json ./

EXPOSE 5173

# Run tests by default
CMD ["npm", "test"]

# ==========================================
# Builder Stage
# ==========================================
FROM base AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY frontend/package*.json ./frontend/

# Install dependencies
RUN npm ci

# Copy frontend source
COPY frontend/ ./frontend/

# Build the frontend
WORKDIR /app/frontend
RUN npm run build

# ==========================================
# Production Stage with Nginx
# ==========================================
FROM nginx:alpine AS production

# Install curl for health checks
RUN apk add --no-cache curl

# Copy built assets
COPY --from=builder /app/frontend/dist /usr/share/nginx/html

# Copy nginx config
COPY frontend/nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]