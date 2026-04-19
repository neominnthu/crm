# CRM System - Deployment Guide

A comprehensive Customer Relationship Management system with multi-tenant architecture, RBAC, AI integration, and workflow automation.

## Production Readiness Status

✅ **Ready for Deployment**
- Zero linting violations
- All core features implemented
- Authentication system complete
- Proper routing and protected pages
- Backend and frontend builds successful
- Docker setup configured

## Quick Start - Development

### Prerequisites

- Node.js 18+ or Docker 20.10+
- PostgreSQL 14+ (or use Docker)
- npm or yarn

### Option 1: Docker Compose (Recommended)

```bash
# Clone repository
git clone <repo-url>
cd crm

# Start all services
docker-compose up -d

# Services will be available at:
# - Frontend: http://localhost
# - Backend API: http://localhost:3000/api
# - PostgreSQL: localhost:5432
```

### Option 2: Local Development

#### 1. Setup Environment

```bash
# Backend
cd backend
cp .env.example .env
# Edit .env with your database configuration

# Frontend
cd ../frontend
cp .env.example .env
# Default configuration works for local development
```

#### 2. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd frontend
npm install
```

#### 3. Database Setup

```bash
# Create database (using Docker or local PostgreSQL)
createdb crm_development

# Run migrations (if applicable)
cd backend
npm run typeorm migration:run
```

#### 4. Start Development Servers

```bash
# Terminal 1 - Backend (port 3000)
cd backend
npm run start:dev

# Terminal 2 - Frontend (port 5173)
cd frontend
npm run dev
```

**Frontend will be available at:** `http://localhost:5173`

## Production Deployment

### Environment Configuration

#### Backend (.env)

```bash
# Database
DATABASE_URL=postgresql://user:password@host:5432/crm_production
NODE_ENV=production

# JWT
JWT_SECRET=<generate-strong-random-secret>
JWT_EXPIRATION=7d

# Email (Optional)
MAIL_HOST=smtp.example.com
MAIL_PORT=587
MAIL_USER=noreply@example.com
MAIL_PASS=<password>
MAIL_FROM="CRM System <noreply@example.com>"

# OpenAI (Optional - for AI features)
OPENAI_API_KEY=<your-openai-key>
```

#### Frontend (.env.production)

```bash
VITE_API_BASE_URL=https://api.yourdomain.com/api
```

### Docker Production Build

```bash
# Build images
docker-compose -f docker-compose.yml build

# Deploy
docker-compose -f docker-compose.yml up -d

# View logs
docker-compose logs -f
```

### Kubernetes Deployment

Kubernetes manifests are available in `k8s/production/`:

```bash
# Deploy to Kubernetes
kubectl apply -f k8s/production/

# Check status
kubectl get all -n crm
kubectl logs -f deployment/backend -n crm
```

### Database Migrations

```bash
# Run migrations before deployment
docker exec crm-backend npm run typeorm migration:run

# Create backup before migrations
pg_dump crm_production > backup_$(date +%Y%m%d_%H%M%S).sql
```

## First-Time Setup

### 1. Access Application

- Navigate to `https://yourdomain.com`
- Click "Create Account" to register your organization
- Set up your admin user account

### 2. Configure Entity Schema

- Go to **Studio** > **Entity Designer**
- Create custom entities (e.g., Contact, Account, Deal)
- Define fields, relationships, and validations
- Save your schema

### 3. Set Up Workflows

- Go to **Workflows**
- Create automation rules (e.g., send email when deal closes)
- Configure triggers and actions
- Enable workflow

### 4. Manage Users & Permissions

- Go to **Settings** > **Roles & Permissions**
- Create roles (Admin, Manager, User)
- Assign permissions to roles
- Invite team members

### 5. Monitor Activity

- Go to **Audit Trail** to track all changes
- Review security logs for access patterns
- Configure alerts if needed

## Features

### Core Functionality

- **Multi-Tenant Architecture** - Secure data isolation with Row-Level Security
- **Dynamic Entities** - Create custom entity types without code
- **RBAC** - Fine-grained role-based access control
- **Audit Trail** - Complete change history and compliance logging
- **Workflow Automation** - Trigger-based business process automation
- **AI Integration** - OpenAI-powered features and insights
- **Email Integration** - Automated email workflows
- **RESTful API** - Fully documented OpenAPI specification

### Admin Tools

- **Studio Designer** - Visual entity schema builder
- **Permission Manager** - Role and permission configuration
- **Audit Viewer** - Activity logs and compliance reporting
- **Settings** - Organization configuration

## Health Checks

### Backend Health

```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2026-04-19T10:30:00Z"
}
```

### Database Connectivity

```bash
# Check from application logs
docker-compose logs backend | grep -i "database"
```

## Monitoring

### Prometheus Metrics

Available at `http://localhost:9090` (if deployed with monitoring stack)

