# 12. Implementation Roadmap & Technical DAG

## 1. Technical Dependency DAG (Directed Acyclic Graph)

The implementation sequence is structured as an interconnected dependency DAG to guarantee solid foundations before UI and domain orchestration are constructed.

```mermaid
graph TD
    Phase0[Phase 0: Scaffold, Architecture & Database Foundation] --> Phase1[Phase 1: Design System, Tokens & Layout Shells]
    Phase0 --> Phase2A[Phase 2A: Authentication & RBAC Engine]
    Phase1 --> Phase3[Phase 3: Public Storefront & Discovery Views]
    Phase2A --> Phase4[Phase 4: Course Management & Curriculum Studio]
    Phase4 --> Phase5[Phase 5: Media Player, Drip Engine & Classroom Player]
    Phase5 --> Phase6[Phase 6: Assessments, Quizzes & Assignment Grading]
    Phase6 --> Phase7[Phase 7: Certificate Engine & Public QR Verifier]
    Phase0 --> Phase8[Phase 8: Commerce, Orders, UPI/Card Checkout & Coupons]
    Phase8 --> Phase9[Phase 9: Recurring Memberships & Entitlement Gates]
    Phase2A --> Phase10[Phase 10: Live Sessions & 1-on-1 Consultations]
    Phase2A --> Phase11[Phase 11: Community Channels, Discussions & Messaging]
    Phase5 --> Phase12[Phase 12: Gamification, Streaks, Badges & 30-Day Challenges]
    Phase8 --> Phase13[Phase 13: Event Automations & Multi-Channel Notifications]
    Phase8 --> Phase14[Phase 14: Affiliates & Analytics Dashboards]
    Phase14 --> Phase15[Phase 15: Admin Command Center & Audit Trails]
    Phase7 --> Phase16[Phase 16: Comprehensive E2E Verification & Release]
    Phase9 --> Phase16
    Phase12 --> Phase16
    Phase15 --> Phase16
```

---

## 2. Phased Implementation Breakdown

### Phase 0: Project Scaffold & Infrastructure Setup
- Initialize modern full-stack web application structure (Next.js / React, TypeScript, Tailwind CSS, Prisma ORM, PostgreSQL).
- Configure environment variables, database connection pooling, Docker setup, and linting/formatting rules (`ESLint`, `Prettier`).
- Setup testing runner infrastructure (`Vitest`, `Playwright`).

### Phase 1: Design System & Core Shell Layouts
- Implement "NextGen Horizon" design tokens in Tailwind configuration (Colors, Typography, Radii, Shadows).
- Build Layer 1 & 2 UI Component Library (Buttons, Inputs, Selects, Modals, Drawers, Toasts, Badges, Tabs, Data Tables, Skeletons, Empty States).
- Implement responsive layout shells: Public Shell, Learner App Shell, Distraction-Free Classroom Shell, Instructor Studio Shell, Admin Shell, and Mobile Bottom Navigation.

### Phase 2: Authentication, Profile & RBAC Security Engine
- Implement user registration, email/password login, password recovery, and email verification.
- Implement secure HttpOnly JWT cookie session management with role-based permission middleware.
- Build Learner & Instructor Profile management views with avatar uploads and timezone preferences.

### Phase 3: Public Storefront, Catalog & Landing Pages
- Build high-converting Public Homepage with dynamic hero, social proof, course carousel, outcomes, testimonials, and FAQs.
- Build Course Catalog with multi-faceted search (Category, difficulty, rating, price).
- Build Course Sales Landing Page with curriculum syllabus accordion, trailer video modal, instructor bio, and instant checkout CTA.
- Build Workshop & Membership sales landing pages.

### Phase 4: Course Authoring & Curriculum Studio
- Build Instructor Course Management dashboard with draft/review/published state transitions.
- Build interactive drag-and-drop Curriculum Tree Builder (`Course` $\rightarrow$ `Module` $\rightarrow$ `Chapter` $\rightarrow$ `Lesson`).
- Implement resource attachment uploader (PDF guides, code repositories).

### Phase 5: Classroom Video Player & Drip Progression Engine
- Build distraction-free Classroom Player with resumable video streaming, playback speed controls, and lesson notes editor.
- Implement progressive completion tracking (video progress timestamps, mark completed state).
- Implement Drip Content Scheduler (unlocking based on days after enrollment, specific dates, or prerequisite completion).

