# 01. Product Architecture Document

## 1. Executive Summary & Product Vision

**NextGen Testing Academy (NGTA) LMS** is a unified, commercial-grade Learning Management System and EdTech commerce platform. It merges the conversion efficacy of modern SaaS marketing, the seamless monetization of recurring memberships and direct course checkout, and the pedagogical depth of an advanced, interactive virtual classroom.

Rather than a disjointed collection of CRUD screens, NGTA LMS operates as an interconnected, event-driven ecosystem. A single action in one domain (e.g., purchasing a course or finishing a video lesson) seamlessly triggers cascading business reactions across gamification, community access, drip progression, certificate issuance, affiliate tracking, and automated multi-channel messaging.

```mermaid
graph TD
    subgraph Client Experience Layer
        Guest[Public Guest / Prospect]
        Learner[Enrolled Learner]
        Instructor[Instructor / Author]
        Staff[Support & Ops Staff]
        Admin[Super Administrator]
    end

    subgraph Channel & Presentation Layer
        PublicWeb[High-Converting Storefront & Landing Pages]
        LearnerHub[Personalized Learner Dashboard & Classroom]
        InstructorStudio[Curriculum Builder & Live Studio]
        AdminConsole[Command Center, Ops & Analytics]
    end

    subgraph Core Product Subsystems
        Commerce[Commerce & Subscriptions Engine]
        Learning[Learning Delivery & Drip Engine]
        Assessments[Assessments & Submissions Engine]
        LiveEvents[Live Classes & 1-on-1 Consultations]
        CommunitySocial[Community Channels & Messaging]
        Gamification[Points, Badges, Streaks & Challenges]
        Credentialing[Certificate Engine & Public QR Verifier]
        AutomationEngine[Event-Driven Automations & Webhooks]
        AnalyticsEngine[Business & Pedagogy Analytics]
        AffiliateEngine[Affiliate Tracking & Commission Engine]
    end

    subgraph Foundation & Data Infrastructure
        AuthRBAC[Auth & Granular RBAC Engine]
        StorageCDN[Asset Storage, DRM & Video CDN Bridge]
        DB[(PostgreSQL Primary Normalized DB)]
        EventBus[Event Emitter / Queue / Task Engine]
        AuditEngine[Immutable Audit Trail & Compliance Logger]
    end

    Guest --> PublicWeb
    Learner --> LearnerHub
    Instructor --> InstructorStudio
    Staff --> AdminConsole
    Admin --> AdminConsole

    PublicWeb --> Commerce
    LearnerHub --> Learning
    LearnerHub --> Assessments
    LearnerHub --> LiveEvents
    LearnerHub --> CommunitySocial
    LearnerHub --> Gamification
    LearnerHub --> Credentialing

    Commerce --> EventBus
    Learning --> EventBus
    Assessments --> EventBus
    LiveEvents --> EventBus
    CommunitySocial --> EventBus
    Gamification --> EventBus

    EventBus --> AutomationEngine
    EventBus --> AnalyticsEngine
    EventBus --> AffiliateEngine
    EventBus --> Credentialing
    EventBus --> AuditEngine

    Commerce --> DB
    Learning --> DB
    Assessments --> DB
    CommunitySocial --> DB
    Gamification --> DB
    AutomationEngine --> DB
    AnalyticsEngine --> DB
    AuthRBAC --> DB
    AuditEngine --> DB
```

---

## 2. Core Subsystems & Domain Boundaries

### 2.1 Public Storefront & Conversion Subsystem
- **High-Converting Landing Pages:** Dynamic hero, social proof widgets, outcome guarantees, curriculum preview, instructor bios, testimonials, and FAQ accordions.
- **Course Discovery & Filtering:** Faceted search across domains (e.g., Manual Testing, Automation, Selenium, Playwright, Cypress, JMeter, GenAI in Testing), difficulty levels, ratings, and price tiers.
- **Direct Checkout & Funnels:** Frictionless checkout supporting instantaneous enrollment upon successful payment verification.

### 2.2 Commerce, Payments & Subscriptions Subsystem
- **Multi-Gateway Support:** Tailored for Indian payment infrastructure (UPI, Credit/Debit Cards, Net Banking, Mobile Wallets) via gateways (e.g., Razorpay/Cashfree/Stripe architecture).
- **Flexible Monetization Models:**
  - One-time course purchases.
  - Multi-tier recurring memberships (`FREE`, `BASIC`, `PRO`, `PREMIUM`) with monthly/annual billing and trial periods.
  - 1-on-1 Consultation bookings (Paid and Free).
  - Standalone live workshops and webinars.
- **Promotions & Discount Engine:** Coupon codes with percentage/fixed discounts, start/end validity, max total usage, per-user usage limits, and minimum order values.
- **Order & Invoice Lifecycle:** Automatic invoice generation, order status management (`INITIATED`, `PENDING`, `SUCCESS`, `FAILED`, `REFUNDED`, `CANCELLED`), and automated refund processing.

