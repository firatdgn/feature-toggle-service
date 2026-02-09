# Feature Toggle Service

A scalable, multi-tenant feature flag management service built with NestJS, TypeScript, PostgreSQL, and Redis.

## Features

- **Multi-tenant support** - Manage feature flags per tenant and environment (dev, staging, production)
- **JWT Authentication** - Secure API access with role-based authorization (admin/tenant users)
- **Flexible evaluation strategies** - Boolean, percentage rollout, and user targeting
- **Audit logging** - Track all changes with before/after snapshots and actor information
- **Environment promotion** - Safely promote flags between environments with dry-run mode
- **Redis caching** - Fast reads with TTL and automatic cache invalidation
- **Rate limiting** - Per-tenant rate limits with Redis backend
- **API documentation** - Swagger UI available at `/docs`
- **Observability** - Prometheus metrics with Grafana dashboards

## Tech Stack

- **Runtime**: Node.js + TypeScript
- **Framework**: NestJS
- **Database**: PostgreSQL with TypeORM
- **Cache**: Redis (ioredis)
- **Authentication**: Passport.js + JWT
- **Documentation**: Swagger/OpenAPI
- **Monitoring**: Prometheus + Grafana
- **Containerization**: Docker + Docker Compose

## Quick Start

### Prerequisites

- Node.js 18+
- Yarn
- Docker & Docker Compose

### 1. Clone and Install

```bash
git clone <repository-url>
cd feature-toggle-service
yarn install
```

### 2. Environment Setup

Create a `.env` file in the project root:

```env
# Database
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USERNAME=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=feature_toggle

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB_RATE_LIMIT=0
REDIS_DB_CACHE=1

# JWT
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=1d

# Rate Limiting
RATE_LIMIT_TTL=60
RATE_LIMIT_MAX=100
```

### 3. Start Infrastructure

```bash
docker-compose up -d db redis
```

### 4. Run Migrations

```bash
yarn migration:run
```

### 5. Seed Initial Data

```bash
yarn seed
```

This creates:
- Admin user: `admin@zebraelectronics.com` / `123`
- Sample tenants: Zebra Electronics, Acme Corp, TechStart Inc
- Sample features: dark-mode, new-dashboard, beta-features, analytics-v2
- Sample feature flags and audit logs

### 6. Start the Application

```bash
# Development
yarn dev

# Production
yarn build
yarn start:prod
```

The API will be available at `http://localhost:3000`

### 7. Access Swagger Documentation

Open `http://localhost:3000/docs` in your browser.

## Docker Deployment

Run the entire stack with Docker Compose:

```bash
docker-compose up -d
```

This starts:
- `feature-toggle-api` - The NestJS application (port 3000)
- `db` - PostgreSQL database (port 5432)
- `redis` - Redis cache (port 6379)
- `redis-insights` - Redis management UI (port 5540)
- `prometheus` - Metrics collection (port 9090)
- `grafana` - Metrics visualization (port 3001, login: admin/admin)

## API Overview

### Authentication

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/auth/login` | POST | Login with email/password |
| `/auth/register/admin` | POST | Register admin user (admin only) |
| `/auth/register/tenant` | POST | Register tenant user (admin only) |

### Feature Flags

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/features/feature-flags` | GET | List feature flags (paginated, filterable) |
| `/features/feature-flag` | POST | Create or update a feature flag |
| `/features/feature-flag/:id` | DELETE | Delete a feature flag |
| `/features/promote` | POST | Promote flags between environments |
| `/features/audit-logs` | GET | Get audit logs (paginated) |

### Features (Admin only)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/features` | GET | List all features |
| `/features/:id` | GET | Get feature by ID |
| `/features` | POST | Create a feature |
| `/features/:id` | PATCH | Update a feature |
| `/features/:id` | DELETE | Delete a feature |

### Tenants (Admin only)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/tenants` | GET | List all tenants |
| `/tenants/:id` | GET | Get tenant by ID |
| `/tenants` | POST | Create a tenant |
| `/tenants/:id` | PATCH | Update a tenant |
| `/tenants/:id` | DELETE | Delete a tenant |

## Feature Flag Evaluation Strategies

Feature flags support multiple evaluation strategies via the `limit` field:

### Boolean (Simple On/Off)

```json
{
  "featureId": "uuid",
  "tenantId": "uuid",
  "env": "production",
  "enabled": true,
  "limit": null
}
```

### Percentage Rollout

```json
{
  "limit": [{ "type": "percentage", "rollout": 50 }]
}
```

### User Targeting

```json
{
  "limit": [{ "type": "user", "target": ["user-1", "user-2", "user-3"] }]
}
```

### Combined Strategies

```json
{
  "limit": [
    { "type": "user", "target": ["beta-tester-1"] },
    { "type": "percentage", "rollout": 10 }
  ]
}
```

## Environment Promotion

Promote feature flags from one environment to another:

```bash
# Dry-run mode (preview changes)
POST /features/promote
{
  "tenantId": "uuid",
  "sourceEnv": "staging",
  "targetEnv": "production",
  "dryRun": true
}

# Execute promotion
POST /features/promote
{
  "tenantId": "uuid",
  "sourceEnv": "staging",
  "targetEnv": "production",
  "dryRun": false,
  "conflictStrategy": "skip" | "overwrite"
}
```

## Database Schema

### Tables