### Phase 6: Assessments, Quizzes & Assignment Grading
- Build Quiz Engine supporting 5 question types (Single Choice, Multiple Choice, True/False, Fill Blank, Short Answer), timers, and randomized questions/options.
- Build Student Quiz interface with score cards and pass/fail criteria.
- Build Assignment Submission workflow with multi-file uploader.
- Build Instructor Grading Queue with inline feedback and Approve/Reject/Revision tools.

### Phase 7: Automated Certificate Engine & Public QR Verifier
- Build certificate issuance trigger (auto-generated on 100% course completion and passing required quizzes).
- Implement unique certificate number generator and PDF generation pipeline.
- Build public `/verify-certificate/[id]` landing page rendering official verification badge and details.
- Build Admin Certificate Template Studio with custom signature and seal uploader.

### Phase 8: Commerce Engine, Orders & UPI/Card Payments
- Build unified Checkout workflow with subtotal, tax calculation, and real-time coupon code validator.
- Integrate payment gateway architecture supporting Indian payment methods (UPI, Cards, Net Banking, Wallets) via secure webhooks.
- Build Order History and tax invoice receipt PDF generator.
- Implement Admin Order ledger and refund processing workbench.

### Phase 9: Recurring Memberships & Tiered Entitlements
- Build Membership Plan configurator (`FREE`, `BASIC`, `PRO`, `PREMIUM`).
- Implement recurring subscription billing cycles (Monthly / Annual).
- Implement Entitlement Gate middleware unlocking courses, live sessions, and VIP community channels based on active tier.

### Phase 10: Live Sessions & 1-on-1 Consultation Booking
- Build Live Class Scheduler (Webinars, Workshops, Q&As) with capacity tracking.
- Implement live session registration, calendar `.ics` invites, and recording archive player.
- Build 1-on-1 Consultation Booking calendar with instructor availability slots, timezones, and meeting room integration.

### Phase 11: Community Spaces, Discussions & Direct Messaging
- Build Community Channel feeds linked to courses, cohorts, memberships, and topics.
- Implement rich posts, code snippets, nested comments, replies, upvotes, and instructor pinned announcements.
- Build real-time Direct Messaging inbox between instructors and learners.
- Build Admin Community Moderation queue for flagged content.

### Phase 12: Gamification, Streaks, Badges & 30-Day Challenges
- Implement action-based XP point ledger (Lesson completion, quiz passing, live attendance, community help).
- Implement Daily Learning Streak counter with flame HUD and streak milestone alerts.
- Build Badge unlocking engine with showcase profile trophies.
- Build Global and Cohort Leaderboards (Weekly, Monthly, All-time).
- Build 30-Day Automated Testing Challenge tracker with daily milestone checklists.

### Phase 13: Event Automations & Multi-Channel Notifications
- Build No-Code Workflow Automation Engine (Trigger $\rightarrow$ Conditions $\rightarrow$ Multi-Action execution).
- Implement Transactional Email dispatch with responsive templates.
- Implement WhatsApp Business API provider dispatcher with queue retries and error logging.

### Phase 14: Affiliates, Business Intelligence & Reporting
- Build Affiliate Partner portal with unique referral links and conversion tracking cookies.
- Implement tiered affiliate commission calculation and payout ledger.
- Build Business & Learning Analytics dashboards (Gross/Net revenue, MRR, student retention, course drop-off funnels).
- Build one-click CSV / XLSX / PDF export engine for all operational datasets.

### Phase 15: Admin Command Center, Team RBAC & Audit Trails
- Build Super Admin Executive Dashboard and Learner 360 Profile drawer.
- Build Team Management view for inviting staff and assigning RBAC permissions.
- Implement immutable security and operational audit trail logging.
- Build Academy System & Branding customizer (Logo, theme colors, payment keys, SMTP settings).

### Phase 16: Comprehensive Testing, Hardening & Release
- Execute full automated test suite (Unit tests, API integration tests, and Playwright E2E acceptance tests).
- Perform security audits, input sanitization checks, and performance load profiling.
- Generate final Project Completion Report and deployment documentation.
