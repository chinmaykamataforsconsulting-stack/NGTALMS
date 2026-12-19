# 13. Risk Register & Mitigation Matrix

## 1. Risk Evaluation Matrix

Risks are quantified on a 5x5 scale based on **Probability (1-5)** and **Impact (1-5)**, yielding a Risk Severity Score (1-25).

```mermaid
quadrantChart
    title Risk Assessment Matrix
    x-axis Low Probability --> High Probability
    y-axis Low Impact --> High Impact
    quadrant-1 High Risk (Immediate Action)
    quadrant-2 Moderate Risk (Active Monitoring)
    quadrant-3 Low Risk (Standard Controls)
    quadrant-4 Manageable Risk (Contingency Prepared)
    "Payment Webhook Dropped / Duplicate Enrollment": [0.4, 0.9]
    "Video Piracy / Unauthorized Stream Scraping": [0.7, 0.6]
    "Performance Bottleneck during Live Webinars": [0.5, 0.8]
    "WhatsApp API Provider Rate Limits / Blocking": [0.6, 0.5]
    "Complex Drip Engine Edge Cases & Timezone Glitches": [0.5, 0.5]
    "Large File Upload Failures on Weak Networks": [0.6, 0.4]
```

---

## 2. Risk Register & Mitigation Controls

| Risk ID | Risk Description | Category | Prob (1-5) | Imp (1-5) | Score | Early Indicator | Actionable Mitigation Plan |
|---|---|---|:---:|:---:|:---:|---|---|
| **RSK-01** | **Payment Webhook Dropped / Duplicate Processing**<br>Network hiccups cause missed payment webhooks or duplicate enrollment creation upon retries. | Financial & Integrity | 2 | 5 | **10** | Unreconciled `PENDING` orders, student payment deducted without enrollment. | Implement **idempotency keys** on all transaction handlers; use database transactions (`BEGIN ... COMMIT`) to ensure order update and enrollment creation occur atomically; set up automated background reconciliation polling. |
| **RSK-02** | **Unauthorized Video Scraping & Content Leakage**<br>Course videos downloaded and redistributed externally without DRM. | Content Security | 3 | 4 | **12** | Unusual bulk streaming bandwidth spikes from single IP. | Implement signed short-lived playback URLs (15-min expiration); restrict playback to authenticated referrer domains; design media architecture for future DRM/watermarking capability integration. |
| **RSK-03** | **Live Webinar High Concurrency Surge**<br>Simultaneous logins (500+ participants) overwhelm server resources at session start. | Scalability | 3 | 4 | **12** | High CPU/Memory utilization, slow API response times at top of the hour. | Delegate live video conferencing and WebRTC media fan-out to dedicated video infrastructure (Zoom SDK / Agora / LiveKit); optimize LMS backend to handle light attendance heartbeats with Redis caching. |
| **RSK-04** | **WhatsApp API Provider Outage / Template Rejection**<br>WhatsApp message delivery fails due to provider quota exhaustion or template compliance rejection. | Communication | 3 | 3 | **9** | Notification queue error rate spikes, unsent alert backlogs. | Abstract notification dispatcher behind adapter interface; fall back gracefully to Transactional Email (`SMTP/SES`) whenever WhatsApp delivery fails or provider is unconfigured (`CAPABILITY_REQUIRED`). |
| **RSK-05** | **Drip Content Timezone & Leap Edge Cases**<br>Learners in disparate timezones unlock content prematurely or face delayed module access. | Pedagogy Logic | 3 | 3 | **9** | Learner support tickets reporting locked lessons past release time. | Store all timestamps in UTC with ISO 8601 strings; evaluate relative drip schedules against user's specific registered timezone profile; write exhaustive unit tests for day-boundary calculations. |
| **RSK-06** | **Large File Upload Failures (Assignments & Videos)**<br>Multi-megabyte assignment uploads timeout or crash Node.js process. | Infrastructure | 3 | 3 | **9** | Client HTTP 504 / 413 errors, interrupted file uploads. | Use direct-to-cloud presigned upload URLs (S3/GCS) with chunked multipart uploads; bypass proxying heavy raw binaries through API application servers. |
| **RSK-07** | **Affiliate Cookie Fraud & Self-Referrals**<br>Users exploiting affiliate links to gain discounts on their own purchases. | Commercial Fraud | 3 | 3 | **9** | Same IP/payment instrument used for affiliate link and buyer. | Enforce strict fraud heuristics: reject referral commissions if buyer account ID, payment card fingerprint, or email domain matches the affiliate partner account. |
| **RSK-08** | **Certificate Forgery & QR Code Tampering**<br>Fraudulent certificates created to mimic academy accreditation. | Brand Trust | 2 | 4 | **8** | Invalid certificate queries on public verification route. | Generate unguessable UUID certificate keys; digitally render certificate data dynamically from server-side database records upon public lookup; provide tamper-proof PDF generation. |
