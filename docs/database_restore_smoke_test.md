# NextGen Testing Academy (NGTA) LMS - Database Restore Smoke Test Plan

**Document Version:** 1.0  
**Phase:** Phase 24 — Database Backup, Restore, Disaster Recovery & Migration Safety  
**Date:** August 31, 2026  

---

## 1. Automated Test Matrix

| Test Suite | File | Tests | Coverage |
| :--- | :--- | :--- | :--- |
| **Database Recovery** | `tests/database-recovery.test.ts` | 4 tests | Migration pre-flight, destructive reset blocking, post-restore integrity auditing, duplicate detection, external payment reconciliation |

---

## 2. Sandbox & Live Verification Steps

1. **Snapshot Restore Verification:**
   - Restore latest automated backup into a staging database instance.
   - Run `DatabaseRecoveryService.verifyDatabaseIntegrity()`; verify `isHealthy: true` and `reconciliationStatus: "BALANCED"`.
2. **Payment Reconciliation Test:**
   - Execute `DatabaseRecoveryService.reconcileExternalPayments()`.
   - Verify all `SUCCESS` orders map to valid `SUCCESS` payment transaction records.
3. **Migration Safety Guard Test:**
   - Verify CI/CD pipeline pre-flight rejects `prisma migrate reset` when `NODE_ENV=production`.
