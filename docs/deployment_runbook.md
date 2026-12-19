# NextGen Testing Academy (NGTA) LMS - Deployment Runbook

**Document Version:** 1.0  
**Phase:** Phase 19 — Production Infrastructure Foundation & External Integration Readiness  
**Target Platform:** Vercel / AWS App Runner / Docker Container  
**Date:** August 31, 2026  

---

## 1. Pre-Deployment Steps

1. **Provision Managed PostgreSQL Database:**
   - Create a PostgreSQL 15+ database on Supabase or AWS RDS.
   - Obtain connection string with SSL enabled: `postgresql://user:pass@host:5432/ngta_lms?sslmode=require`.
2. **Configure Environment Variables:**
   - Populate production values based on [`.env.example`](file:///e:/NextGen%20LMS/.env.example) in the target deployment platform's secret manager.
3. **Execute Prisma Database Migration:**
   ```bash
   npx prisma migrate deploy
   ```

---

## 2. Build & Deployment Execution

```bash
# 1. Install exact production dependencies
npm ci

# 2. Run automated test suite
npm test

# 3. Compile optimized production build
npx next build
```

---

## 3. Post-Deployment Verification

1. **Verify Health Endpoint:**
   - Execute `curl -i https://your-domain.com/api/health`
   - Expect HTTP 200 with `{ "status": "UP", "components": { "application": "UP", "database": "HEALTHY" } }`.
2. **Execute Smoke Tests:**
   - Run the checks outlined in [`docs/production_smoke_test_plan.md`](file:///e:/NextGen%20LMS/docs/production_smoke_test_plan.md).
3. **Configure Cron Reminders:**
   - Set up recurring HTTP cron trigger calling `POST https://your-domain.com/api/v1/cron/reminders` with header `Authorization: Bearer <CRON_SECRET>` every 1 hour.

---

## 4. Rollback Procedure

- In case of critical regression during deployment, revert deployment in Vercel / Cloud dashboard to previous immutable build SHA.
- Database rollback: execute reverse migration script or restore from point-in-time recovery snapshot.
