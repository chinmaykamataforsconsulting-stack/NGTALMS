# NextGen Testing Academy (NGTA) LMS - WhatsApp Production Readiness

**Document Version:** 1.0  
**Phase:** Phase 21 — Production Email, WhatsApp & Communication Integration  
**Date:** August 31, 2026  

---

## 1. Architecture Overview

The WhatsApp transactional communication subsystem is abstracted via `IWhatsAppProvider` and implemented by `ProductionWhatsAppProvider` using Meta Cloud API.

$$\text{Domain Event} \longrightarrow \text{NotificationService} \longrightarrow \text{ProductionWhatsAppProvider} \longrightarrow \text{Meta Graph API}$$

---

## 2. Standardized WhatsApp Templates

| Template Name | Category | Variables | Fallback |
| :--- | :--- | :--- | :--- |
| `enrollment_confirmation` | UTILITY | `{{1}}`: Student Name, `{{2}}`: Course Name | In-app notification + Email |
| `payment_receipt` | UTILITY | `{{1}}`: Student Name, `{{2}}`: Order ID, `{{3}}`: Amount | In-app notification + Email |
| `workshop_reminder_24h` | UTILITY | `{{1}}`: Student Name, `{{2}}`: Workshop Title, `{{3}}`: Time | In-app notification + Email |
| `workshop_reminder_1h` | UTILITY | `{{1}}`: Student Name, `{{2}}`: Workshop Title | In-app notification |
| `certificate_issued` | UTILITY | `{{1}}`: Student Name, `{{2}}`: Course Title, `{{3}}`: Serial | In-app notification + Email |

---

## 3. Production Configuration Checklist

- [ ] Complete Meta Business Verification for NextGen Testing Academy.
- [ ] Claim official phone number in Meta Business Manager.
- [ ] Submit templates to Meta for pre-approval under `UTILITY` category.
- [ ] Obtain System User permanent access token with `whatsapp_business_messaging` permission.
- [ ] Configure `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, and `WHATSAPP_BUSINESS_ACCOUNT_ID` in cloud secret manager.
- [ ] Set `ENABLE_MOCK_WHATSAPP="false"` in production environment.
