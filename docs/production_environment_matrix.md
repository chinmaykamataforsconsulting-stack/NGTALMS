# NextGen Testing Academy (NGTA) LMS - Production Environment Configuration Matrix

**Document Version:** 1.0  
**Phase:** Phase 25 — Full End-to-End Production Validation & Go-Live Certification  
**Date:** August 31, 2026  

---

| Variable Name | Classification | Requirement | Description / Production Purpose |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | Secret | **Mandatory** | PostgreSQL connection string for primary transactional database. |
| `JWT_SECRET` | Secret | **Mandatory** | Cryptographic key for signing user session tokens (min 32 chars). |
| `NEXT_PUBLIC_APP_URL` | Public | **Mandatory** | Public domain URL (e.g., `https://nextgentestingacademy.com`). |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public | **Mandatory** | Razorpay public key for client-side checkout popup. |
| `RAZORPAY_KEY_SECRET` | Secret | **Mandatory** | Razorpay secret key for server-side order creation & payment capture. |
| `RAZORPAY_WEBHOOK_SECRET` | Secret | **Mandatory** | Razorpay webhook signing secret for HMAC-SHA256 signature verification. |
| `RESEND_API_KEY` | Secret | **Mandatory** | Resend API key for transactional and security emails. |
| `WHATSAPP_ACCESS_TOKEN` | Secret | **Mandatory** | Meta Graph API bearer token for WhatsApp notifications. |
| `WHATSAPP_PHONE_NUMBER_ID` | Public | **Mandatory** | Meta verified WhatsApp Business Phone Number ID. |
| `ZOOM_CLIENT_ID` | Public | **Mandatory** | Zoom Server-to-Server OAuth app Client ID. |
| `ZOOM_CLIENT_SECRET` | Secret | **Mandatory** | Zoom Server-to-Server OAuth app Client Secret. |
| `ZOOM_ACCOUNT_ID` | Public | **Mandatory** | Zoom Account ID for Server-to-Server OAuth. |
| `ZOOM_WEBHOOK_SECRET_TOKEN` | Secret | **Mandatory** | Zoom webhook verification secret token. |
| `UPSTASH_REDIS_REST_URL` | Public | **Mandatory** | Upstash Redis REST endpoint for distributed rate limiting. |
| `UPSTASH_REDIS_REST_TOKEN` | Secret | **Mandatory** | Upstash Redis REST authentication token. |
| `CRON_SECRET` | Secret | **Mandatory** | Bearer secret for authenticating scheduled cron reminder jobs. |
| `NEXT_PUBLIC_SENTRY_DSN` | Public | Optional | Sentry DSN for client/server error monitoring & telemetry. |
| `LOG_LEVEL` | Public | Optional | Minimum log level (`info`, `warn`, `error`, `debug`). |