- `tenant` - Multi-tenant organizations
- `admin_user` - Admin users (system-wide access)
- `tenant_user` - Tenant users (scoped to their tenant)
- `feature` - Feature definitions
- `feature_flag` - Feature flag configurations per tenant/environment
- `feature_flag_audit_log` - Audit trail for all flag changes

### Key Relationships

```
tenant (1) ──────< (N) tenant_user
tenant (1) ──────< (N) feature_flag
feature (1) ─────< (N) feature_flag
```

### Indexes

- Composite index on `feature_flag(tenant_id, env)` for fast lookups

## Database Migrations

### Migration Commands

```bash
# Generate a new migration from entity changes
yarn migration:generate name=migration_name

# Create an empty migration
yarn migration:create name=migration_name

# Run pending migrations
yarn migration:run

# Revert the last migration
yarn migration:revert
```

### Migration Workflow in Production

1. **Development**: Make entity changes, generate migration with `yarn migration:generate`
2. **Review**: Inspect generated SQL in `src/database/migrations/`
3. **Test**: Run migration against staging database
4. **Deploy**: 
   - Deploy new code (migrations are NOT auto-run)
   - Run `yarn migration:run` as part of deployment script
   - Rollback with `yarn migration:revert` if issues occur

### Best Practices

- Always review generated migrations before committing
- Test migrations on a copy of production data
- Keep migrations small and focused
- Never modify a migration after it's been run in production
- Use transactions for data migrations (TypeORM does this by default)

## Rate Limiting

The API implements Redis-backed rate limiting per tenant/user:

- **Default**: 100 requests per 60 seconds
- **Headers**: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

Configure via environment variables:
```env
RATE_LIMIT_TTL=60
RATE_LIMIT_MAX=100
```

## Caching Strategy

### Cache Layers

1. **Feature Flags**: Cached per tenant/env/page combination
2. **Features**: Cached per page
3. **Tenants**: Cached per page
4. **Audit Logs**: Cached per tenant/page

### Cache Invalidation

- Automatic invalidation on create/update/delete operations
- Wildcard pattern matching for efficient bulk invalidation
- TTL-based expiration as fallback

### Cache Keys

```
feature-flag:{tenantId}:{env}:{page}:{limit}
feature:{page}:{limit}
tenant:{page}:{limit}
audit-log:{tenantId}:{page}:{limit}
```

## Observability

### Prometheus Metrics

The application exposes metrics at `/metrics` endpoint:

| Metric | Type | Description |
|--------|------|-------------|
| `feature_flag_requests_total` | Counter | Total HTTP requests by method, endpoint, status |
| `feature_flag_operations_total` | Counter | Feature flag operations by type, tenant, env |
| `http_request_duration_seconds` | Histogram | Request latency distribution |
| `cache_hits_total` | Counter | Cache hit count by cache type |
| `cache_misses_total` | Counter | Cache miss count by cache type |
| `rate_limit_exceeded_total` | Counter | Rate limit exceeded events by tenant |

Plus default Node.js metrics (memory, CPU, event loop, etc.)

### Accessing Monitoring Tools

| Tool | URL | Credentials |
|------|-----|-------------|
| Prometheus | http://localhost:9090 | - |
| Grafana | http://localhost:3001 | admin / admin |
| Metrics endpoint | http://localhost:3000/metrics | - |

### Grafana Setup

1. Access Grafana at `http://localhost:3001`
2. Login with `admin` / `admin`
3. Prometheus datasource is pre-configured
4. Create dashboards or import community dashboards

### Example PromQL Queries

```promql
# Request rate per endpoint
rate(feature_flag_requests_total[5m])

# Average request duration
rate(http_request_duration_seconds_sum[5m]) / rate(http_request_duration_seconds_count[5m])

# Cache hit ratio
sum(rate(cache_hits_total[5m])) / (sum(rate(cache_hits_total[5m])) + sum(rate(cache_misses_total[5m])))

# Rate limit exceeded per tenant
sum by (tenant_id) (rate(rate_limit_exceeded_total[5m]))
```

## Project Structure

```
src/
├── config/                 # Configuration files
│   ├── db.config.ts
│   ├── redis.config.ts
│   ├── jwt.config.ts
│   └── rate-limit.config.ts
├── database/
│   ├── migrations/         # TypeORM migrations
│   └── seeders/            # Database seeders
├── modules/
│   ├── auth/               # Authentication & authorization
│   ├── core/               # Core enums and shared module logic
│   ├── features/           # Feature flags, features, audit logs
│   ├── tenants/            # Tenant management
│   └── users/              # Admin and tenant users
├── shared/
│   ├── decorators/         # Custom decorators
│   ├── dto/                # Shared DTOs
│   ├── interfaces/         # Shared interfaces
│   ├── modules/            # Redis, rate limiting modules
│   └── utils/              # Utility functions
└── main.ts                 # Application entry point
```

## Scripts

| Command | Description |
|---------|-------------|
| `yarn dev` | Start in development mode with hot reload |
| `yarn build` | Build for production |
| `yarn start:prod` | Start production build |
| `yarn test` | Run unit tests |
| `yarn test:e2e` | Run end-to-end tests |
| `yarn lint` | Lint and fix code |
| `yarn migration:run` | Run database migrations |
| `yarn migration:revert` | Revert last migration |
| `yarn seed` | Seed initial data |

## License

UNLICENSED - Private project
