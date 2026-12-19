# NextGen Testing Academy (NGTA) LMS - Go-Live Incident Checklist

**Document Version:** 1.0  
**Phase:** Phase 25 — Full End-to-End Production Validation & Go-Live Certification  
**Date:** August 31, 2026  

---

## 1. Critical Production Incident Scenarios & Remediation

### 1. Payment Settlement Failure / Webhook Outage
- **Symptom:** User paid on Razorpay but enrollment is not immediately active.
- **Remediation:**
  1. Check `/api/v1/commerce/webhooks/razorpay` error logs.
  2. Invoke manual payment verification or execute `DatabaseRecoveryService.reconcileExternalPayments()`.
  3. System will atomically settle the order and activate enrollment without creating duplicate records.

### 2. Database Connection Outage / Primary Failover
- **Symptom:** API endpoints return HTTP 500 with Prisma connection timeouts.
- **Remediation:**
  1. Follow `docs/disaster_recovery_runbook.md`.
  2. Switch `DATABASE_URL` to standby replica or restored snapshot.
  3. Run `DatabaseRecoveryService.verifyDatabaseIntegrity()` before reopening public traffic.

### 3. Email / WhatsApp Provider Degradation
- **Symptom:** External communications failing.
- **Remediation:**
  1. Due to built-in provider failure isolation, checkout and learning flows are completely protected from crashes.
  2. Retry failed notifications from background job queue once provider API recovers.
