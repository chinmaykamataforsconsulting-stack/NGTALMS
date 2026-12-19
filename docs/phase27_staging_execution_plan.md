# NextGen Testing Academy (NGTA) LMS - Phase 27 Staging Execution Plan

**Document Version:** 1.0  
**Phase:** Phase 27 — Staging Deployment, Real External Integration Validation & Go-Live Execution  
**Date:** August 31, 2026  

---

## 1. Objective & Operating Principles

Phase 27 executes the staging deployment protocol and real external integration validation plan for NextGen Testing Academy (NGTA) LMS.

### Anti-Fabrication & Evidence Protocol:
- If cloud infrastructure or API keys (e.g. AWS RDS, Razorpay Live, Resend API, Zoom OAuth, Upstash Redis) are unprovisioned, they remain strictly marked as `CAPABILITY_REQUIRED`.
- If code is ready but awaiting live staging execution, it remains marked as `MANUAL_VALIDATION_REQUIRED`.
- Application-level contracts, database schemas, RBAC logic, and isolation layers are certified via automated tests (`PASS`).

---

## 2. Staging Infrastructure Specification

| Component | Target Staging Platform | Configuration | Status |
| :--- | :--- | :--- | :--- |
| **Application Runtime** | Next.js 14.2 (Node 20 LTS) | Vercel / Containerized Node | Code Ready (`PASS`) |
| **Database** | Managed PostgreSQL (v16) | `DATABASE_URL` with SSL | `CAPABILITY_REQUIRED` |
| **Payment Gateway** | Razorpay Sandbox | Test Key ID & Secret | `CAPABILITY_REQUIRED` |
| **Email Delivery** | Resend Sandbox Domain | Staging API Key | `CAPABILITY_REQUIRED` |
| **WhatsApp Messages** | Meta WhatsApp Test Number | Test Access Token | `CAPABILITY_REQUIRED` |
| **Virtual Classroom** | Zoom Server-to-Server OAuth | Staging OAuth App | `CAPABILITY_REQUIRED` |
| **Rate Limiting** | Upstash Redis | Staging REST Endpoint | `CAPABILITY_REQUIRED` |
| **Observability** | Sentry (Staging Environment) | Staging DSN | `CAPABILITY_REQUIRED` |
