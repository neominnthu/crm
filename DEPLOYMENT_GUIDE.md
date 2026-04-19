# 🚀 Deployment Guide - CRM Application

**Last Updated**: April 19, 2026  
**Version**: 1.0.0  
**Status**: Production-Ready

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Local Development Setup](#local-development-setup)
3. [Docker Deployment](#docker-deployment)
4. [Manual Server Deployment](#manual-server-deployment)
5. [Kubernetes Deployment](#kubernetes-deployment)
6. [Environment Configuration](#environment-configuration)
7. [SSL/TLS Setup](#ssltls-setup)
8. [Monitoring & Logging](#monitoring--logging)
9. [Backup & Recovery](#backup--recovery)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### System Requirements
- **OS**: Linux (Ubuntu 20.04+), macOS, or Windows with WSL2
- **Node.js**: 18.0.0 or later
- **PostgreSQL**: 14.0 or later
- **Docker** (for container deployment): 20.10+
- **Docker Compose**: 1.29+
- **RAM**: Minimum 2GB, recommended 4GB+
- **Disk**: Minimum 10GB free space
- **Network**: Stable internet connection

### Pre-Deployment Requirements
- [ ] All security fixes applied (see SECURITY_FIXES_REPORT.md)
- [ ] Pre-deployment checklist completed (see PRE_DEPLOYMENT_CHECKLIST.md)
- [ ] Environment variables prepared
- [ ] SSL certificate obtained (for HTTPS)
- [ ] Database backups configured
- [ ] Monitoring tools set up

---

## Local Development Setup

### 1. Clone Repository

```bash
git clone https://github.com/neominnthu/crm.git
cd crm
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

### 4. Configure Environment Variables

```bash
# Backend configuration
cd ../backend
cp .env.example .env

# Edit .env with your values:
# - JWT_SECRET: Generate with: openssl rand -base64 32
# - CORS_ORIGINS: http://localhost,http://localhost:5173
# - DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE

# Frontend configuration
cd ../frontend
cp .env.example .env
# VITE_API_BASE_URL=http://localhost:3000/api
```

### 5. Set Up Database

```bash
# Start PostgreSQL (ensure it's running)
# Then create database and run migrations:

cd ../backend

# Create database
createdb -U postgres crm

# Load initial schema
psql -U postgres crm < ../schema.sql

# Run migrations (if using Typeorm migrations)
npm run typeorm migration:run
```

### 6. Start Services

**Terminal 1 - Backend:**
```bash
cd backend
npm run start:dev
# Server running on http://localhost:3000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
# UI running on http://localhost:5173
```

### 7. Verify Installation

```bash
# Test backend API
curl http://localhost:3000/health

# Open frontend
# Visit http://localhost:5173
```

---

## Docker Deployment

### Prerequisites
- Docker installed and running
- Docker Compose installed
- Images pushed to registry (or build locally)

### 1. Build Docker Images

```bash
# Build all images
docker-compose build

# Or build individually:
docker build -t crm-backend:latest ./backend
docker build -t crm-frontend:latest ./frontend
```

### 2. Configure Docker Compose

Update `docker-compose.yml` with your environment variables:

```yaml
services:
  backend:
    environment:
      JWT_SECRET: ${JWT_SECRET}
      CORS_ORIGINS: ${CORS_ORIGINS}
      DB_HOST: postgres
      DB_PORT: 5432
      NODE_ENV: production
```

### 3. Start Services

```bash
# Start all services in background
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### 4. Database Initialization

```bash
# Run inside container
docker-compose exec backend npm run typeorm migration:run

# Verify database
docker-compose exec postgres psql -U postgres -d crm -c "SELECT * FROM information_schema.tables;"
```

### 5. Health Checks

```bash
# Check backend health
curl http://localhost:3000/health

# Check frontend (should see HTML)
curl http://localhost:80

# View running containers
docker-compose ps
```

### 6. Production Best Practices

```yaml
# docker-compose.prod.yml
version: '3.8'
services:
  backend:
    image: your-registry/crm-backend:v1.0.0
    restart: unless-stopped
    environment:
      NODE_ENV: production
      JWT_SECRET: ${JWT_SECRET}
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  postgres:
    image: postgres:15
    restart: unless-stopped
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
    driver: local
```

---

## Manual Server Deployment

### Option 1: Standalone Node.js Deployment

#### 1. Prepare Server

```bash
# SSH into production server
ssh user@your-server.com

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL 14+
sudo apt-get install -y postgresql postgresql-contrib

# Install reverse proxy
sudo apt-get install -y nginx
```

#### 2. Clone Application

```bash
# Create app directory
sudo mkdir -p /var/www/crm
sudo chown $USER:$USER /var/www/crm
cd /var/www/crm

# Clone repository
git clone https://github.com/neominnthu/crm.git .
```

#### 3. Install Dependencies & Build

```bash
# Backend
cd backend
npm install --omit=dev
npm run build

# Frontend
cd ../frontend
npm install --omit=dev
npm run build
```

#### 4. Configure Environment

```bash
# Backend configuration
cd ../backend
nano .env

# Required variables:
# JWT_SECRET=your_secret_here
# CORS_ORIGINS=https://yourdomain.com
# DB_HOST=localhost
# DATABASE_URL=postgresql://postgres:password@localhost:5432/crm
# NODE_ENV=production
```

#### 5. Set Up Database

```bash
# Create database user
sudo -u postgres psql -c "CREATE USER crm_user WITH PASSWORD 'secure_password';"
sudo -u postgres psql -c "CREATE DATABASE crm OWNER crm_user;"

# Load schema
sudo -u postgres psql crm < ../schema.sql

# Run migrations
npm run typeorm migration:run
```

#### 6. Start Backend Service

Create systemd service file:

```bash
# /etc/systemd/system/crm-backend.service
sudo tee /etc/systemd/system/crm-backend.service > /dev/null <<EOF
[Unit]
Description=CRM Backend Service
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/crm/backend
ExecStart=/usr/bin/npm run start:prod
Restart=always
RestartSec=10
Environment="NODE_ENV=production"
EnvironmentFile=/var/www/crm/backend/.env

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable crm-backend
sudo systemctl start crm-backend
```

#### 7. Configure Reverse Proxy (nginx)

```bash
# /etc/nginx/sites-available/crm
sudo tee /etc/nginx/sites-available/crm > /dev/null <<'EOF'
upstream crm_backend {
    server 127.0.0.1:3000;
}

server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;
    
    # SSL certificates
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    # Frontend
    location / {
        root /var/www/crm/frontend/dist;
        try_files $uri $uri/ /index.html;
    }
    
    # Backend API
    location /api {
        proxy_pass http://crm_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

# Enable site
sudo ln -s /etc/nginx/sites-available/crm /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 8. Set Up SSL Certificate (Let's Encrypt)

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot certonly --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
sudo systemctl enable certbot.timer
```

#### 9. Verify Deployment

```bash
# Check backend service status
sudo systemctl status crm-backend

# Check nginx
sudo systemctl status nginx

# Test endpoints
curl -I https://yourdomain.com
curl -I https://yourdomain.com/api/health
```

---

## Kubernetes Deployment

### Prerequisites
- Kubernetes cluster (1.21+)
- kubectl configured
- Docker images pushed to registry

### 1. Create Secrets

```bash
# Create namespace
kubectl create namespace crm

# Create secret for JWT and database
kubectl create secret generic crm-secrets \
  --from-literal=JWT_SECRET=your_secret_here \
  --from-literal=DB_PASSWORD=your_db_password \
  -n crm
```

### 2. Deploy PostgreSQL

```bash
# Using manifest in k8s/production/postgres.yaml
kubectl apply -f k8s/production/postgres.yaml -n crm

# Verify
kubectl get pods -n crm
```

### 3. Deploy Backend

```bash
# Update image in k8s/production/backend.yaml
kubectl apply -f k8s/production/backend.yaml -n crm

# Check status
kubectl logs -f deployment/crm-backend -n crm
```

### 4. Deploy Frontend

```bash
# Update image in k8s/production/frontend.yaml
kubectl apply -f k8s/production/frontend.yaml -n crm
```

### 5. Set Up Ingress

```bash
# Create ingress for traffic routing
kubectl apply -f k8s/production/ingress.yaml -n crm

# Get service URL
kubectl get ingress -n crm
```

### 6. Deploy Monitoring

```bash
kubectl apply -f k8s/monitoring/prometheus.yaml -n crm
kubectl apply -f k8s/monitoring/grafana.yaml -n crm
```

---

## Environment Configuration

### Backend (.env Variables)

| Variable | Purpose | Example | Required |
|----------|---------|---------|----------|
| JWT_SECRET | Token signing secret | `openssl rand -base64 32` | ✅ YES |
| CORS_ORIGINS | Allowed frontend origins | `https://yourdomain.com` | ✅ YES |
| DATABASE_URL | PostgreSQL connection | `postgresql://user:pass@host:5432/crm` | ✅ YES |
| NODE_ENV | Environment mode | `production` | ✅ YES |
| EMAIL_SMTP_HOST | Email server hostname | `smtp.gmail.com` | ❌ NO |
| EMAIL_SMTP_PORT | Email server port | `587` | ❌ NO |
| OPENAI_API_KEY | OpenAI API key | `sk-...` | ❌ NO |

### Frontend (.env Variables)

| Variable | Purpose | Example |
|----------|---------|---------|
| VITE_API_BASE_URL | Backend API URL | `https://api.yourdomain.com` |

---

## SSL/TLS Setup

### Using Let's Encrypt (Recommended)

```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot certonly --nginx -d yourdomain.com -d www.yourdomain.com

# Enable auto-renewal
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer

# Test renewal
sudo certbot renew --dry-run
```

### Using Self-Signed Certificate (Development Only)

```bash
# Generate self-signed cert
openssl req -x509 -newkey rsa:4096 -nodes -out cert.pem -keyout key.pem -days 365
```

---

## Monitoring & Logging

### Health Checks

```bash
# Backend health endpoint
GET /health
# Response: { "status": "up", "timestamp": "2024-01-01T00:00:00Z" }

# Database health
GET /health/db
# Response: { "database": "connected" }
```

### Logging Best Practices

```bash
# Capture logs to file
docker-compose logs > /var/log/crm.log 2>&1

# Rotate logs
logrotate /etc/logrotate.d/crm

# Monitor logs in real-time
tail -f /var/log/crm.log | grep ERROR
```

### Recommended Monitoring Tools

- **Prometheus**: Metrics collection
- **Grafana**: Metrics visualization
- **ELK Stack**: Centralized logging
- **Jaeger**: Distributed tracing
- **Sentry**: Error tracking

---

## Backup & Recovery

### Database Backups

```bash
# Daily backup script
#!/bin/bash
BACKUP_DIR="/var/backups/crm"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR
pg_dump -U postgres crm | gzip > $BACKUP_DIR/crm_$TIMESTAMP.sql.gz

# Keep only last 30 days
find $BACKUP_DIR -name "crm_*.sql.gz" -mtime +30 -delete
```

### Add to Crontab

```bash
crontab -e

# Daily backup at 2 AM
0 2 * * * /path/to/backup-script.sh
```

### Restore from Backup

```bash
# Decompress and restore
gunzip < backup.sql.gz | psql -U postgres crm
```

---

## Troubleshooting

### Common Issues

#### 1. JWT_SECRET Not Set
```
Error: CRITICAL: JWT_SECRET environment variable must be set
```
**Solution**: Set JWT_SECRET environment variable (min 32 chars)

#### 2. Database Connection Failed
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
**Solution**: 
- Verify PostgreSQL is running
- Check DATABASE_URL environment variable
- Verify DB credentials

#### 3. CORS Error
```
Access to XMLHttpRequest blocked by CORS policy
```
**Solution**: Update CORS_ORIGINS to include your frontend domain

#### 4. Port Already in Use
```
Error: listen EADDRINUSE :::3000
```
**Solution**: 
```bash
# Find and kill process on port 3000
lsof -i :3000
kill -9 <PID>
```

#### 5. Out of Memory
```
JavaScript heap out of memory
```
**Solution**: Increase Node.js heap size
```bash
NODE_OPTIONS="--max-old-space-size=2048" npm run start:prod
```

---

## Security Checklist Before Going Live

- [ ] All security fixes applied
- [ ] HTTPS enabled with valid certificate
- [ ] JWT_SECRET is strong and unique
- [ ] CORS_ORIGINS set to production domain only
- [ ] Database password is strong
- [ ] No secrets in version control
- [ ] Backups are working
- [ ] Monitoring is configured
- [ ] Log rotation is set up
- [ ] Rate limiting is enforced
- [ ] Firewall rules configured correctly
- [ ] Security headers set (HSTS, CSP, etc.)

---

## Rolling Updates

### Zero-Downtime Deployment

```bash
# Using docker-compose
docker-compose pull
docker-compose up -d

# Using kubernetes
kubectl set image deployment/crm-backend \
  crm-backend=your-registry/crm-backend:v1.1.0 -n crm
```

### Rollback Procedure

```bash
# Docker Compose
docker-compose down
git checkout <previous-commit>
docker-compose up -d

# Kubernetes
kubectl rollout history deployment/crm-backend -n crm
kubectl rollout undo deployment/crm-backend -n crm
```

---

## Performance Optimization

### Database Optimization
```sql
-- Create indexes for common queries
CREATE INDEX idx_entities_tenant_id ON entities(tenant_id);
CREATE INDEX idx_entities_created_at ON entities(created_at);

-- Vacuum and analyze
VACUUM ANALYZE;
```

### Backend Optimization
```bash
# Enable compression
NODE_OPTIONS="--compress" npm run start:prod

# Use production bundle
npm run build
npm run start:prod
```

---

## Support & Documentation

- **Issues**: https://github.com/neominnthu/crm/issues
- **Documentation**: See README.md, SECURITY_FIXES_REPORT.md, PRE_DEPLOYMENT_CHECKLIST.md
- **Configuration**: See backend/.env.example and frontend/.env.example

---

**Document Version**: 1.0  
**Last Updated**: April 19, 2026  
**Maintained By**: DevOps Team
