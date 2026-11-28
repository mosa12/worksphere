# WorkSphere — Multi-Tenant Project Management SaaS

WorkSphere is a multi-tenant SaaS platform used by multiple organizations to plan projects, assign work, collaborate, automate workflows, track delivery, and analyze team performance. Each organization sees only its own users, projects, tasks, files, and reports.

## Architecture

```mermaid
graph TB
    Browser[Browser / Next.js App]
    API[Express API :4000]
    Analytics[FastAPI Analytics :8000]
    Worker[BullMQ Worker]
    PG[(PostgreSQL)]
    Redis[(Redis)]
    External[External Services<br/>Webhooks]

    Browser -->|REST + SSE| API
    Browser -.->|Swagger UI| API
    API -->|SQL| PG
    API -->|Cache + Jobs| Redis
    API -->|HTTP + Bearer| Analytics
    Worker -->|SQL| PG
    Worker -->|Subscribe| Redis
    External -->|HMAC webhook| API



Stack
Frontend: Next.js 14 (App Router), TypeScript, Tailwind CSS, TanStack Query

Core API: Node.js 20, Express, TypeScript, Zod (validation), Pino (logs), BullMQ (jobs)

Analytics Service: Python 3.11, FastAPI, Pydantic, pytest

Database: PostgreSQL 16 (system of record)

Cache / Queue: Redis 7

Testing: Jest + Supertest (API), pytest (Python), Playwright (E2E)

DevOps: Docker, Docker Compose, GitHub Actions

Quick Start (Local)
Prerequisites: Docker Desktop, Node.js 20+, Python 3.11+.

# 1. Clone and enter
git clone <your-repo-url>
cd worksphere

# 2. Copy environment template
cp .env.example .env

# 3. Start the full stack
docker compose up -d --build

# 4. Verify services
docker compose ps
# All should show (healthy)

Frontend: http://localhost:3000

API: http://localhost:4000/api/v1

Swagger UI: http://localhost:4000/api-docs

Analytics health: http://localhost:8000/health


Known Limitations
Email provider is stubbed: notification.worker.ts logs to stdout. The webhook signature verification and idempotency ledger are real.

File attachments: schema-implied but endpoint not exposed (schema and auth patterns extend directly).

SSE auth via query string: see trade-off in Design Decisions §5.

Deployment: not yet completed (Assessment 14). Local Docker Compose works; production hosting is documented as follow-up.

Refresh-token cleanup: revoked tokens accumulate; a cron cleanup would be added in production.

Rate limiting: 300 req/min per IP globally. Per-user limits would be added in production.