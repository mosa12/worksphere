# WorkSphere (Minimal Complete Implementation)

Multi-tenant SaaS for project & task management. Every entity is scoped by `org_id`, enforced by
server-side tenant checks in `requireOrg`, not just UI filtering.

## Stack
- **Frontend**: Next.js 14 App Router + TypeScript + Tailwind + TanStack Query
- **API**: Node 20 + Express + TypeScript + `pg` + BullMQ + Zod + Pino
- **Analytics**: Python 3.11 + FastAPI + Pydantic
- **Data**: PostgreSQL 16, Redis 7
- **DevOps**: Docker Compose, GitHub Actions

## Run locally
```bash
cp .env.example .env
docker compose up --build