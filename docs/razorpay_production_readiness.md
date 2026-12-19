# NextGen Testing Academy (NGTA) LMS - Razorpay Production Payment Readiness

**Document Version:** 1.0  
**Phase:** Phase 20 — Production Razorpay Payment, Webhook & Payment Reconciliation Integration  
**Platform:** NextGen Testing Academy (NGTA) LMS  
**Date:** August 31, 2026  

---

## 1. Executive Summary

This architecture document details the production payment settlement, cryptographic verification, webhook handling, and reconciliation lifecycle implemented for Razorpay on the NGTA LMS platform.

```
═══════════════════════════════════════════════════════════════════════════
LIFECYCLE SUMMARY:
Course Selection → Authoritative Pricing → Server Order Creation (INITIATED)
→ Client Razorpay Modal → Cryptographic Signature Verification
→ Razorpay Webhook (HMAC-SHA256) → Atomic Database Settlement (SUCCESS)
→ Enrollment Activation → Downstream Email/WhatsApp Dispatch → Audit Event
═══════════════════════════════════════════════════════════════════════════
```

---

## 2. Core Payment Lifecycle & State Machine

```mermaid
stateDiagram-v2
    [*] --> INITIATED: OrderService.createOrder()
    INITIATED --> PENDING: PaymentService.initiatePayment()
    PENDING --> SUCCESS: Client verify or Webhook (HMAC-SHA256 verified)
    PENDING --> FAILED: Signature mismatch or gateway failure
    FAILED --> [*]
    SUCCESS --> [*]: Enrollment Activated + XP Awarded
```

### 1. Zero-Trust Client Pricing
- Client requests specify only `productId`, `productType`, and optional `couponCode`.
- `PricingService` recalculates the authoritative price, applies valid coupons, and persists the total in `Order.totalAmount`. Client-supplied amounts are ignored.

### 2. Cryptographic Signature Verification
- Verification uses HMAC-SHA256:
  $$\text{Signature} = \text{HMAC-SHA256}(\text{gatewayOrderId} + "|" + \text{gatewayTransactionId}, \text{RAZORPAY\_KEY\_SECRET})$$
- Verification is performed using constant-time string comparison (`crypto.timingSafeEqual`) to prevent timing side-channel attacks.

### 3. Webhook vs Client Verification Race Convergence
- When both client callback and Razorpay webhook arrive concurrently:
  1. The first arrival atomically updates `Order.status = SUCCESS`, creates `Enrollment`, increments coupon counts, awards XP, and writes an `AuditEvent`.
  2. The second arrival detects `Order.status === SUCCESS` and returns the existing state safely without creating duplicate enrollments or duplicate XP awards.

---

## 3. Security, IDOR & Downstream Isolation

- **IDOR Protection:** `PaymentService.verifyAndCompletePayment()` enforces caller identity verification against `order.userId`.
- **Downstream Failure Isolation:** Transactional email and WhatsApp notifications are dispatched outside the critical database transaction. A gateway outage at Resend or Meta will not roll back a valid customer payment.
- **Data Minimization:** No CVV, raw card numbers, or banking credentials are ever stored.

---

## 4. Production Reconciliation Matrix

| Scenario | Handled By | Outcome |
| :--- | :--- | :--- |
| **Duplicate Client Callback** | `PaymentService.verifyAndCompletePayment()` | Returns existing verified order; 0 duplicate enrollments |
| **Duplicate Webhook Delivery** | `POST /api/v1/commerce/webhooks/razorpay` | Returns HTTP 200 `{ status: "ok" }`; 0 duplicate side effects |
| **Webhook Arrives Before Client** | Webhook handler initiates atomic settlement | Order becomes `SUCCESS`; subsequent client request sees existing enrollment |
| **Payment Failed / Cancelled** | Signature verification failure | Order set to `FAILED`; 0 enrollments created; audit logged |
| **Price Tampering Attempt** | `PricingService.calculatePrice()` | Client prices ignored; server-calculated total enforced |
| **Unauthorized Verification (IDOR)** | `PaymentService.verifyAndCompletePayment()` | HTTP 403 Forbidden; audit event logged |
