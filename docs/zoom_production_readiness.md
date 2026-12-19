# NextGen Testing Academy (NGTA) LMS - Zoom Production Readiness

**Document Version:** 1.0  
**Phase:** Phase 22 — Production Zoom Virtual Classroom, Meeting Lifecycle & Webhook Integration  
**Date:** August 31, 2026  

---

## 1. Architecture Overview

The NGTA LMS Virtual Classroom subsystem integrates with Zoom via a clean provider abstraction (`MeetingProvider`).

```
Instructor/Admin → LiveTrainingService → MeetingProvider → ZoomMeetingProvider (Server-to-Server OAuth) → Zoom API
Learner → Live Session View (Protected) → Authorized Join Link → Zoom Virtual Classroom
Zoom Webhooks → POST /api/v1/live-sessions/webhooks/zoom (HMAC-SHA256) → LiveTrainingService → Attendance + XP
```

---

## 2. Server-to-Server OAuth Model

- **Authentication:** Zoom Server-to-Server OAuth grant (`https://zoom.us/oauth/token?grant_type=account_credentials&account_id=...`).
- **Token Lifecycle:** In-memory caching with 60-second safety window before TTL expiration.
- **Data Minimization:** No client secrets, refresh tokens, or host credentials are ever sent to client browsers or logged.

---

## 3. Zoom Webhook Security & Event Types

- **Signature Verification:**
  $$\text{message} = \text{"v0:"} + \text{timestamp} + \text{":"} + \text{rawBody}$$
  $$\text{expectedSignature} = \text{"v0="} + \text{HMAC-SHA256}(\text{message}, \text{ZOOM\_WEBHOOK\_SECRET})$$
  Evaluated using constant-time comparison (`crypto.timingSafeEqual`).
- **Challenge Verification:** Automatically responds to Zoom's `endpoint.url_validation` with encrypted token hash.
- **Handled Events:**
  - `meeting.started`: Updates session status to `LIVE`.
  - `meeting.ended`: Updates session status to `COMPLETED`.
  - `meeting.participant_joined`: Authoritatively marks attendee `attended: true`, timestamp `joinedAt`, awards idempotent +20 XP via `GamificationService`, and creates audit log.

---

## 4. Production Configuration Checklist

- [ ] Create a Server-to-Server OAuth App in Zoom App Marketplace.
- [ ] Add Scopes:
  - `meeting:write:admin`
  - `meeting:read:admin`
  - `webinar:write:admin` (if webinars enabled)
- [ ] Configure `ZOOM_ACCOUNT_ID`, `ZOOM_CLIENT_ID`, `ZOOM_CLIENT_SECRET`, and `ZOOM_WEBHOOK_SECRET` in cloud secret manager.
- [ ] Configure Webhook Event Subscriptions:
  - `Meeting Started`
  - `Meeting Ended`
  - `Participant/Host Joined Meeting`
