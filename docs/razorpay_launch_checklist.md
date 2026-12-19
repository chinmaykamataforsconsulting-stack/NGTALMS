# NextGen Testing Academy (NGTA) LMS - Razorpay Production Launch Checklist

**Document Version:** 1.0  
**Phase:** Phase 20 — Production Razorpay Payment, Webhook & Payment Reconciliation Integration  
**Date:** August 31, 2026  

---

## 1. Merchant Account & Credentials Setup

- [ ] Complete business KYC and activate Razorpay live account.
- [ ] Generate Production API Keys (`Key Id` and `Key Secret`) from Razorpay Dashboard.
- [ ] Store `NEXT_PUBLIC_RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in production cloud secret manager.
- [ ] Set `ENABLE_MOCK_PAYMENTS="false"` in production environment.

---

## 2. Webhook Configuration in Razorpay Dashboard

- [ ] Navigate to Razorpay Dashboard $\rightarrow$ Settings $\rightarrow$ Webhooks $\rightarrow$ Add Webhook.
- [ ] **Webhook URL:** `https://nextgentestingacademy.com/api/v1/commerce/webhooks/razorpay`
- [ ] **Secret:** Generate a random 32-character secret and set as `RAZORPAY_WEBHOOK_SECRET` in production environment.
- [ ] **Subscribed Events:**
  - `payment.captured`
  - `payment.failed`
  - `order.paid`

---

## 3. End-to-End Verification Testing

- [ ] **Sandbox Test:** Run standard test transactions using Razorpay test card / UPI numbers.
- [ ] **Live 1 INR Test:** Execute an authorized 1 INR live payment on production domain; verify receipt email and instant enrollment activation.
- [ ] **Webhook Receipt Test:** Verify incoming `payment.captured` triggers settlement and returns HTTP 200.
- [ ] **Refund Policy:** If refunds occur, process via Razorpay Dashboard and update order status to `REFUNDED`.
