# NextGen Testing Academy (NGTA) LMS - Test Coverage Gap Analysis

**Document Version:** 1.0  
**Phase:** Phase 25 — Full End-to-End Production Validation & Go-Live Certification  
**Date:** August 31, 2026  

---

## 1. Automated vs Manual Test Spectrum

| Domain | Automated Coverage (Vitest) | Gaps Requiring Staging/Manual Validation | Severity |
| :--- | :--- | :--- | :--- |
| **Commerce & Razorpay** | Server pricing, order creation, signature verification, duplicate webhook convergence | Real credit card / UPI gateway settlement in Razorpay Sandbox | `Medium` |
| **Email Communication** | 13 template renders, XSS sanitization, downstream error isolation | Real inbox rendering across Gmail, Outlook, Apple Mail | `Low` |
| **WhatsApp Communication** | Payload construction, phone number validation, failure isolation | Real handset message delivery via Meta WhatsApp API | `Medium` |
| **Virtual Classroom** | OAuth token caching, attendance XP calculation, HMAC challenge validation | Real host/learner connection into Zoom client desktop app | `Medium` |
| **Disaster Recovery** | Integrity verification script, reset blocking pre-flight | Full multi-gigabyte PostgreSQL snapshot restore dry run | `High` |
