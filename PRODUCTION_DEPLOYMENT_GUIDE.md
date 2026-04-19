# 📦 Production Deployment Guide

**Complete Guide for Deploying CRM to Production**

**Last Updated**: April 19, 2026  
**Deployment Options**: Docker Compose, Kubernetes, Manual Server

---

## Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Docker Compose Deployment](#docker-compose-deployment)
3. [Kubernetes Deployment](#kubernetes-deployment)
4. [Manual Server Deployment](#manual-server-deployment)
5. [Environment Configuration](#environment-configuration)
6. [Database Migrations](#database-migrations)
7. [SSL/TLS Configuration](#ssltls-configuration)
8. [Backup & Recovery](#backup--recovery)
9. [Monitoring & Logging](#monitoring--logging)
10. [Troubleshooting](#troubleshooting)

---

## Pre-Deployment Checklist

### Security Verification

- [ ] JWT_SECRET is a strong random string (32+ chars, no special chars that break env)
- [ ] DATABASE_PASSWORD is strong and unique
- [ ] POSTGRES_PASSWORD is strong and unique
- [ ] CORS_ORIGINS whitelists only trusted domains
- [ ] Email credentials are configured (or disable email feature)
- [ ] SSL/TLS certificates are ready
- [ ] All secrets are stored in secrets management system (not in code)
- [ ] Rate limiting is configured appropriately

### Infrastructure Verification

- [ ] Database size calculated (storage space allocated)
- [ ] Backup system configured
- [ ] Log aggregation configured
- [ ] Monitoring alerts configured
- [ ] Disaster recovery plan documented
- [ ] Load balancer configured (if needed)
- [ ] CDN configured (if needed)

### Code Verification

- [ ] All tests passing: `npm test -- --coverage`
- [ ] Linting passed: `npm run lint`
- [ ] Build successful: `npm run build`
- [ ] No console.log or debug statements in production
- [ ] Error handling is comprehensive
- [ ] API documentation is current

### Data Verification

- [ ] Database migrations are tested
- [ ] Seed data is prepared (if needed)
- [ ] Backup strategy is verified
- [ ] Data encryption is enabled

---

## Docker Compose Deployment

### Option 1: Quick Deploy (Docker Compose)

**Best for**: Single server, small to medium deployments

#### Prerequisites

```bash
# Install Docker & Docker Compose
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

#### Setup Steps

```bash
# 1. Clone repository
git clone <repo-url> crm
cd crm

# 2. Create production environment file
cp backend/.env.example .env.prod
# Edit .env.prod with production values:
cat > .env.prod << 'EOF'
NODE_ENV=production
DATABASE_HOST=postgres
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=<STRONG_PASSWORD>
DATABASE_NAME=crm_prod
DATABASE_URL=postgresql://postgres:<STRONG_PASSWORD>@postgres:5432/crm_prod

JWT_SECRET=<STRONG_32PLUS_CHAR_SECRET>
JWT_EXPIRATION=7d

CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

FRONTEND_URL=https://yourdomain.com
API_URL=https://api.yourdomain.com

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=noreply@yourdomain.com

AI_ENABLED=false  # Only if using AI features
AI_PROVIDER=openai  # If enabled
AI_API_KEY=<OPENAI_KEY>  # If enabled

LOG_LEVEL=info
DEBUG=false
EOF

# 3. Start production services
docker-compose up -d

# 4. Run database migrations (if needed)
docker-compose exec backend npm run migration:run

# 5. Verify services
docker-compose ps
curl http://localhost:3000/health
```

#### Monitoring Deployment

```bash
# Check status
docker-compose ps

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Check health
curl http://localhost:3000/health
curl http://localhost/health  # frontend/nginx
```

#### Updating Production

```bash
# Pull latest code
git pull origin main

# Rebuild images
docker-compose build

# Start updated services
docker-compose up -d

# Run migrations
docker-compose exec backend npm run migration:run

# Verify
docker-compose ps
```

#### Backup Production Database

```bash
# Backup
docker-compose exec postgres pg_dump -U postgres crm_prod > backup-$(date +%Y%m%d-%H%M%S).sql

# Restore (if needed)
docker-compose exec -T postgres psql -U postgres crm_prod < backup-20260419-150000.sql
```

---

## Kubernetes Deployment

### Option 2: Kubernetes (Recommended for High Availability)

**Best for**: Multi-region, high availability, enterprise deployments

#### Prerequisites

```bash
# Install kubectl
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/$(uname -s | tr A-Z a-z)-amd64/kubectl"
chmod +x kubectl
sudo mv kubectl /usr/local/bin/

# Connect to cluster
aws eks update-kubeconfig --region us-east-1 --name crm-prod  # AWS
# OR
gcloud container clusters get-credentials crm-prod --zone us-central1-a  # GCP
```

#### Create Namespace

```bash
kubectl create namespace crm-prod
kubectl config set-context --current --namespace=crm-prod
```

#### Create Secrets

```bash
# Database credentials
kubectl create secret generic db-credentials \
  --from-literal=username=postgres \
  --from-literal=password=<STRONG_PASSWORD> \
  -n crm-prod

# Application secrets
kubectl create secret generic app-secrets \
  --from-literal=jwt-secret=<STRONG_SECRET> \
  --from-literal=cors-origins="https://yourdomain.com" \
  --from-literal=smtp-password=<EMAIL_PASSWORD> \
  -n crm-prod

# Or use Sealed Secrets for GitOps
# https://github.com/bitnami-labs/sealed-secrets
```

#### Deploy ConfigMap

```bash
kubectl apply -f - << 'EOF'
apiVersion: v1
kind: ConfigMap
metadata:
  name: app-config
  namespace: crm-prod
data:
  NODE_ENV: "production"
  LOG_LEVEL: "info"
  DATABASE_NAME: "crm_prod"
  FRONTEND_URL: "https://yourdomain.com"
  API_URL: "https://api.yourdomain.com"
EOF
```

#### Deploy PostgreSQL

```bash
# Use the provided manifest
kubectl apply -f k8s/production/postgres.yaml

# Verify
kubectl get pods -l app=postgres
kubectl logs -f deployment/postgres
```

#### Deploy Backend

```bash
# Apply backend deployment
kubectl apply -f k8s/production/backend.yaml

# Verify
kubectl get pods -l app=backend
kubectl logs -f deployment/backend

# Check health
kubectl port-forward service/backend-service 3000:3000
curl http://localhost:3000/health
```

#### Deploy Frontend

```bash
# Apply frontend deployment
kubectl apply -f k8s/production/frontend.yaml

# Verify
kubectl get pods -l app=frontend
kubectl logs -f deployment/frontend

# Check health
kubectl port-forward service/frontend-service 80:80
curl http://localhost
```

#### Setup Ingress (Domain Routing)

```bash
kubectl apply -f - << 'EOF'
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: crm-ingress
  namespace: crm-prod
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - yourdomain.com
    - api.yourdomain.com
    secretName: crm-tls
  rules:
  - host: yourdomain.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: frontend-service
            port:
              number: 80
  - host: api.yourdomain.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: backend-service
            port:
              number: 3000
EOF
```

#### Verify Kubernetes Deployment

```bash
# All pods running
kubectl get pods -n crm-prod

# Services accessible
kubectl get svc -n crm-prod

# Check ingress
kubectl get ingress -n crm-prod
kubectl describe ingress crm-ingress -n crm-prod

# Health checks
kubectl logs -f deployment/backend -n crm-prod
```

#### Scaling Kubernetes

```bash
# Scale backend to 3 replicas
kubectl scale deployment backend --replicas=3 -n crm-prod

# Scale frontend to 2 replicas
kubectl scale deployment frontend --replicas=2 -n crm-prod

# Verify
kubectl get pods -n crm-prod
```

---

## Manual Server Deployment

### Option 3: Manual Server (VPS/EC2/etc)

**Best for**: Single server, custom configuration, cost-conscious deployments

#### Server Setup

```bash
# 1. SSH into server
ssh ubuntu@your-server.com

# 2. Update system
sudo apt update && sudo apt upgrade -y

# 3. Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 4. Install PostgreSQL 14+
sudo apt install -y postgresql postgresql-contrib

# 5. Install Nginx
sudo apt install -y nginx

# 6. Install Certbot (SSL)
sudo apt install -y certbot python3-certbot-nginx
```

#### PostgreSQL Configuration

```bash
# Start PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql << 'EOF'
CREATE DATABASE crm_prod;
CREATE USER crm WITH PASSWORD 'strong_password';
ALTER ROLE crm SET client_encoding TO 'utf8';
ALTER ROLE crm SET default_transaction_isolation TO 'read committed';
GRANT ALL PRIVILEGES ON DATABASE crm_prod TO crm;
\q
EOF
```

#### Application Deployment

```bash
# 1. Clone repository
cd /opt
sudo git clone <repo-url> crm
cd crm

# 2. Create environment file
sudo cp backend/.env.example /etc/crm/.env.prod
sudo nano /etc/crm/.env.prod  # Edit with values

# 3. Install dependencies
cd backend
npm ci --production
npm run build
cd ..

cd frontend
npm ci --production
npm run build
cd ..

# 4. Create systemd service for backend
sudo tee /etc/systemd/system/crm-backend.service << 'EOF'
[Unit]
Description=CRM Backend Service
After=network.target postgresql.service

[Service]
Type=simple
User=crm
WorkingDirectory=/opt/crm/backend
EnvironmentFile=/etc/crm/.env.prod
ExecStart=/usr/bin/node dist/main.js
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# 5. Enable and start service
sudo systemctl daemon-reload
sudo systemctl enable crm-backend
sudo systemctl start crm-backend
```

#### Nginx Configuration

```bash
# Create Nginx config
sudo tee /etc/nginx/sites-available/crm << 'EOF'
upstream crm_api {
    server localhost:3000;
}

server {
    listen 80;
    server_name yourdomain.com api.yourdomain.com;
    
    client_max_body_size 10M;
    
    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;
    
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    
    root /opt/crm/frontend/dist;
    
    location / {
        try_files $uri /index.html;
    }
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;
    
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    location / {
        proxy_pass http://crm_api;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

# Enable site
sudo ln -s /etc/nginx/sites-available/crm /etc/nginx/sites-enabled/
sudo systemctl reload nginx
```

#### SSL Configuration

```bash
# Get SSL certificate
sudo certbot certonly --nginx -d yourdomain.com -d api.yourdomain.com

# Auto-renewal
sudo systemctl enable certbot.timer
```

#### Database Migrations

```bash
# Run migrations
cd /opt/crm/backend
NODE_ENV=production npm run migration:run
```

#### Monitoring

```bash
# Check service status
sudo systemctl status crm-backend

# View logs
sudo journalctl -u crm-backend -f

# Monitor resources
top -u crm
```

---

## Environment Configuration

### Production Environment Variables

```bash
# Application
NODE_ENV=production
DEBUG=false
LOG_LEVEL=info

# Database
DATABASE_HOST=postgres
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=<STRONG_PASSWORD>
DATABASE_NAME=crm_prod
DATABASE_URL=postgresql://postgres:password@postgres:5432/crm_prod
DATABASE_POOL_SIZE=20
DATABASE_TIMEOUT=30000

# Authentication
JWT_SECRET=<STRONG_32PLUS_CHAR_SECRET_NO_SPECIAL_CHARS>
JWT_EXPIRATION=7d
ACTOR_JWT_SECRET=<SAME_AS_JWT_SECRET_OR_SEPARATE_SECRET>
ACTOR_JWT_ALGORITHMS=HS256

# CORS & Security
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
CORS_CREDENTIALS=true

# URLs
FRONTEND_URL=https://yourdomain.com
API_URL=https://api.yourdomain.com

# Email (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=noreply@yourdomain.com
SMTP_SECURE=true

# Rate Limiting
THROTTLE_TTL=60000  # 1 minute
THROTTLE_LIMIT=100

# Storage (if using S3 or object storage)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=<KEY>
AWS_SECRET_ACCESS_KEY=<SECRET>
S3_BUCKET=crm-prod-bucket

# AI Features (Optional)
AI_ENABLED=false
AI_PROVIDER=openai
AI_API_KEY=<OPENAI_KEY>
```

### Secrets Management

```bash
# Using HashiCorp Vault
vault write -f secret/crm/prod \
  jwt_secret=<SECRET> \
  db_password=<PASSWORD> \
  smtp_password=<PASSWORD>

# Using AWS Secrets Manager
aws secretsmanager create-secret \
  --name crm/prod \
  --secret-string '{"jwt_secret":"..."}'

# Using Kubernetes Secrets
kubectl create secret generic crm-secrets \
  --from-literal=jwt-secret=<SECRET> \
  -n crm-prod
```

---

## Database Migrations

### Running Migrations

```bash
# Docker Compose
docker-compose exec backend npm run migration:run

# Manual Server
cd /opt/crm/backend
NODE_ENV=production npm run migration:run

# Kubernetes
kubectl exec -it deployment/backend -- npm run migration:run
```

### Creating Migrations

```bash
# Generate new migration
npm run migration:generate -- -n <migration_name>

# After editing migration files
npm run migration:run
```

### Rollback (If Needed)

```bash
# List migrations
npm run migration:show

# Revert last migration
npm run migration:revert
```

---

## SSL/TLS Configuration

### Let's Encrypt (Free)

```bash
# Using Certbot
sudo certbot certonly --standalone -d yourdomain.com -d api.yourdomain.com

# Auto-renewal
sudo certbot renew --dry-run
sudo systemctl enable certbot.timer
```

### Commercial Certificate

```bash
# Generate CSR
openssl req -new -key domain.key -out domain.csr

# Request certificate from CA
# Download and install certificate

# Configure in nginx/docker
```

### Certificate in Docker

```dockerfile
# Copy certificate to container
COPY /path/to/certificate.crt /etc/nginx/ssl/
COPY /path/to/private.key /etc/nginx/ssl/
```

---

## Backup & Recovery

### Automated Backups

```bash
# Create backup script
cat > /opt/crm/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/backups/crm"
DATE=$(date +%Y%m%d_%H%M%S)

# Database backup
docker-compose exec -T postgres pg_dump -U postgres crm_prod | gzip > $BACKUP_DIR/db_$DATE.sql.gz

# Verify
if [ -f $BACKUP_DIR/db_$DATE.sql.gz ]; then
    echo "Backup created: $BACKUP_DIR/db_$DATE.sql.gz"
    
    # Upload to S3 (optional)
    aws s3 cp $BACKUP_DIR/db_$DATE.sql.gz s3://crm-backups/
    
    # Keep only last 30 days
    find $BACKUP_DIR -name "db_*.sql.gz" -mtime +30 -delete
fi
EOF

chmod +x /opt/crm/backup.sh

# Schedule daily backups
(crontab -l 2>/dev/null; echo "0 2 * * * /opt/crm/backup.sh") | crontab -
```

### Restore from Backup

```bash
# Restore database
docker-compose exec -T postgres psql -U postgres crm_prod < backup_file.sql

# Or with Docker
docker-compose exec postgres bash -c 'psql -U postgres crm_prod < backup_file.sql'
```

---

## Monitoring & Logging

### Health Checks

```bash
# Backend health
curl https://api.yourdomain.com/health

# Frontend health
curl https://yourdomain.com/health

# Database connection
curl https://api.yourdomain.com/api/health/db
```

### Log Aggregation

```bash
# Using ELK Stack
docker pull docker.elastic.co/elasticsearch/elasticsearch:8.0.0
docker pull docker.elastic.co/kibana/kibana:8.0.0

# Configure logging
# See elasticsearch.yml and kibana.yml in k8s/monitoring/

# Application logs
docker-compose logs -f --tail 100 backend
```

### Metrics & Monitoring

```bash
# Prometheus
docker pull prom/prometheus
docker pull prom/node-exporter

# Grafana
docker pull grafana/grafana

# See k8s/monitoring/ for Kubernetes setup
```

### Alert Configuration

```bash
# CPU usage > 80%
# Memory usage > 90%
# Disk usage > 85%
# Response time > 1000ms
# Error rate > 1%
# Database connections > 80% of pool
```

---

## Troubleshooting

### Common Issues

#### Service won't start

```bash
# Check logs
docker-compose logs backend

# Verify configuration
env | grep DATABASE

# Check database connection
docker-compose exec backend npm run typeorm query "SELECT NOW()"

# Restart service
docker-compose restart backend
```

#### Database connection timeout

```bash
# Check PostgreSQL is running
docker-compose ps postgres

# Verify credentials
psql postgresql://postgres:password@postgres:5432/crm_prod

# Check connection pool
docker-compose exec backend npm run connection:test
```

#### High memory usage

```bash
# Check running processes
docker stats

# Limit memory
# docker-compose.yml:
# services:
#   backend:
#     deploy:
#       resources:
#         limits:
#           memory: 2G

# Restart service
docker-compose restart backend
```

#### SSL certificate expired

```bash
# Renew certificate
sudo certbot renew

# Or manual renewal
sudo certbot renew --force-renewal

# Restart nginx
sudo systemctl restart nginx
```

---

## Rollback Plan

### Rollback Steps

```bash
# 1. Stop current deployment
docker-compose down

# 2. Checkout previous version
git checkout <previous-commit>

# 3. Rebuild and start
docker-compose build
docker-compose up -d

# 4. Run migrations (if needed)
docker-compose exec backend npm run migration:revert
docker-compose exec backend npm run migration:run

# 5. Verify
curl https://api.yourdomain.com/health
```

---

## Performance Optimization

### Database Optimization

```sql
-- Add indexes
CREATE INDEX idx_entities_tenant_id ON entities(tenant_id);
CREATE INDEX idx_entities_type ON entities(entity_type);
CREATE INDEX idx_audit_log_tenant ON audit_log(tenant_id, created_at DESC);

-- Analyze
ANALYZE entities;
ANALYZE audit_log;
```

### Caching

```bash
# Enable Redis caching
docker-compose up -d redis
export REDIS_URL=redis://redis:6379
docker-compose restart backend
```

### CDN Configuration

```bash
# Frontend assets via CloudFlare
# Backend API cached where appropriate
```

---

## Disaster Recovery

### Backup Verification

```bash
# Regular restore testing
docker-compose exec postgres psql -U postgres crm_test < backup_file.sql

# Verify data integrity
SELECT COUNT(*) FROM entities;
SELECT COUNT(*) FROM users;
```

### RTO/RPO Targets

- **RTO (Recovery Time Objective)**: < 1 hour
- **RPO (Recovery Point Objective)**: < 15 minutes
- **Backup Frequency**: Every 6 hours
- **Retention**: 30 days

---

## Next Steps

1. Choose deployment method (Docker Compose, Kubernetes, Manual)
2. Prepare environment variables and secrets
3. Run pre-deployment checklist
4. Deploy to staging first for testing
5. Deploy to production
6. Verify health checks
7. Monitor logs and metrics
8. Document any customizations

---

**Your CRM system is ready for production deployment!** 🚀
