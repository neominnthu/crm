# 🚀 Docker Quick Reference

**Development & Testing - Quick Lookup**

---

## 30-Second Start

```bash
# 1. Start development (all services with hot reload)
./dev.sh start-bg

# 2. Access
# Frontend:   http://localhost:5173
# Backend:    http://localhost:3000/api
# Database:   localhost:5432 (postgres / password)

# 3. View logs
./dev.sh logs backend

# 4. Stop
./dev.sh stop
```

---

## Essential Commands

### Development (`./dev.sh`)

| Command | What It Does |
|---------|--------------|
| `./dev.sh start` | Start services, view logs (foreground) |
| `./dev.sh start-bg` | Start services in background |
| `./dev.sh stop` | Stop all services |
| `./dev.sh logs [service]` | View logs (backend/frontend/postgres) |
| `./dev.sh backend test` | Run backend npm test |
| `./dev.sh frontend test` | Run frontend npm test |
| `./dev.sh rebuild` | Rebuild Docker images |
| `./dev.sh clean` | Stop & delete all data ⚠️ |

### Testing (`./test.sh`)

| Command | What It Does |
|---------|--------------|
| `./test.sh all` | Run all tests (backend + frontend) |
| `./test.sh backend` | Run backend tests only |
| `./test.sh frontend` | Run frontend tests only |
| `./test.sh coverage` | Generate coverage reports |
| `./test.sh lint` | Run linting |
| `./test.sh build` | Build test images |

### Docker Compose (Direct)

```bash
# Development
docker-compose -f docker-compose.dev.yml up --build
docker-compose -f docker-compose.dev.yml down

# Testing
docker-compose -f docker-compose.test.yml run --rm backend-test npm test
docker-compose -f docker-compose.test.yml run --rm frontend-test npm test

# Production
docker-compose up -d
docker-compose down
```

---

## Environment Setup

### Development (`.env.dev`)
- ✅ Hot reload enabled
- ✅ Debug enabled
- ✅ PostgreSQL on 5432
- ✅ Frontend on 5173
- ✅ Backend on 3000

### Testing (`.env.test`)
- ✅ Isolated test database on 5433
- ✅ Backend tests automated
- ✅ Coverage enabled
- ✅ No hot reload

---

## Services & Ports

### Development
| Service | URL | Port |
|---------|-----|------|
| Frontend (Vite) | http://localhost:5173 | 5173 |
| Backend API | http://localhost:3000/api | 3000 |
| API Docs | http://localhost:3000/api | 3000 |
| PostgreSQL | localhost:5432 | 5432 |
| Node Debugger | localhost:9229 | 9229 |

### Testing
| Service | Port | Note |
|---------|------|------|
| Backend Test | 3001 | Isolated |
| Frontend Test | 5174 | Isolated |
| PostgreSQL Test | 5433 | Isolated |

---

## Database Access

```bash
# Development
./dev.sh db-shell

# Testing
./test.sh db-shell

# Or directly
docker-compose -f docker-compose.dev.yml exec postgres psql -U postgres -d crm_dev
```

---

## Common Issues

| Issue | Solution |
|-------|----------|
| Port in use | `lsof -i :5173` (macOS/Linux) |
| DB connection failed | `./dev.sh logs postgres` |
| Hot reload not working | `./dev.sh rebuild` |
| Tests timing out | Increase `TEST_TIMEOUT` in `.env.test` |
| Out of disk space | `docker system prune -a` |

---

## File Structure

```
crm/
├── docker-compose.yml          # Production
├── docker-compose.dev.yml      # Development (hot reload)
├── docker-compose.test.yml     # Testing (isolated)
├── .env.dev                    # Dev environment variables
├── .env.test                   # Test environment variables
├── dev.sh                       # Development manager script
├── test.sh                      # Testing manager script
├── backend/Dockerfile          # Multi-stage backend image
├── frontend/Dockerfile         # Multi-stage frontend image
└── DOCKER_SETUP_GUIDE.md       # Comprehensive guide
```

---

## Docker Images

### Development & Testing Images

```bash
# Build all
./dev.sh rebuild

# Build specific
docker-compose -f docker-compose.dev.yml build backend
docker-compose -f docker-compose.dev.yml build frontend

# View images
docker images | grep crm
```

### Image Sizes

- Backend:  ~500MB (dev), ~150MB (prod)
- Frontend: ~400MB (dev), ~50MB (prod with nginx)
- PostgreSQL: ~150MB

---

## Useful Shortcuts

### Backend Development

```bash
# Install new package
./dev.sh backend add <package>

# Run migrations
./dev.sh backend run migration:run

# Run specific test
./dev.sh backend test -- auth.spec

# Type checking
./dev.sh backend run build
```

### Frontend Development

```bash
# Install new package
./dev.sh frontend add <package>

# Run type check
./dev.sh frontend run build

# Build for production
./dev.sh frontend run build
```

---

## Health Checks

```bash
# Check all services
./dev.sh status

# Check backend health
curl http://localhost:3000/health

# Check frontend (should return HTML)
curl http://localhost:5173

# Check database
./dev.sh db-shell
# SELECT NOW();
```

---

## Memory & CPU

### Default Limits

- Backend:  1GB RAM, 1 CPU
- Frontend: 512MB RAM, 1 CPU
- PostgreSQL: 512MB RAM (but uses tmp for dev)

### Increase (if slow)

Edit `docker-compose.dev.yml`:
```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          memory: 2G
          cpus: '2'
```

---

## Clean Up

```bash
# Stop services
./dev.sh stop

# Remove volumes (delete data)
./dev.sh clean

# Prune Docker system
docker system prune -a

# Full reset
docker-compose -f docker-compose.dev.yml down -v
```

---

## Next Steps

1. ✅ Run: `./dev.sh start-bg`
2. ✅ Visit: http://localhost:5173
3. ✅ Test: `./test.sh all`
4. ✅ Code away! 🎉

For detailed info, see **DOCKER_SETUP_GUIDE.md**
