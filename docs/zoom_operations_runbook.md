# NextGen Testing Academy (NGTA) LMS - Zoom Operations Runbook

**Document Version:** 1.0  
**Phase:** Phase 22 — Production Zoom Virtual Classroom, Meeting Lifecycle & Webhook Integration  
**Date:** August 31, 2026  

---

## 1. Credential Rotation Procedure

1. Generate new Client Secret in Zoom Marketplace App settings.
2. Update secret in production secret manager (`ZOOM_CLIENT_SECRET`).
3. Deploy configuration refresh (in-memory token cache will refresh automatically upon expiry).
4. Delete deprecated secret in Zoom Marketplace.

---

## 2. Incident Management & Recovery

### 1. Zoom API Outage / 503 Service Unavailable
- Live session creation returns clear error notice to instructor without creating corrupt or partial database states.
- Existing scheduled sessions remain accessible via pre-provisioned join links.

### 2. Webhook Delivery Failures / Signature Mismatches
- Verify `ZOOM_WEBHOOK_SECRET` matches Zoom Marketplace webhook configuration.
- Check structured JSON application logs for signature mismatch events (`Invalid Zoom webhook signature received`).
- Learners who joined can manually trigger attendance or have instructors mark attendance via Admin Control Center.

### 3. Emergency Session Cancellation
- Instructors or Admins invoke `LiveTrainingService.cancelSession()`.
- System automatically cancels Zoom meeting via API and dispatches email/in-app notifications to all registered learners.
