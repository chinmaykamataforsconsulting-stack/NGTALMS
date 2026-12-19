# NextGen Testing Academy (NGTA) LMS - Disaster Recovery Runbook

**Document Version:** 1.0  
**Phase:** Phase 24 — Database Backup, Restore, Disaster Recovery & Migration Safety  
**Date:** August 31, 2026  

---

## 1. 12-Step Database Incident Recovery Protocol

1. **Incident Detection & Declaration:** Sentry, health probe, or DB connection alerts trigger incident declaration.
2. **Stop Unsafe Traffic:** Temporarily reroute incoming HTTP traffic to maintenance mode page to prevent partial database writes.
3. **Identify Recovery Point Objective (RPO):** Determine latest valid uncorrupted snapshot or point-in-time recovery timestamp.
4. **Provision Clean Database Instance:** Spin up standby PostgreSQL instance in primary or disaster recovery region.
5. **Restore Snapshot:** Apply encrypted backup archive using `pg_restore` with integrity verification.
6. **Replay Write-Ahead Logs (WAL):** Replay transaction logs up to the recovery timestamp for minimal RPO loss ($\le 1\text{h}$).
7. **Apply Pending Migrations:** Run `prisma migrate deploy` to ensure schema aligns with the deploying application build.
8. **Execute Database Integrity Verification:** Run `DatabaseRecoveryService.verifyDatabaseIntegrity()` to confirm zero orphan payments, valid user enrollments, and balanced record counts.
9. **Reconcile External Payment Gateway:** Run `DatabaseRecoveryService.reconcileExternalPayments()` against Razorpay transactions to ensure no settled customer is missing active enrollment.
10. **Execute Automated Smoke Tests:** Run API health checks (`/api/health`) and critical domain tests.
11. **Resume Production Traffic:** Switch DNS/ingress routing back to primary application servers.
12. **Post-Incident Review:** Document root cause analysis (RCA), RPO/RTO metrics achieved, and preventative remediation actions.
