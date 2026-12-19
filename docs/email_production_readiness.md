# NextGen Testing Academy (NGTA) LMS - Email Production Readiness

**Document Version:** 1.0  
**Phase:** Phase 21 — Production Email, WhatsApp & Communication Integration  
**Date:** August 31, 2026  

---

## 1. Architecture Overview

The NGTA LMS transactional email architecture uses an isolated provider pattern with Resend as the primary production provider and local deterministic mock sinks for testing and development.

$$\text{Domain Event} \longrightarrow \text{NotificationService} \longrightarrow \text{Notification Policy} \longrightarrow \text{ResendEmailProvider} \longrightarrow \text{Resend API}$$

---

## 2. Standardized Templates

| Template Key | Purpose | Classification | HTML / Text |
| :--- | :--- | :--- | :--- |
| `ACCOUNT_WELCOME` | New learner onboarding | `TRANSACTIONAL` | Branded HTML + Plain-text fallback |
| `PASSWORD_RESET` | 60-minute single-use secure reset link | `SECURITY` (Mandatory) | HTML + Text |
| `PASSWORD_CHANGED` | Security alert upon credential update | `SECURITY` (Mandatory) | HTML + Text |
| `LOGIN_SECURITY_ALERT` | IP & device alert for new logins | `SECURITY` (Mandatory) | HTML + Text |
| `PAYMENT_SUCCESS` | Order receipt & payment confirmation | `TRANSACTIONAL` (Mandatory) | HTML + Text |
| `PAYMENT_FAILED` | Incomplete payment notice & retry CTA | `TRANSACTIONAL` (Mandatory) | HTML + Text |
| `COURSE_ENROLLMENT` | Immediate classroom activation notice | `TRANSACTIONAL` (Mandatory) | HTML + Text |
| `COURSE_COMPLETION` | 100% curriculum completion notice | `EDUCATIONAL` | HTML + Text |
| `CERTIFICATE_ISSUED` | Verifiable serial & link delivery | `TRANSACTIONAL` (Mandatory) | HTML + Text |
| `LIVE_SESSION_REGISTRATION` | Workshop seat confirmation | `TRANSACTIONAL` (Mandatory) | HTML + Text |
| `LIVE_SESSION_REMINDER_24H` | 24-hour reminder before live class | `EDUCATIONAL` | HTML + Text |
| `LIVE_SESSION_REMINDER_1H` | 60-minute reminder before live class | `EDUCATIONAL` | HTML + Text |
| `LIVE_SESSION_CANCELLED` | Workshop cancellation notice | `TRANSACTIONAL` (Mandatory) | HTML + Text |

---

## 3. Production Configuration Checklist

- [ ] Register domain `nextgentestingacademy.com` in Resend Dashboard.
- [ ] Configure DNS records:
  - DKIM (`resend._domainkey.nextgentestingacademy.com`)
  - SPF (`v=spf1 include:amazonses.com ~all`)
  - DMARC (`v=DMARC1; p=quarantine; rua=mailto:dmarc@nextgentestingacademy.com`)
- [ ] Generate Production API Key in Resend Dashboard.
- [ ] Configure `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, and `EMAIL_FROM_NAME` in cloud secret manager.
- [ ] Set `ENABLE_MOCK_EMAILS="false"` in production environment.
