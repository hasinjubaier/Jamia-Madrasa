# Jamia Madrasa (জামিয়া মাদ্রাসা) — Production Launch Checklist

## 1. Environment Variables & Cryptography
- [ ] Configure cloud Neon `DATABASE_URL` (`-pooler`) and `DIRECT_URL` (unpooled) with `?sslmode=require`.
- [ ] Generate distinct >= 32-byte random secrets (`openssl rand -hex 32`) for:
  - `AUTH_SECRET`
  - `PII_ENCRYPTION_KEY` (AES-256-GCM minor Birth Reg/NID encryption)
  - `PAYMENT_WEBHOOK_SECRET`
- [ ] Set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_APP_URL` to the production HTTPS domain (used by `robots.ts`, `sitemap.ts`, and QR verification links).
- [ ] Configure live Bangladeshi SMS Gateway (`SMS_GATEWAY_API_KEY`) so 2FA OTPs and guardian activation/Sabaq/gatepass alerts dispatch over live SMS (`sandboxOtpHint` is automatically suppressed whenever `NODE_ENV === "production"`).
- [ ] Rotate any seeded non-production passwords immediately before go-live via `/portal/admin/users`.

## 2. Neon PostgreSQL & Zero-Docker Readiness
- [ ] Confirm `pg_trgm` extension and GIN trigram indexes are synced: `npx prisma db push` (uses Prisma v6 `6.19.3`).
- [ ] Run initial seed idempotently on fresh DB (`npx prisma db seed`) and inspect initial `Department`, `Notice`, and Top Admin records.
- [ ] Confirm Neon automated point-in-time recovery (PITR) / branching backups are enabled.

## 3. Security, Privacy & Shariah Verification
- [ ] Verify `/api/health` returns `200 OK` with `"database": "connected"`.
- [ ] Verify Edge Middleware + Server Component RBAC blocks cross-role access across `/portal/admin`, `/portal/admin/users`, `/portal/admin/admissions`, `/portal/admin/accounts`, `/portal/admin/security`, `/portal/mufti`, `/portal/ustad`, and `/portal/guardian`.
- [ ] Verify Shariah separation (`ZAKAT_FITRAH_TAMLIK`, `LILLAH_BOARDING`, `MOSQUE_CONSTRUCTION`, `GENERAL_SADAQAH`) and Darul Ifta Chief Mufti Maker-Checker publishing controls.
- [ ] Verify `robots.txt` blocks `/portal/`, `/api/`, `/login`, and `/activate` while `sitemap.xml` lists all public pages and sealed Fatwas.

## 4. Pre-Deploy Automated Gate
- [ ] `npx tsc --noEmit` — 0 TypeScript errors
- [ ] `npm run lint` — 0 ESLint errors
- [ ] `npm run build` — Clean production App Router build
- [ ] `npm test` — All Phase 0–11 automated tests passing
