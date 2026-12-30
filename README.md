# Hard Enduro World

Independent Hard Enduro championship knowledge base built with Next.js, React,
TypeScript, Prisma/PostgreSQL (Supabase), Tailwind CSS and GitHub Actions.

Live site: https://hard-enduro-world.vercel.app

## Local development

1. Install Node.js 22 and pnpm, then run `pnpm install --frozen-lockfile`.
2. Copy `.env.example` to `.env` and configure a **local** database.
3. Start the local PostgreSQL and Redis services with `docker compose up -d`.
4. Apply the committed migrations with `pnpm exec prisma migrate deploy`.
5. Optional: run `pnpm db:seed` against the local database for test data only.
6. Run `pnpm dev`.

Never seed the production database with demo records or commit real credentials.

## Quality checks

- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`
- `pnpm test` and the individual CMS/calendar checks in `.github/workflows/ci.yml`
- `pnpm build`
- `pnpm exec playwright install chromium`, then `pnpm test:e2e` against a migrated,
  seeded, isolated database.

## Production and content integrity

- Public routes expose the reviewed event, rider, machine, result and media archive.
- Standings publication, source imports and rights-sensitive media remain controlled
  by the existing admin review and publication workflows.
- `GET /api/health` returns 200 when the database responds and 503 otherwise.
  It does not reveal connection details or perform writes.
- The production database is separate from local test data. Use the existing reviewed
  migration process and Vercel Git deployment integration.
- See [production checklist](docs/production-checklist.md),
  [verified-data policy](docs/verified-data-policy.md), and
  [media-rights acquisition queue](docs/production-media-rights-package.md).

Unapproved standings, media, live timing and news must not be fabricated or
automatically published. Connectors should run in dry-run or review-only mode
until a reviewer approves individual changes.
