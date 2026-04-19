# 🚀 CRM System - Production Ready

A comprehensive, **secure, and production-grade** Customer Relationship Management system built with NestJS backend, React frontend, and PostgreSQL database.

**Status**: ✅ **PRODUCTION READY** | All security fixes applied | Ready for deployment

## ✨ Key Features

- **🔒 Multi-tenant Architecture**: Secure tenant isolation with PostgreSQL Row-Level Security policies
- **⚙️ Dynamic Entity System**: Configurable entities and relationships with validation
- **🔄 Workflow Automation**: Trigger-based business process automation with error handling
- **📋 Audit Trail**: Complete change tracking and compliance logging
- **🛡️ RBAC Security**: Role-based access control with granular permissions
- **🤖 AI Integration**: OpenAI-powered features for insights and summarization
- **📧 Email Integration**: Automated email workflows with template engine
- **📚 RESTful API**: Well-documented OpenAPI specification with rate limiting
- **🔐 Enterprise Security**: SSRF protection, SQL injection prevention, CORS validation, JWT security

## Tech Stack

- **Backend**: NestJS 10.0, TypeORM, PostgreSQL with RLS, JWT/Passport, NestJS Throttler
- **Frontend**: React 18+, TypeScript, Vite, Material-UI
- **Database**: PostgreSQL 14+ with Row-Level Security policies
- **Deployment**: Docker, Docker Compose, Kubernetes manifests
- **Testing**: Jest, Supertest
- **Security**: CORS validation, SSRF protection, SQL injection prevention, Rate limiting

---

## 🔐 Security Status

✅ **All 15 Critical & High-Severity Security Issues Fixed**

| Category | Status | Details |
|----------|--------|---------|
| **SSRF Protection** | ✅ FIXED | Webhook URL validation with private IP blocklist |
| **SQL Injection** | ✅ FIXED | Parameterized JSONB queries with key validation |
| **RLS Enforcement** | ✅ FIXED | Row-Level Security policies verified at startup |
| **JWT Security** | ✅ FIXED | JWT_SECRET validation enforced (min 32 chars) |
| **Tenant Isolation** | ✅ FIXED | Strict JWT-based multi-tenant access control |
| **CORS** | ✅ FIXED | Whitelist-based origin validation |
| **Rate Limiting** | ✅ FIXED | Per-endpoint throttling (50-100 req/min) |
| **Request Limits** | ✅ FIXED | 10KB body size limit to prevent DoS |
| **Workflow Safety** | ✅ FIXED | Recursion depth limit & queue race condition fix |
| **Email Templates** | ✅ FIXED | Template engine with variable/conditional support |

**See [SECURITY_FIXES_REPORT.md](SECURITY_FIXES_REPORT.md) for detailed fixes.**

---

## 📚 Documentation

### For Developers
- **[QUICK_START.md](QUICK_START.md)**: Get running in 2 minutes
- **README.md** (this file): Overview and features
- **[DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md)**: Implementation progress

### For DevOps/Operations
- **[DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)**: Comprehensive deployment instructions
- **[OPERATIONS_GUIDE.md](OPERATIONS_GUIDE.md)**: Day-to-day operations, monitoring, incident response
- **[PRE_DEPLOYMENT_CHECKLIST.md](PRE_DEPLOYMENT_CHECKLIST.md)**: Pre-production verification

### For Security/Compliance
- **[SECURITY_FIXES_REPORT.md](SECURITY_FIXES_REPORT.md)**: All vulnerabilities and fixes
- **[PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md)**: Final production readiness

### API Documentation
- **[openapi.yaml](openapi.yaml)**: Full OpenAPI specification
- **Swagger UI**: Visit `http://localhost:3000/api` when backend is running

---

### Prerequisites
- Docker Desktop / Docker Engine 20.10+
- Docker Compose 2.0+

### Getting Started

```bash
# 1. Clone repository
git clone https://github.com/neominnthu/crm.git
cd crm

# 2. Start everything
docker-compose up -d

# 3. Open browser
open http://localhost                # Frontend
open http://localhost:3000/api      # API documentation
```

✅ **System is running!** Create an account and start using CRM.

---

## 💻 Development Setup

### Option 1: Docker (Recommended for most developers)

```bash
git clone https://github.com/neominnthu/crm.git
cd crm
docker-compose up -d

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Access at:
# Frontend: http://localhost
# Backend: http://localhost:3000/api
# PostgreSQL: localhost:5432
```

### Option 2: Local Node.js Development (Better IDE integration)

**Requirements**: Node.js 18+, PostgreSQL 14+

```bash
git clone https://github.com/neominnthu/crm.git
cd crm

# Terminal 1: Backend
cd backend
cp .env.example .env
npm install
npm run start:dev    # http://localhost:3000

# Terminal 2: Frontend  
cd frontend
cp .env.example .env
npm install
npm run dev          # http://localhost:5173

# Terminal 3: PostgreSQL (if not running)
docker run --name crm-db -e POSTGRES_PASSWORD=password -p 5432:5432 postgres:15
```

### Option 3: Manual Server Deployment

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for step-by-step production deployment instructions.

---

## 🚀 Production Deployment

**Status**: ✅ PRODUCTION READY

See **[DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)** for complete deployment instructions.

### Quick Start (Production)

```bash
# Set up environment
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# Edit .env files with your production values:
# - JWT_SECRET: Generate with: openssl rand -base64 32
# - CORS_ORIGINS: https://yourdomain.com
# - DATABASE_URL: postgresql://user:pass@host:5432/crm
# - VITE_API_BASE_URL: https://api.yourdomain.com

# Deploy with Docker
docker-compose -f docker-compose.yml up -d

# Or deploy to Kubernetes
kubectl apply -f k8s/production/
```

