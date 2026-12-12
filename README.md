# AI Social Platform API

NestJS API for managing business profiles, social posts, approvals, simulated publishing, dashboard summaries, and AI-assisted content generation. PostgreSQL stores application data and Redis backs the publishing queue.

## Requirements

- Node.js 22 LTS and npm
- PostgreSQL 16+
- Redis 7+
- An OpenAI-compatible AI API key and base URL for AI content endpoints

## Local setup

From this directory:

```bash
npm ci
cp .env.example .env
```

Set `AI_API_KEY` in `.env`. Start PostgreSQL and Redis with Docker Compose if needed:

```bash
docker compose up -d postgres redis
npm run start:dev
```

The API base URL is `http://localhost:3000/api/v1`. Swagger documentation is available at `http://localhost:3000/api/docs`.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | No | `development`, `production`, or `test`; defaults to `development` |
| `PORT` | No | API port; defaults to `3000` |
| `FRONTEND_URL` | No | CORS origin; defaults to `http://localhost:5173` |
| `DATABASE_URL` | Yes | PostgreSQL connection URL, e.g. `postgresql://user:password@localhost:5432/social_ai` |
| `REDIS_HOST` | No | Redis hostname; defaults to `localhost` |
| `REDIS_PORT` | No | Redis port; defaults to `6379` |
| `REDIS_PASSWORD` | No | Redis password, if configured |
| `JWT_SECRET` | Yes | Random secret of at least 32 characters; authentication flows are not currently implemented |
| `AI_BASE_URL` | Yes | OpenAI-compatible provider URL, such as `https://api.groq.com/openai/v1` |
| `AI_API_KEY` | Yes | Provider API key |
| `AI_PROVIDER` | No | Provider label; defaults to `groq` |
| `AI_MODEL` | No | Model name; defaults to `llama-3.3-70b-versatile` |
| `AI_TEMPERATURE` | No | Generation temperature from `0` to `2`; defaults to `0.7` |
| `AI_MAX_TOKENS` | No | Maximum generated tokens; defaults to `1500` |
| `AI_TIMEOUT` | No | AI request deadline in milliseconds; defaults to `30000` |

Environment values are validated at startup. The local `.env` file is loaded outside production; inject production values through the deployment environment or secret store.

If `DATABASE_URL` contains `sslmode=prefer`, `sslmode=require`, or `sslmode=verify-ca`, the API normalizes it to `sslmode=verify-full` to preserve the current `pg` driver behavior explicitly.

## Routes

All routes are under `/api/v1`.

| Area | Routes |
| --- | --- |
| Health | `GET /app/health` checks PostgreSQL (`SELECT 1`) and Redis (`PING`); returns per-service status and HTTP 503 when either check fails |
| Businesses | `GET`, `POST /businesses`; `GET`, `PATCH`, `DELETE /businesses/:id` |
| Posts | `GET`, `POST /posts`; `GET`, `PATCH`, `DELETE /posts/:id`; `PATCH /posts/:id/submit` |
| Approvals | `GET /approvals`, `GET /approvals/pending`, `GET /approvals/history/:postId`; `POST /approvals/:postId/approve`, `POST /approvals/:postId/reject` |
| Publishing | `POST /publishing/:postId/publish`, `POST /publishing/:postId/schedule`; `GET /publishing/jobs/:jobId`, `GET /publishing/posts/:postId/history` |
| Dashboard | `GET /dashboard/overview` |
| AI | `POST /ai/generate`, `POST /ai/regenerate`, `POST /ai/validate` |

Publishing endpoints require an `Idempotency-Key` header. Only approved posts can be scheduled or published. The current publishing provider is a mock and does not post to real social accounts.

`POST /ai/generate` creates a draft when generated claims pass validation. `POST /ai/regenerate` returns replacement content without saving it. `POST /ai/validate` checks edited content against verified business facts. AI errors use clear messages, and model operations have a bounded timeout.

## Build and run

```bash
npm run build
npm run start:dev
```

For production:

```bash
npm ci
npm run build
npm run start:prod
```

TypeORM schema synchronization is enabled in development. Use reviewed migrations for persistent environments; do not rely on automatic synchronization in production.
