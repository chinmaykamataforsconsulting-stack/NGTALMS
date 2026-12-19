# NextGen Testing Academy (NGTA) LMS - External Integration Readiness Matrix

**Document Version:** 1.0  
**Phase:** Phase 19 — Production Infrastructure Foundation & External Integration Readiness  
**Date:** August 31, 2026  

---

## 1. External Capability Status Matrix

| Integration | Code Architecture Readiness | Credentials Required | Infrastructure Required | Webhook Handler | Current Status | Production Test Required | Launch Blocker? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **PostgreSQL Database** | **PASS (100%)** | `DATABASE_URL` | Cloud PostgreSQL (Supabase / RDS) | N/A | `CONFIGURED` (dev.db local) | Health check query | **YES** |
| **Razorpay Payments** | **PASS (100%)** | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay Merchant Account | `IMPLEMENTED` (`/api/v1/commerce/webhooks/razorpay`) | `CAPABILITY_REQUIRED` | Sandbox / Live 1 INR Test | **YES** |
| **Resend Email** | **PASS (100%)** | `RESEND_API_KEY` | Resend Account & Verified Domain | N/A | `CAPABILITY_REQUIRED` | Test transactional dispatch | **YES** |
| **WhatsApp Meta API** | **PASS (100%)** | `WHATSAPP_ACCESS_TOKEN`, `PHONE_ID` | Meta Business Account | Optional | `NOT_CONFIGURED` | Test template dispatch | No (Graceful in-app fallback) |
| **Zoom Classrooms** | **PASS (100%)** | `ZOOM_CLIENT_ID`, `CLIENT_SECRET` | Zoom Server-to-Server App | Optional | `NOT_CONFIGURED` | Test meeting generation | No (Mock meeting provider active) |
| **Upstash / Redis** | **PASS (100%)** | `UPSTASH_REDIS_REST_URL`, `TOKEN` | Upstash Serverless Redis | N/A | `CAPABILITY_REQUIRED` | Rapid request throttling | No (In-memory fallback active) |
| **Cloud Scheduler** | **PASS (100%)** | `CRON_SECRET` | Vercel Cron / Cloud Scheduler | `IMPLEMENTED` (`/api/v1/cron/reminders`) | `CAPABILITY_REQUIRED` | Trigger cron endpoint | No (Reminders dispatch on-demand) |
| **Sentry Error Telemetry** | **PASS (100%)** | `NEXT_PUBLIC_SENTRY_DSN` | Sentry Organization & Project | N/A | `CAPABILITY_REQUIRED` | Capture test exception | No (Structured JSON logging active) |
| **Cloud Backups (PITR)** | **PASS (100%)** | Storage API Keys | AWS S3 / Cloud Provider Backup | N/A | `CAPABILITY_REQUIRED` | Test backup & restore | **YES** |

---

## 2. Capability Architecture Summary

- **Provider Abstraction:** All external services (Razorpay, Resend, WhatsApp, Zoom, Rate Limiting) are completely decoupled behind strict domain service interfaces (`IPaymentProvider`, `IEmailProvider`, `IWhatsAppProvider`, `IMeetingProvider`, `IRateLimitProvider`).
- **Fail-Safe Operation:** In development/testing, deterministic mocks simulate realistic responses. When `ENABLE_MOCK_*=false` in production, missing credentials immediately raise explicit configuration errors instead of silently sending real user transactions to mock sinks.
