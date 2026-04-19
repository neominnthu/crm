# 🛠️ Operations Guide - CRM Application

**Last Updated**: April 19, 2026  
**Version**: 1.0.0  
**Audience**: DevOps, SRE, Platform Engineers

---

## Table of Contents

1. [Service Architecture](#service-architecture)
2. [Health Monitoring](#health-monitoring)
3. [Common Operations](#common-operations)
4. [Performance Tuning](#performance-tuning)
5. [Incident Response](#incident-response)
6. [Scaling](#scaling)
7. [Cost Optimization](#cost-optimization)

---

## Service Architecture

### Component Overview

```
┌─────────────────────────────────────────────────────────────┐
│ Client Browser                                              │
│ (React SPA)                                                  │
└─────────────────────────────────────────────────────────────┘
                          │
                 ┌─────────▼─────────┐
                 │ nginx Reverse     │
                 │ Proxy (Port 443)  │
                 └─────────┬─────────┘
                          │
                 ┌─────────┴─────────┐
       ┌─────────▼──────────┐   ┌────▼─────────────┐
       │ Frontend Service   │   │ Backend API      │
       │ (React Build)      │   │ (NestJS, Port    │
       │                    │   │ 3000)            │
       └────────────────────┘   └────┬─────────────┘
                                      │
                          ┌───────────┴────────────┐
                          │                        │
                    ┌─────▼─────────┐      ┌──────▼──────────┐
                    │ PostgreSQL    │      │ Redis Cache     │
                    │ Database      │      │ (Optional)      │
                    │ (Port 5432)   │      └─────────────────┘
                    └───────────────┘
```

### Service Dependencies

| Service | Port | Health Check | Dependencies |
|---------|------|--------------|--------------|
| Frontend | 80/443 | `GET /` → 200 | Backend |
| Backend | 3000 | `GET /health` → 200 | PostgreSQL |
| PostgreSQL | 5432 | `pg_isready` | None |

---

## Health Monitoring

### Health Check Endpoints

#### Backend Health

```bash
# Overall health
curl http://localhost:3000/health

# Response:
{
  "status": "up",
  "timestamp": "2024-01-01T00:00:00Z",
  "uptime": 3600
}

# Database health
curl http://localhost:3000/health/db

# Response:
{
  "database": "connected",
  "poolSize": 5,
  "activeConnections": 2
}
```

#### Frontend Health

```bash
# Check if frontend is responding
curl -I http://yourdomain.com

# Should return 200 OK with HTML content
```

#### Database Health

```bash
# Connect directly to PostgreSQL
psql -U postgres -d crm -c "SELECT NOW();"

# Or use docker-compose
docker-compose exec postgres pg_isready -U postgres
```

### Monitoring Metrics

#### Key Metrics to Track

| Metric | Threshold | Alert | Solution |
|--------|-----------|-------|----------|
| CPU Usage | > 80% | Warn | Scale horizontally or optimize code |
| Memory | > 85% | Critical | Increase RAM or reduce cache size |
| Database Connections | > 90% pool | Warn | Check for connection leaks |
| Error Rate | > 5% | Warn | Review logs for errors |
| Response Time | > 500ms | Warn | Check database performance |
| Disk Usage | > 90% | Critical | Clean up logs, backups |
| JWT Failures | > 10/min | Warn | Check client clock sync |

### Setting Up Monitoring

#### Using Prometheus

```yaml
# prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'crm-backend'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/metrics'
    
  - job_name: 'postgresql'
    static_configs:
      - targets: ['localhost:9187']
```

#### Using Node Exporter

```bash
# Install
wget https://github.com/prometheus/node_exporter/releases/download/...
tar xvfz node_exporter-*.tar.gz
sudo mv node_exporter-*/node_exporter /usr/local/bin/

# Start
node_exporter --collector.filesystem.mount-points-exclude=^/(sys|proc)
```

---

## Common Operations

### Starting Services

#### Single Service

```bash
# Start backend only
cd backend
npm run start:prod

# Start frontend only
cd frontend
npm run preview  # Preview build locally
```

#### All Services (Docker Compose)

```bash
cd /path/to/crm
docker-compose up -d
docker-compose logs -f
```

#### Health Check After Start

```bash
#!/bin/bash
# Check if all services are healthy

echo "Checking backend..."
curl -f http://localhost:3000/health || echo "Backend down"

echo "Checking database..."
docker-compose exec postgres pg_isready -U postgres || echo "DB down"

echo "Checking frontend..."
curl -f http://localhost || echo "Frontend down"
```

### Stopping Services

#### Graceful Shutdown

```bash
# Graceful stop (SIGTERM)
docker-compose down

# Or
kill -15 $(lsof -t -i:3000)

# Wait for graceful shutdown (usually < 5 seconds)
sleep 5

# Force kill if needed (SIGKILL)
kill -9 $(lsof -t -i:3000)
```

### Restarting Services

#### Restart Backend Only

```bash
# Restart backend (other services continue running)
docker-compose restart backend

# Or
systemctl restart crm-backend

# Verify
systemctl status crm-backend
```

#### Restart All Services

```bash
docker-compose down
docker-compose up -d
```

### Viewing Logs

#### Real-Time Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f postgres

# Filter by time
docker-compose logs --since 10m backend

# Follow and show last 100 lines
docker-compose logs -f --tail=100 backend
```

#### Log Files

```bash
# Systemd logs
journalctl -u crm-backend -f

# Application logs
tail -f /var/log/crm/backend.log
tail -f /var/log/crm/frontend.log
tail -f /var/log/crm/postgres.log

# Error logs only
grep ERROR /var/log/crm/backend.log
```

### Database Maintenance

#### Backup Database

```bash
# One-time backup
pg_dump -U postgres crm | gzip > crm_backup_$(date +%Y%m%d_%H%M%S).sql.gz

# Full backup with data and schema
pg_dump -U postgres -Fc crm > crm_backup_$(date +%Y%m%d_%H%M%S).dump
```

#### Restore Database

```bash
# From SQL file
gunzip < crm_backup.sql.gz | psql -U postgres -d crm

# From dump file
pg_restore -U postgres -d crm crm_backup.dump
```

#### Vacuum and Analyze

```bash
# Optimize database
psql -U postgres -d crm -c "VACUUM ANALYZE;"

# Check table sizes
psql -U postgres -d crm -c "
  SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) 
  FROM pg_tables 
  ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;"
```

### Security Operations

#### Rotate JWT Secret

```bash
# 1. Generate new secret
NEW_SECRET=$(openssl rand -base64 32)
echo $NEW_SECRET

# 2. Update environment variable
# Edit .env
JWT_SECRET=$NEW_SECRET

# 3. Restart backend
docker-compose restart backend

# 4. Note: Existing tokens remain valid until expiration
# No immediate impact on users

# 5. Monitor JWT validation errors in logs
docker-compose logs -f backend | grep JWT
```

#### Reset Database Passwords

```bash
# 1. Update PostgreSQL password
psql -U postgres -d crm -c "ALTER USER postgres WITH PASSWORD 'new_password';"

# 2. Update .env
DB_PASSWORD=new_password

# 3. Restart backend
docker-compose restart backend
```

---

## Performance Tuning

### Database Performance

#### Check Slow Queries

```sql
-- Enable query logging
ALTER SYSTEM SET log_min_duration_statement = 1000; -- Log queries > 1 second
SELECT pg_reload_conf();

-- View slow query log
tail -f /var/log/postgresql/postgresql.log | grep duration
```

#### Optimize Queries

```sql
-- View table statistics
EXPLAIN ANALYZE SELECT * FROM entities WHERE tenant_id = 'abc-123';

-- Add indexes for slow queries
CREATE INDEX idx_entities_tenant_type ON entities(tenant_id, entity_type);

-- Check missing indexes
SELECT * FROM pg_stat_user_indexes ORDER BY idx_scan DESC;
```

#### Connection Pool Tuning

```
# .env configuration
DATABASE_POOL_MIN=5      # Minimum connections
DATABASE_POOL_MAX=20     # Maximum connections
```

### Backend Performance

#### Node.js Optimization

```bash
# Increase heap size
NODE_OPTIONS="--max-old-space-size=2048"

# Enable compression
NODE_OPTIONS="--compress"

# Profile performance
NODE_OPTIONS="--prof" npm run start:prod
# Process results with node --prof-process isolate-*.log
```

#### Rate Limiting Tuning

```
# Adjust throttle limits based on traffic
THROTTLE_LIMIT=100      # Requests per window
THROTTLE_TTL=60000      # Time window in ms (1 minute)
```

### Frontend Performance

#### Build Optimization

```bash
# Check bundle size
npm run build -- --analyze

# Results show:
# - Total bundle size
# - Breakdown by dependency
# - Opportunities to optimize
```

#### Serving Optimization

```nginx
# nginx compression
gzip on;
gzip_types text/plain text/css application/json application/javascript;
gzip_min_length 256;

# Browser caching
location ~* \.(js|css|png|jpg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

---

## Incident Response

### Incident Severity Levels

| Level | Impact | Response Time | Examples |
|-------|--------|----------------|----------|
| **CRITICAL** | Complete outage | < 5 min | All services down, data loss risk |
| **HIGH** | Significant degradation | < 15 min | API errors, slow response times |
| **MEDIUM** | Partial degradation | < 1 hour | Some features slow, some users affected |
| **LOW** | Minor issues | < 4 hours | Cosmetic issues, non-critical features |

### Response Checklist

#### Step 1: Assess Impact

```
1. [ ] Confirm service is down/degraded
2. [ ] Identify which users/features affected
3. [ ] Estimate financial impact
4. [ ] Determine incident severity level
```

#### Step 2: Immediate Mitigation

```bash
# Check service status
docker-compose ps
docker-compose logs -f backend

# Quick restart (if safe)
docker-compose restart backend

# Check database connectivity
docker-compose exec postgres pg_isready

# Monitor error rate
tail -f /var/log/crm.log | grep ERROR
```

#### Step 3: Investigation

```bash
# Check recent changes
git log --oneline -10

# Check recent errors
grep ERROR /var/log/crm/backend.log | head -20

# Check resource usage
docker stats

# Check database health
psql -U postgres -d crm -c "SELECT NOW();"
```

#### Step 4: Resolution

| Issue | Solution |
|-------|----------|
| Service crashed | Restart service, check logs for errors |
| Database connection lost | Verify PostgreSQL running, check credentials |
| Memory exhaustion | Restart service, increase heap size, check for leaks |
| High CPU | Check for infinite loops, optimize queries |
| Disk full | Clean up logs, old backups, increase disk |

#### Step 5: Communication

```
1. [ ] Notify stakeholders immediately
2. [ ] Provide status updates every 15 min
3. [ ] Post incident to status page
4. [ ] Send all-clear message when resolved
5. [ ] Schedule post-mortem for next day
```

### Emergency Procedures

#### Rollback to Previous Version

```bash
# Using git
git log --oneline
git checkout <commit-hash>
npm run build
docker-compose restart backend

# Using docker (if images saved)
docker-compose down
docker images | grep crm
docker run -d --name crm-backend crm-backend:v1.0.0
```

#### Emergency Database Recovery

```bash
# Restore from backup
psql -U postgres -d crm < /path/to/backup.sql

# If data is corrupted, use backup
pg_restore -U postgres -d crm /path/to/backup.dump
```

#### Disable Problematic Feature

```bash
# Temporarily disable feature
DB_FEATURE_WORKFLOWS_ENABLED=false npm run start:prod

# Or modify code to return error
return { error: 'Feature temporarily disabled for maintenance' };
```

---

## Scaling

### Horizontal Scaling (Multiple Instances)

#### Load Balancer Configuration

```nginx
upstream crm_backend {
    least_conn;
    server backend1:3000;
    server backend2:3000;
    server backend3:3000;
}

server {
    location /api {
        proxy_pass http://crm_backend;
    }
}
```

#### Docker Compose Scaling

```bash
# Scale backend to 3 instances
docker-compose up -d --scale backend=3
```

#### Kubernetes Scaling

```bash
# Auto-scale based on CPU
kubectl autoscale deployment crm-backend --min=2 --max=10 --cpu-percent=80 -n crm

# Or manually scale
kubectl scale deployment crm-backend --replicas=5 -n crm
```

### Vertical Scaling (Larger Instances)

```bash
# Increase Node.js heap size
NODE_OPTIONS="--max-old-space-size=4096"

# Increase database connections
DATABASE_POOL_MAX=50

# Increase nginx worker processes
worker_processes auto;
```

### Database Scaling

#### Read Replicas

```bash
# Create read replica
pg_basebackup -h primary.db.com -D /var/lib/postgresql/replica

# Configure streaming replication
# primary_conninfo = 'host=primary.db.com user=replication password=...'
```

#### Partitioning Large Tables

```sql
-- Create partitions by tenant for large tables
CREATE TABLE entities_2024_q1 PARTITION OF entities
    FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');
```

---

## Cost Optimization

### Resource Optimization

#### Identify Wasted Resources

```bash
# Check running but unused containers
docker-compose ps

# Check unused volumes
docker volume ls

# Check unused images
docker images | grep none

# Remove unused resources
docker system prune -a
```

#### Optimize Database

```bash
# Monitor active connections
SELECT count(*) FROM pg_stat_activity;

# Close idle connections
SELECT pg_terminate_backend(pid) FROM pg_stat_activity 
WHERE state = 'idle' AND query_start < now() - interval '1 hour';
```

### Infrastructure Optimization

| Optimization | Savings |
|--------------|---------|
| Use managed PostgreSQL | 30-50% |
| Enable auto-scaling | 20-40% |
| Compress logs | 60-80% |
| Use spot instances | 50-70% |
| Schedule non-production downtimes | 20-30% |

---

## Runbooks

### Runbook: Database is Slow

**Symptoms**: Response times > 1 second, high database CPU

```
1. Check active queries: SELECT * FROM pg_stat_activity WHERE state = 'active';
2. Kill long-running queries: SELECT pg_terminate_backend(pid) FROM ...;
3. Run VACUUM: VACUUM ANALYZE;
4. Check indexes: EXPLAIN ANALYZE SELECT ...;
5. Add missing indexes if needed
6. Monitor: tail -f /var/log/postgresql/postgresql.log
7. If persists: Restart PostgreSQL container
```

### Runbook: High Memory Usage

**Symptoms**: Backend memory usage > 90%

```
1. Check memory: docker stats
2. Check for leaks: npm profile
3. Restart backend: docker-compose restart backend
4. Monitor memory: watch -n 1 'docker stats --no-stream'
5. If persists: Increase NODE_OPTIONS --max-old-space-size
```

### Runbook: Authentication Failures

**Symptoms**: Many JWT validation errors in logs

```
1. Check logs: grep JWT /var/log/crm.log
2. Verify JWT_SECRET is set: echo $JWT_SECRET
3. Check client clocks are synced: date
4. Verify token expiration: jwt-decode <token>
5. If needed, clear sessions and restart auth service
```

---

## On-Call Resources

- **Slack Channel**: #crm-incidents
- **Alert Rules**: See Prometheus/Grafana config
- **Escalation**: DevOps Team → Backend Team → On-Call Manager
- **Page**: PagerDuty (see on-call schedule)

---

**Document Version**: 1.0  
**Last Updated**: April 19, 2026  
**Maintained By**: DevOps/SRE Team