Key metrics to monitor:
- `api_request_duration_ms` - API response times
- `database_query_duration_ms` - Database performance
- `auth_failures_total` - Failed authentication attempts
- `rls_policy_violations_total` - Security policy violations

### Grafana Dashboards

Grafana is available at `http://localhost:3000` (if deployed with monitoring)

Pre-configured dashboards:
- API Performance
- Database Performance
- Security Events
- User Activity

## Backup & Recovery

### Database Backup

```bash
# Full backup
pg_dump -Fc crm_production > crm_backup_$(date +%Y%m%d).dump

# Restore backup
pg_restore -d crm_production crm_backup_20260419.dump
```

### Application Backup

```bash
# Docker volume backup
docker run --rm -v crm-postgres:/data -v $(pwd):/backup \
  ubuntu tar czf /backup/db_backup.tar.gz /data

# Restore
docker run --rm -v crm-postgres:/data -v $(pwd):/backup \
  ubuntu tar xzf /backup/db_backup.tar.gz -C /
```

## Security

### Security Best Practices

1. **Change Default Credentials**
   - Update JWT_SECRET in production
   - Set strong database passwords
   - Configure API keys

2. **Enable HTTPS**
   - Use SSL/TLS certificates
   - Configure HSTS headers
   - Set secure cookie flags

3. **Rate Limiting**
   - API rate limiting configured (10 req/sec per IP)
   - Adjust ThrottlerModule settings for your needs

4. **Input Validation**
   - All inputs validated server-side
   - SQL injection protection via ORM
   - XSS protection via React

5. **Data Encryption**
   - Database connections use SSL
   - Sensitive data encrypted at rest (configurable)
   - JWT tokens signed and verified

### OWASP Top 10 Coverage

- ✅ A01:2021 – Broken Access Control (RBAC + RLS)
- ✅ A02:2021 – Cryptographic Failures (JWT, SSL)
- ✅ A03:2021 – Injection (ORM, parameterized queries)
- ✅ A04:2021 – Insecure Design (Auth guards, validation)
- ✅ A05:2021 – Security Misconfiguration (Env-based config)
- ✅ A06:2021 – Vulnerable/Outdated Components (Regular updates)
- ✅ A07:2021 – Identification/Authentication Failures (JWT + MFA ready)
- ✅ A08:2021 – Software & Data Integrity (Signed releases)
- ✅ A09:2021 – Logging & Monitoring (Audit trail)
- ✅ A10:2021 – SSRF (Internal API validation)

## Troubleshooting

### Backend Won't Start

```bash
# Check logs
docker-compose logs backend

# Verify database connection
docker-compose exec backend npm run typeorm query "SELECT 1"

# Check port availability
lsof -i :3000
```

### Frontend Can't Connect to API

```bash
# Verify API_BASE_URL in .env
cat frontend/.env

# Check backend is running
curl http://localhost:3000/health

# Check CORS configuration
curl -H "Origin: http://localhost:5173" http://localhost:3000/api
```

### Database Performance Issues

```bash
# Check slow queries
docker exec crm-postgres psql -U postgres -d crm -c "
  SELECT query, calls, mean_exec_time 
  FROM pg_stat_statements 
  ORDER BY mean_exec_time DESC LIMIT 10;"

# Rebuild indexes
docker exec crm-postgres psql -U postgres -d crm -c "REINDEX DATABASE crm;"
```

### Authentication Failures

```bash
# Verify JWT_SECRET is set
docker-compose exec backend env | grep JWT

# Check token expiration
npm install -g jwt-cli
jwt-cli decode <token>

# Check auth logs
docker-compose logs backend | grep -i "auth"
```

## Performance Optimization

### Recommended Settings

- **Node.js Cluster Mode**: Enable for production (pm2 or Docker replicas)
- **Database Connection Pooling**: Min 10, Max 20 connections
- **Redis Caching**: For frequently accessed metadata
- **CDN**: Serve frontend assets from CDN
- **API Rate Limiting**: Adjust based on usage patterns

### Database Optimization

```bash
# Create indexes for common queries
CREATE INDEX idx_entities_tenant ON entities(tenant_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

# Vacuum and analyze
VACUUM ANALYZE;

# Monitor query performance
EXPLAIN ANALYZE SELECT * FROM entities WHERE tenant_id = $1;
```

## Scaling

### Horizontal Scaling

```bash
# Docker Compose - add replicas
version: '3.8'
services:
  backend:
    deploy:
      replicas: 3
```

### Vertical Scaling

- Increase Node.js heap: `NODE_OPTIONS=--max-old-space-size=4096`
- Increase PostgreSQL work_mem: Adjust postgresql.conf
- Increase worker processes in nginx

## Support & Resources

- **API Documentation**: `http://localhost:3000/api-docs` (Swagger)
- **OpenAPI Spec**: `openapi.yaml`
- **Issues**: Report via GitHub Issues
- **Documentation**: See README.md for feature details

## License

Licensed under the MIT License - see LICENSE file

## Version History

- **v1.0.0** - Initial production release (April 2026)