### Pre-Deployment Checklist

✅ [PRE_DEPLOYMENT_CHECKLIST.md](PRE_DEPLOYMENT_CHECKLIST.md) - Complete verification list
✅ [SECURITY_FIXES_REPORT.md](SECURITY_FIXES_REPORT.md) - All fixes documented
✅ [OPERATIONS_GUIDE.md](OPERATIONS_GUIDE.md) - Day-to-day operations

---

## 📖 Getting Started

## 🧪 Testing & Quality

### Running Tests

```bash
# Backend unit tests
cd backend
npm test

# Backend with coverage
npm test -- --coverage

# Frontend tests
cd frontend
npm test

# Integration tests
cd backend
npm run test:e2e
```

### Linting & Code Quality

```bash
# Lint both projects
npm run lint --workspace=backend
npm run lint --workspace=frontend

# Fix linting issues
npm run lint:fix --workspace=backend
```

### API Documentation

The API is fully documented using OpenAPI 3.0 specification:

- **Swagger UI**: http://localhost:3000/api (when backend running)
- **OpenAPI Spec**: [openapi.yaml](openapi.yaml)
- **Postman Collection**: See [postman-collection.json](postman-collection.json) (if available)

### Database Migrations

```bash
cd backend
npm run migration:generate -- --name=YourMigrationName
npm run migration:run
```

---

## 📊 Architecture

## Project Structure

```
crm/
├── backend/                         # NestJS API Server
│   ├── src/
│   │   ├── auth/                   # JWT authentication & RBAC
│   │   ├── controllers/            # REST endpoint handlers
│   │   ├── services/               # Business logic
│   │   ├── entities/               # Database models
│   │   ├── dtos/                   # Request/response DTOs
│   │   ├── workflows/              # Automation engine
│   │   ├── audit/                  # Audit trail & compliance
│   │   ├── security/               # RLS, JWT strategy
│   │   ├── ai/                     # AI service integrations
│   │   ├── email/                  # Email service & templates
│   │   └── app.module.ts           # Main application module
│   ├── test/                        # Test suite
│   ├── .env.example                 # Environment template
│   ├── Dockerfile                   # Container image
│   └── package.json
│
├── frontend/                        # React SPA
│   ├── src/
│   │   ├── components/             # React components
│   │   ├── contexts/               # React contexts
│   │   ├── hooks/                  # Custom hooks
│   │   ├── pages/                  # Page components
│   │   ├── services/               # API services
│   │   ├── types/                  # TypeScript types
│   │   ├── utils/                  # Utilities
│   │   └── App.tsx                 # Main app component
│   ├── .env.example                 # Environment template
│   ├── Dockerfile                   # Container image
│   └── package.json
│
├── k8s/                            # Kubernetes manifests
│   ├── production/                 # Production deployments
│   ├── staging/                    # Staging deployments
│   └── monitoring/                 # Monitoring stacks
│
├── DEPLOYMENT_GUIDE.md             # How to deploy
├── OPERATIONS_GUIDE.md             # Day-to-day operations
├── PRE_DEPLOYMENT_CHECKLIST.md     # Pre-production verification
├── SECURITY_FIXES_REPORT.md        # Security vulnerabilities fixed
├── PRODUCTION_CHECKLIST.md         # Final readiness check
├── openapi.yaml                    # API specification
├── schema.sql                      # Database schema
├── docker-compose.yml              # Local development
└── README.md                        # This file
```

---

## 🔗 Useful Links

### Documentation
- **Development**: See [QUICK_START.md](QUICK_START.md)
- **Deployment**: See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
- **Operations**: See [OPERATIONS_GUIDE.md](OPERATIONS_GUIDE.md)
- **Security**: See [SECURITY_FIXES_REPORT.md](SECURITY_FIXES_REPORT.md)

### APIs & Specs
- **OpenAPI Spec**: [openapi.yaml](openapi.yaml)
- **Database Schema**: [schema.sql](schema.sql)

### Configuration
- **Backend Env**: [backend/.env.example](backend/.env.example)
- **Frontend Env**: [frontend/.env.example](frontend/.env.example)

### CI/CD
- **GitHub Actions**: [.github/workflows/](.github/workflows/)
- **Docker Compose**: [docker-compose.yml](docker-compose.yml)

---

## 💬 Support & Contributing

### Issues & Bug Reports

Found a bug or security issue? Report it on GitHub:
- **Bugs**: [GitHub Issues](https://github.com/neominnthu/crm/issues)
- **Security**: Please email security@yourdomain.com (do not post publicly)

### Contributing

We welcome contributions! Please:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes and add tests
4. Lint and test: `npm test && npm run lint`
5. Commit with clear messages
6. Push to your fork
7. Submit a Pull Request

### Development Workflow

```bash
# 1. Create feature branch
git checkout -b feature/your-feature

# 2. Make changes and test
npm test --workspace=backend
npm test --workspace=frontend

# 3. Lint
npm run lint --workspace=backend --fix

# 4. Commit and push
git add .
git commit -m "feat: add amazing feature"
git push origin feature/your-feature

# 5. Create Pull Request on GitHub
```

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🎉 Acknowledgments

Built with:
- [NestJS](https://nestjs.com/) - Progressive Node.js framework
- [React](https://react.dev/) - UI library
- [PostgreSQL](https://www.postgresql.org/) - Database
- [TypeORM](https://typeorm.io/) - ORM
- [Material-UI](https://mui.com/) - Component library

---

**Last Updated**: April 19, 2026  
**Status**: ✅ Production Ready  
**Security**: ✅ All critical vulnerabilities fixed  
**Documentation**: ✅ Complete

For the latest updates, visit: https://github.com/neominnthu/crm