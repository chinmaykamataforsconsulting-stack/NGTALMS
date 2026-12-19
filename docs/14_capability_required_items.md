# 14. Capability-Required Items & Scope Boundary Matrix

## 1. Governance & Capability Classification Framework

In accordance with **BRD Section 4, 6, 26, 50, 52 & 53**, external third-party technical integrations and infrastructure requirements are classified transparently.

```mermaid
graph TD
    BRDRequirement[BRD Requirement] --> CheckCapability{Available in Local Dev?}
    CheckCapability -- Yes --> AutonomousImpl[AUTONOMOUS: Native Implementation]
    CheckCapability -- No / External Credentials Needed --> CapReq[CAPABILITY_REQUIRED: Classified & Adapter Built]
    CapReq --> MockFallback[Dev/Mock Provider Adapter Activated]
    CapReq --> HumanProvision[Human Operator Supplies Production Credentials]
    HumanProvision --> ProdAdapter[Production Provider Activated]
```

---

## 2. Capability-Required Integrations Catalog

| Capability ID | Subsystem / Requirement | External Provider / Service Needed | Development Fallback / Mock Behavior | Production Requirement for Release | Status |
|---|---|---|---|---|:---:|
| **CAP-01** | **WhatsApp Notifications** (BRD Sec 26) | Approved WhatsApp Business API Provider (e.g., Meta Cloud API, Gupshup, Interakt) | Dispatches to structured console logger and local database notification tray; falls back seamlessly to email notification. | Production WhatsApp Business API credentials & approved templates. | `CAPABILITY_REQUIRED` |
| **CAP-02** | **Indian Payment Gateway (UPI / Cards / NetBanking)** (BRD Sec 15) | Razorpay / Cashfree / Stripe India Merchant Account | Fully functional **Mock Payment Simulator** allowing instant sandbox checkout, UPI test flows, success/failure simulation, and webhook testing. | Live Merchant API Key, Secret, and Webhook Signing Secret. | `CAPABILITY_REQUIRED` |
| **CAP-03** | **Live Video Broadcasting & Conferencing** (BRD Sec 24, 25) | Zoom Video SDK / LiveKit / Agora / 100ms Cloud Infrastructure | Embedded WebRTC meeting room wrapper / direct calendar meeting URL integration. | Production Video SDK app credentials or Zoom OAuth server-to-server app keys. | `CAPABILITY_REQUIRED` |
| **CAP-04** | **Video Hosting, Streaming & Transcoding** (BRD Sec 7) | Cloudflare Stream / Mux / Bunny.net / AWS S3 + CloudFront | Direct HTML5 video streaming player supporting local/remote MP4, WebM, and HLS `.m3u8` playlists with custom playback controls. | Production Video CDN API Token & Storage bucket credentials. | `CAPABILITY_REQUIRED` |
| **CAP-05** | **Transactional Email Delivery** (BRD Sec 26) | Resend / AWS SES / SendGrid / Mailgun SMTP | Development Ethereal SMTP / Local in-memory mail previewer logging rendered HTML templates. | Production SMTP / API Key & verified sender domain DNS records. | `CAPABILITY_REQUIRED` |
| **CAP-06** | **SMS OTP Verification** (BRD Sec 4) | Twilio / Fast2SMS / Msg91 | Development bypass code / Fixed OTP (`123456`) in test environments. | Production SMS Gateway API credentials. | `CAPABILITY_REQUIRED` |

---

## 3. Explicit Out-of-Scope Items for Initial Release (BRD Section 52)

The following capabilities are explicitly classified as **OUT-OF-SCOPE** for the initial release to maintain architectural focus and avoid unnecessary complexity:

1. **Native Android Application** (Architecture supports shared API backend, but native Kotlin/Flutter app is reserved for Phase 2).
2. **Native iOS Application** (Architecture supports shared API backend, but native Swift/Flutter app is reserved for Phase 2).
3. **Hardware-Level DRM (Widevine / FairPlay)** (Architecture supports signed URLs and playback watermarking; hardware DRM deferred).
4. **AI Course Generation Engines** (Automated generation of video/curriculum via LLMs).
5. **AI Funnel Builder** (Drag-and-drop generative marketing funnels).
6. **AI Application Builder** (In-browser micro-app generative tools).
7. **Advanced AI Analytics & Predictive Modeling** (Complex machine learning predictive models).
8. **Advanced Server-Side Video Transcoding Clusters** (Deferred to managed video cloud providers like Cloudflare Stream).
9. **Advanced Recommendation Engines** (Graph-based collaborative filtering).
10. **Marketplace for Third-Party Instructor Onboarding & Payouts** (Platform initially operates for NGTA proprietary training business).
11. **International Complex Multi-Jurisdiction Tax & VAT Compliance** (Platform initially focuses on Indian GST & standard currency pricing).
12. **Multi-Country Legal Compliance Frameworks** (EU GDPR cookie consent banners included, but complex regional data residency deferred).
13. **Enterprise SAML / Okta SSO** (Standard email/password, OAuth, and role management included).
14. **Automated Bank Payouts for Affiliates** (Manual admin payout reconciliation ledger implemented; automated banking API payout deferred).
