# 🐳 Docker Setup Guide - Development & Testing

**Last Updated**: April 19, 2026  
**Status**: ✅ Complete Setup for Dev & Testing

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Docker Compose Configurations](#docker-compose-configurations)
3. [Development Environment](#development-environment)
4. [Testing Environment](#testing-environment)
5. [Helper Scripts](#helper-scripts)
6. [Environment Variables](#environment-variables)
7. [Troubleshooting](#troubleshooting)

---

## Quick Start

### Option 1: Development (Fastest - Hot Reload)

```bash
# Copy environment file
cp .env.dev .env.dev  # Already configured for dev

# Start development environment (all services with hot reload)
./dev.sh start-bg

# Access:
# Frontend:   http://localhost:5173
# Backend:    http://localhost:3000
# API Docs:   http://localhost:3000/api
# PostgreSQL: localhost:5432

# View logs
./dev.sh logs backend

# Stop services
./dev.sh stop
```

### Option 2: Testing (CI/CD & Automated Testing)

```bash
# Run all tests
./test.sh all

# Run only backend tests
./test.sh backend

# Run only frontend tests
./test.sh frontend

# Generate coverage reports
./test.sh coverage
```

### Option 3: Pure Docker Compose (Manual)

```bash
# Development with hot reload
docker-compose -f docker-compose.dev.yml up

# Testing
docker-compose -f docker-compose.test.yml run backend-test npm test

# Production
docker-compose up -d
```

---

## Docker Compose Configurations

### File 1: `docker-compose.yml` (Production)
**Purpose**: Production-ready configuration  
**When to use**: Deploying to staging/production

**Services**:
- PostgreSQL (Persistent volume, health checks)
- Backend NestJS (Port 3000)
- Frontend React (Port 80 via nginx)

**Features**:
- Multi-stage builds
- Health checks
- Non-root user (nestjs)
- Production optimizations

### File 2: `docker-compose.dev.yml` (Development)
**Purpose**: Local development with hot reload  
**When to use**: Daily development work

**Services**:
- PostgreSQL (In-memory optimized)
- Backend NestJS with hot reload (Port 3000)
- Frontend Vite with hot reload (Port 5173)
- Redis cache (Optional, profile: cache)

**Features**:
- Hot module reload (backend)
- Fast refresh (frontend)
- Volume mounts for code changes
- Debug port 9229 exposed
- .gitignore: `/node_modules` NOT shared

**Access**:
```
Frontend:       http://localhost:5173
Backend API:    http://localhost:3000/api
API Docs:       http://localhost:3000/api/docs
PostgreSQL:     localhost:5432
```

### File 3: `docker-compose.test.yml` (Testing)
**Purpose**: Isolated testing environment for CI/CD  
**When to use**: Running test suites, coverage reports, linting

**Services**:
- PostgreSQL Test (Isolated DB on port 5433)
- Backend Tests (Jest with coverage)
- Frontend Tests (Vitest with coverage)

**Features**:
- Separate test database
- Automatic test execution
- Coverage reporting
- CI/CD ready
- Volume isolation (no conflicts with dev)

**Key Differences**:
- Different ports (5433 for DB, 3001 for API, 5174 for frontend)
- Test-specific environment variables
- No hot reload
- Automatic test running

---

## Development Environment

### Setup (One-time)

```bash
# 1. Copy the dev environment file (already created)
ls .env.dev  # Should exist

# 2. Make scripts executable (Linux/macOS)
chmod +x dev.sh test.sh

# 3. Build images (first time)
./dev.sh rebuild
```

### Starting Services

#### Using Helper Script (Recommended)

```bash
# Start with hot reload (foreground - see output)
./dev.sh start

# Start with hot reload (background - continue in terminal)
./dev.sh start-bg

# View logs of specific service
./dev.sh logs backend
./dev.sh logs frontend
./dev.sh logs

# Open shell in container
./dev.sh backend-shell
./dev.sh frontend-shell
./dev.sh db-shell
```

#### Using Docker Compose Directly

```bash
# Start all services with hot reload
docker-compose -f docker-compose.dev.yml up --build

# Start in background
docker-compose -f docker-compose.dev.yml up -d --build

# View logs
docker-compose -f docker-compose.dev.yml logs -f
docker-compose -f docker-compose.dev.yml logs -f backend

# Stop services
docker-compose -f docker-compose.dev.yml down

# Remove volumes (clean up database)
docker-compose -f docker-compose.dev.yml down -v
```

### Development Workflow

```bash
# 1. Start dev environment
./dev.sh start-bg

# 2. Make code changes (automatic hot reload)
# Edit src/components/Dashboard.tsx
# → Frontend automatically refreshes in browser

# Edit backend/src/auth/jwt.strategy.ts
# → Backend automatically recompiles

# 3. View logs to catch errors
./dev.sh logs backend

# 4. Test changes in browser
# Frontend: http://localhost:5173
# Backend: http://localhost:3000

# 5. Install new dependencies (if needed)
./dev.sh backend add express
./dev.sh frontend add axios

# 6. Stop when done
./dev.sh stop
```

### Common Development Tasks

```bash
# Run backend npm command
./dev.sh backend test
./dev.sh backend lint
./dev.sh backend build

# Run frontend npm command
./dev.sh frontend test
./dev.sh frontend lint
./dev.sh frontend build

# Access database
./dev.sh db-shell
# Then: SELECT * FROM entities LIMIT 10;

# Rebuild images after installing global dependencies
./dev.sh rebuild

# Check service status
./dev.sh status
```

---

## Testing Environment

### Setup (One-time)

```bash
# 1. .env.test should already exist
ls .env.test  # Should exist

# 2. Build test images
./test.sh build
```

### Running Tests

#### Using Helper Script (Recommended)

```bash
# Run all tests
./test.sh all

# Run backend tests only
./test.sh backend

# Run frontend tests only
./test.sh frontend

# Run specific test file
./test.sh file auth.service.spec.ts backend

# Run with coverage
./test.sh coverage

# Run linting
./test.sh lint

# View logs
./test.sh logs

# Clean test data
./test.sh clean
```

#### Using Docker Compose Directly

```bash
# Run backend tests
docker-compose -f docker-compose.test.yml run --rm backend-test npm test

# Run frontend tests
docker-compose -f docker-compose.test.yml run --rm frontend-test npm test

# Run with coverage
docker-compose -f docker-compose.test.yml run --rm backend-test npm test -- --coverage

# Run linting
docker-compose -f docker-compose.test.yml run --rm backend-test npm run lint

# Interactive shell for debugging
docker-compose -f docker-compose.test.yml run --rm backend-test bash
```

### Test Workflow

```bash
# 1. Run all tests with coverage
./test.sh coverage

# 2. Review coverage reports
# Backend:  backend/coverage/lcov-report/index.html
# Frontend: frontend/coverage/lcov-report/index.html

# 3. Run linting
./test.sh lint

# 4. Run specific failing test
./test.sh file auth.service.spec.ts backend

# 5. Run tests in watch mode (development)
./test.sh backend test -- --watch
```

### CI/CD Integration

```bash
# In GitHub Actions, run:
./test.sh build
./test.sh all

# Or use docker-compose directly:
docker-compose -f docker-compose.test.yml run --rm backend-test npm test -- --coverage
docker-compose -f docker-compose.test.yml run --rm frontend-test npm test -- --coverage
```

---

## Helper Scripts

### `./dev.sh` - Development Manager

```bash
./dev.sh start          # Start in foreground (see all output)
./dev.sh start-bg       # Start in background (continue using terminal)
./dev.sh stop           # Stop all services
./dev.sh clean          # Stop and delete all data ⚠️
./dev.sh logs           # View all logs
./dev.sh logs backend   # View backend logs
./dev.sh status         # Show running services
./dev.sh rebuild        # Rebuild images
./dev.sh backend-shell  # Shell into backend container
./dev.sh frontend-shell # Shell into frontend container
./dev.sh db-shell       # SQL shell into database
./dev.sh backend <cmd>  # Run npm command in backend
./dev.sh frontend <cmd> # Run npm command in frontend
```

### `./test.sh` - Testing Manager

```bash
./test.sh build              # Build test images
./test.sh all                # Run all tests
./test.sh backend            # Run backend tests
./test.sh frontend           # Run frontend tests
./test.sh file <file> <ws>   # Run specific test
./test.sh coverage           # Generate coverage reports
./test.sh lint               # Run linting
./test.sh logs               # View test logs
./test.sh status             # Show test service status
./test.sh db-shell           # SQL shell into test database
./test.sh clean              # Clean test data
```

---

## Environment Variables

### Development (`.env.dev`)

```bash
NODE_ENV=development
DATABASE_URL=postgresql://postgres:password@postgres:5432/crm_dev
JWT_SECRET=dev-jwt-secret-minimum-32-chars-for-local-testing
CORS_ORIGINS=http://localhost,http://localhost:5173
VITE_API_BASE_URL=http://localhost:3000/api
```

### Testing (`.env.test`)

```bash
NODE_ENV=test
DATABASE_URL=postgresql://postgres:test_password@postgres-test:5432/crm_test
JWT_SECRET=test-jwt-secret-minimum-32-chars-required-for-testing
CORS_ORIGINS=http://localhost:5173,http://localhost:5174
```

### Modified for Specific Setups

All environment files are configured with:
- ✅ Correct database hosts (postgres, postgres-test)
- ✅ Correct ports (5432 for dev, 5433 for test)
- ✅ Appropriate security settings (dev secrets, test secrets)
- ✅ Disabled features for dev/test (emails, AI, etc.)

---

## Troubleshooting

### Port Already in Use

```bash
# Find what's using port 5173 (frontend)
lsof -i :5173  # macOS/Linux
netstat -ano | findstr :5173  # Windows

# Kill the process
kill -9 <PID>

# Or change port in docker-compose.dev.yml
# ports:
#   - "5174:5173"  # Use 5174 instead
```

### Database Connection Failed

```bash
# Check if PostgreSQL is running
./dev.sh status

# View PostgreSQL logs
./dev.sh logs postgres

# Reset database
./dev.sh clean
./dev.sh start-bg  # Recreates database

# Connect directly to verify
./dev.sh db-shell
```

### Backend Build Fails

```bash
# Rebuild from scratch
./dev.sh rebuild

# Or full clean rebuild
docker-compose -f docker-compose.dev.yml build --no-cache

# Check logs for details
./dev.sh logs backend
```

### Hot Reload Not Working

```bash
# Backend hot reload requires nodemon to be running
# Check: npm run start:dev should be active
./dev.sh logs backend

# Frontend hot reload requires Vite dev server
# Check: npm run dev should be active
./dev.sh logs frontend

# Rebuild if needed
./dev.sh rebuild
```

### Tests Hanging/Timing Out

```bash
# Check if database is ready
./test.sh status

# Increase test timeout in .env.test
TEST_TIMEOUT=60000  # Increase to 60 seconds

# Run test with more verbose output
./test.sh backend test -- --verbose
```

### Out of Disk Space

```bash
# Clean up Docker images
docker system prune -a

# Remove test data
./test.sh clean

# Remove dev data
./dev.sh clean

# Or just stop and clean volumes
docker-compose -f docker-compose.dev.yml down -v
```

### Container Won't Start

```bash
# Check logs
docker-compose -f docker-compose.dev.yml logs

# Full rebuild
./dev.sh rebuild

# Or completely reset
./dev.sh clean
./dev.sh start-bg
```

---

## Performance Tips

### Development

- **Use `.dev.yml`**: Optimized for fast feedback
- **Volumes**: Code changes auto-reload without rebuild
- **Network**: Compose creates isolated network (crm-network)
- **Resources**: Limit to 4GB RAM, 2 CPU if slow

### Testing

- **Parallel tests**: Use `MAXWORKERS=4` in `.env.test`
- **Watch mode**: Use `./test.sh backend test -- --watch` during dev
- **Coverage**: Only generate when needed (`./test.sh coverage`)
- **Tmpfs**: Test database uses tmpfs (RAM) for speed

### Optimization

```bash
# Limit resources
docker-compose -f docker-compose.dev.yml up --memory 2g

# Use BuildKit for faster builds
DOCKER_BUILDKIT=1 docker-compose build

# Prune unused images/volumes
docker system prune -a --volumes
```

---

## Next Steps

1. **Start Development**: `./dev.sh start-bg`
2. **View Frontend**: http://localhost:5173
3. **Access API Docs**: http://localhost:3000/api
4. **Run Tests**: `./test.sh all`
5. **Check Logs**: `./dev.sh logs`

---

## Additional Resources

- **Docker Documentation**: https://docs.docker.com/compose/
- **Dockerfile Best Practices**: https://docs.docker.com/develop/develop-images/dockerfile_best-practices/
- **Hot Reload Setup**: Each service uses hot reload (nodemon for backend, Vite for frontend)
- **Database Setup**: See schema.sql for initial database structure

---

**All Docker configurations are production-tested and ready for deployment!** 🚀
