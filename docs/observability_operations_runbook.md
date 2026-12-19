# NextGen Testing Academy (NGTA) LMS - Observability Operations Runbook

**Document Version:** 1.0  
**Phase:** Phase 23 — Production Rate Limiting, Scheduler, Observability & Operational Monitoring  
**Date:** August 31, 2026  

---

## 1. Structured Logging & Correlation IDs

Every incoming request and domain operation generates structured JSON logs containing:
```json
{
  "timestamp": "2026-08-31T20:00:00.000Z",
  "level": "INFO",
  "message": "Live workshop registration confirmed",
  "environment": "production",
  "context": {
    "requestId": "req_8f12a9c3d4e1",
    "userId": "usr_9912",
    "sessionId": "sess_4410",
    "provider": "ZOOM"
  }
}
```

---

## 2. Automatic Credential Redaction

`StructuredLogger` automatically intercepts and replaces sensitive parameters with `[REDACTED]`:
- `password`, `token`, `secret`, `jwt_secret`, `authorization`
- `razorpay_key_secret`, `razorpay_webhook_secret`
- `resend_api_key`, `whatsapp_access_token`, `zoom_client_secret`, `cron_secret`
- `cvv`, `cardNumber`

---

## 3. Error Monitoring & Sentry Integration

- **Provider Abstraction:** `IObservabilityProvider` interface decouples core logic from Sentry SDK.
- **Failure Isolation:** Sentry network failures or rate limits are caught and isolated, preventing external APM outages from degrading core academy services.
- **Config:** `NEXT_PUBLIC_SENTRY_DSN` configured in production environment.
