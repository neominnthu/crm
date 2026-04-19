# CRM Application - Quick Start Guide

## Prerequisites

- Node.js 18+ (with npm)
- PostgreSQL 12+ (optional, can use SQLite for development)

## Installation

```bash
# Install dependencies (monorepo)
npm install

# Or install per workspace
npm install --workspace=backend
npm install --workspace=frontend
```

## Environment Setup

Create `.env` file in the root directory (copy from `.env.example`):

```bash
# Backend
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=password
DB_DATABASE=crm
JWT_SECRET=your-secret-key-min-32-chars
OPENAI_API_KEY=sk-... (optional)

# Frontend
VITE_API_URL=http://localhost:3000
```

## Development

Run both backend and frontend concurrently:

```bash
npm run dev
```

Or run individually:

```bash
# Backend (NestJS)
npm run dev --workspace=backend
# Runs on http://localhost:3000

# Frontend (Vite + React)
npm run dev --workspace=frontend
# Runs on http://localhost:5173
```

## Build

```bash
npm run build

# Or individually
npm run build --workspace=backend
npm run build --workspace=frontend
```

## Linting

```bash
# Lint both workspaces
npm run lint --workspace=backend
npm run lint --workspace=frontend
```

## Testing

```bash
npm run test --workspace=backend
npm run test --workspace=frontend
```

## Production Deployment

### Using Docker Compose

```bash
docker-compose up -d
```

### Manual Deployment

1. Build the application:
```bash
npm run build
```

2. Start backend:
```bash
cd backend
npm run start:prod
```

3. Serve frontend with nginx or any static server:
```bash
# Copy dist folder to your web server
cp -r frontend/dist/* /var/www/html/
```

## Default Credentials

For development/testing:
- Email: admin@example.com
- Password: (set in database)

## Architecture

- **Backend**: NestJS + TypeORM + PostgreSQL/SQLite
- **Frontend**: React 18 + Vite + Material-UI
- **Features**: Multi-tenant CRM, Dynamic entities, Workflows, Audit logging, Row-level security

## API Documentation

OpenAPI/Swagger documentation available at:
- Backend: `http://localhost:3000/api-docs`
- OpenAPI YAML: `openapi.yaml`

## Troubleshooting

### Build fails
- Clear `node_modules` and `dist` folders
- Run `npm install` again
- Check Node.js version: `node --version`

### Database connection fails
- Ensure PostgreSQL is running
- Check database credentials in `.env`
- For SQLite development, no setup needed (uses in-memory)

### Frontend won't load
- Check backend is running on port 3000
- Verify `VITE_API_URL` is set correctly
- Clear browser cache

## Support

For more detailed documentation, see:
- `README.md` - Full documentation
- `DEPLOYMENT.md` - Production deployment guide
- `openapi.yaml` - API specification