### 2.3 Learning Delivery & Drip Engine Subsystem
- **Hierarchical Curriculum Organization:** `Course` $\rightarrow$ `Module` $\rightarrow$ `Chapter` $\rightarrow$ `Lesson` $\rightarrow$ `LearningResource`.
- **Multi-Format Content Support:** Video streaming, audio lectures, downloadable PDF guides, interactive markdown/rich text, and external references.
- **Intelligent Video Player:** Resumable playback, auto-tracking completion timestamps, playback speed controls, and video progress persistence.
- **Configurable Drip Content Scheduler:** Automated content unlocking based on:
  - Relative elapsed days from user enrollment date (e.g., Day 1, Day 7, Day 14).
  - Specific calendar release dates.
  - Prerequisite lesson/module completion gates.
  - Assessment passing gates.

### 2.4 Assessment & Evaluation Subsystem
- **Quiz Engine:**
  - Question types: Single Choice, Multiple Choice, True/False, Fill in the Blank, Short Answer.
  - Configurable parameters: Time limits, passing percentage threshold, maximum attempts, randomized questions, randomized answer options.
  - Results delivery: Immediate instant grading or delayed evaluation.
- **Assignment Engine:**
  - Rich assignment prompts and file attachment downloads.
  - Multi-file student submission uploads with notes.
  - Instructor review workbench: Inline feedback, mark assignment, approve/reject workflow, and resubmission requests.

### 2.5 Live Training & 1-on-1 Consultation Subsystem
- **Live Interactive Classes:** Webinars, cohort workshops, and live Q&A sessions with attendee capacity management, automated reminder notifications, and post-session recording access.
- **1-on-1 Expert Consultations:** Instructor availability calendar, booking slots, automated meeting links, rescheduling, cancellation, and reminder triggers.

### 2.6 Community & Real-Time Engagement Subsystem
- **Granular Spaces & Channels:** Channels mapped dynamically to Courses, Cohorts, Membership Tiers, or General Topics.
- **Rich Discussion Threads:** Posts, nested comments, replies, rich text, code snippets, file attachments, reactions (likes/emojis), and instructor pinned announcements.
- **Direct & Group Messaging:** Instructor-to-learner, learner-to-instructor, and peer-to-peer direct messaging with administrative permission controls.
- **Community Moderation:** Flagging, moderation queue, member muting, and automated spam filtering.

### 2.7 Gamification & Habit Loop Subsystem
- **Action-Triggered Points:** Automatic point accrual for lesson completions, course graduation, quiz scores, live class attendance, community contributions, and peer support.
- **Dynamic Badges & Achievements:** Rule-based badge unlocking with criteria checks and showcase profiles.
- **Leaderboards:** Real-time weekly, monthly, and all-time student rankings.
- **Daily Learning Streaks:** Streak tracking, streak freeze safeguards, and milestone rewards.
- **Structured Challenges:** Step-by-step multi-day challenges (e.g., *30-Day Selenium Automation Challenge*) with milestone verification, day-by-day task checklist, and completion badges.

### 2.8 Credentialing & Verification Subsystem
- **Automated Certificate Issuance:** Triggered automatically upon 100% course curriculum completion and passing required assessments.
- **Tamper-Proof Verification:** Unique Certificate UUID and dynamic QR code linking to a public, branded certificate verification web page.
- **Admin Certificate Studio:** Custom certificate template design, signature uploads, badge seals, re-issuance, and revocation management.

### 2.9 Event-Driven Automation & Notification Subsystem
- **No-Code Automation Builder:** Trigger $\rightarrow$ Condition $\rightarrow$ Multi-Action pipeline execution (e.g., *When learner enrolls $\rightarrow$ Send welcome email $\rightarrow$ Send WhatsApp message $\rightarrow$ Add to VIP community $\rightarrow$ Schedule day-3 check-in reminder*).
- **Multi-Channel Dispatcher:** Transactional email and WhatsApp API provider integration with template mapping, queue retries, and execution audit logs.

### 2.10 Affiliate & Partner Management Subsystem
- **Partner Portal:** Affiliate registration, admin review/approval, unique referral link generation, cookie/session attribution tracking.
- **Commission Calculation:** Configurable percentage/flat commission rates, commission ledger, conversion reporting, and payout status tracking (`PENDING`, `APPROVED`, `PAID`).

### 2.11 Analytics & Intelligence Subsystem
- **Learner Intelligence:** Retention curves, cohort progress velocity, drop-off hotspots, quiz failure item analysis, and daily active users (DAU).
- **Commercial Intelligence:** Gross revenue, net revenue, refunds, monthly recurring revenue (MRR), coupon impact, and affiliate ROI.
- **Export Engine:** High-fidelity data exports in CSV, Excel (XLSX), and PDF formats.

---

## 3. High-Level Architectural Principles

1. **Monolithic Core with Modular Domain Boundaries:** Clean separation of concerns with domain services, preventing microservice complexity while maintaining modular maintainability.
2. **Normalized Relational Data Model:** Zero duplicate sources of truth; strict foreign keys, atomic transactions, and ACID compliance for commerce and grading.
3. **Event-Driven Asynchronous Decoupling:** Long-running jobs (video processing, email/WhatsApp dispatch, certificate rendering, webhook handling) processed via background queues.
4. **Zero-Trust Security & Granular RBAC:** Server-side permission gates on every API route and mutation, scoped tenant/user context, and full immutable audit logging.
5. **Fast, Accessible, & Mobile-First UX:** Sub-second page loads, responsive custom layouts for desktop, tablet, and mobile, adhering to WCAG 2.1 AA accessibility standards.
