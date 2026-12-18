# Jamia Madrasa — Infrastructure & Database Rules (Zero-Docker + Neon)

> **Phase 0 Locked Specification.** All future phases must strictly adhere to these infrastructure rules without exception.

---

## 1. Strict Zero-Docker Policy
- **DO NOT** create `Dockerfile`, `docker-compose.yml`, `.dockerignore`, or any container orchestration manifests.
- **DO NOT** run any `docker` or `docker compose` commands. Docker is **not** available in this environment.
- All local development and production deployments connect directly to cloud **Neon Serverless PostgreSQL** over TLS (`?sslmode=require`).

---

## 2. Prisma ORM v6 & Neon Connection Architecture
- **Pinned Version:** `prisma@6` and `@prisma/client@6` (ensures `url` and `directUrl` inside `prisma/schema.prisma` work cleanly without Prisma v7 configuration conflicts).
- **Dual Connection Strings in `.env`:**
  - `DATABASE_URL`: Neon **pooled** (`-pooler` hostname) PostgreSQL URL used at runtime by Next.js Server Components, Route Handlers, and Server Actions.
  - `DIRECT_URL`: Neon **unpooled direct** PostgreSQL URL (without `-pooler`) used strictly by Prisma CLI (`npx prisma db push`, `npx prisma migrate`, `npx prisma db seed`).
- **Serverless Singleton:** Always import the database client from `lib/prisma.ts` so Next.js hot-reloading and serverless invocations reuse a single `PrismaClient` instance.

---

## 3. Zero Redis & Zero Meilisearch Policy
- **DO NOT** add Redis, BullMQ, Memcached, or Meilisearch containers or client dependencies.
- **2FA / OTP Storage:** All two-factor authentication OTP codes (hashed) and expiration timestamps are stored in Neon PostgreSQL via the `OtpCode` model (`prisma/schema.prisma`).
- **Darul Ifta Multilingual Fuzzy Search:** Bangla, Arabic, and English fuzzy search across fatwas is powered natively by Neon PostgreSQL's `pg_trgm` extension (`extensions = [pg_trgm]` + GIN trigram indexes).

---

## 4. Security, Shariah & Audit Guardrails
- **Append-Only Audit Trail:** `AuditLog` records are strictly append-only. Application code must never update or delete `AuditLog` rows.
- **Minor Student PII Protection:** Sensitive fields (`birthRegOrNidEnc`) must remain encrypted at rest and never exposed in unauthenticated API responses.
- **Shariah Fund Isolation:** Donations are segregated by `FundType` (`LILLAH_BOARDING`, `ZAKAT_FITRAH_TAMLIK`, `MOSQUE_CONSTRUCTION`, `GENERAL_SADAQAH`) in the ledger so Zakat/Tamlik funds are never commingled with construction or general administrative expenses.
- **Secret Hygiene:** Never commit `.env` to version control. Use `.env.example` as the documented template.
