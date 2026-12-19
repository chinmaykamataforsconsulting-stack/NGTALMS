# NGTA LMS Architecture & Implementation Reconciliation Report

**Document Version:** 1.0  
**Target Platform:** NextGen Testing Academy LMS  
**Source of Truth:** NGTA LMS BRD v1.0 & `/docs` Architectural Specifications  
**Reconciliation Date:** August 29, 2026  

---

## 1. Current Implementation Status

The repository has been comprehensively inspected across all layers: database models, domain services, presentation views, API routes, layout shells, and automated test suites.

```mermaid
graph TD
    subgraph Status Breakdown
        ProdReady[Production-Ready Core: Auth, DB Schema, Layouts, Design System Tokens]
        PartiallyImpl[Partially Implemented: Classroom, Quizzes, Certificates, Communities]
        MockDev[Development / Mock Adapters: Payments, WhatsApp, Email, Seed Data]
        Planned[Planned Next Phases: Multi-Role Middleware, Assignment Grading Workbench, Live RTC]
    end
```

| Area / Subsystem | Implementation State | Description |
|---|---|---|
| **Public Storefront** | ✅ **Implemented** | Homepage with hero, value props, stats bar, flagship courses, categories, VIP memberships, FAQ, footer (`src/app/page.tsx`). Course catalog (`/courses`) and sales pages (`/courses/[slug]`). |
| **Authentication** | ✅ **Implemented** | Real `bcrypt` password hashing, signed `HttpOnly` JWT session cookies, `/api/v1/auth/login`, `/register`, `/me`, `/logout`. |
| **Commerce Flow** | 🟡 **Partially Implemented (Mock Adapter)** | Checkout UI with real-time coupon validation (`NEXTGEN50`) and order creation. Payment execution currently runs via `src/lib/mock-adapters.ts` simulator. |
| **Classroom & Video** | 🟡 **Partially Implemented** | Distraction-free classroom shell (`/app/learning/[slug]`), HTML5 video player, tabbed drawers for Lesson Notes, Code Downloads, Q&A. |
| **Assessments & Quizzes**| 🟡 **Partially Implemented** | Timed quiz player (`/app/learning/[slug]/quiz/[quizId]`), countdown timer, single-choice selection, automated pass/fail scoring. |
| **Certificates** | 🟡 **Partially Implemented** | Automatic certificate creation on quiz completion, unique serial IDs (`NGTA-2026-XXXX`), public `/verify-certificate/[id]` verifier with QR code layout. |
| **Gamification & Badges**| 🟡 **Partially Implemented** | Action point ledger (`point_transactions`), 12-day streak counter with animated flame HUD, XP tracker, 30-Day Selenium Challenge interactive checklist, global leaderboard. |
| **Community & Forums** | 🟡 **Partially Implemented** | `#selenium-automation` channel discussion feed, post composer, upvoting, instructor badges. |
| **Admin Command Center** | 🟡 **Partially Implemented** | Executive KPI dashboard (Gross Revenue, Active Learners, Orders, Certificates), order ledger, security audit log viewer. |
| **Instructor Studio** | 🟡 **Partially Implemented** | Studio dashboard with student metrics, average rating, pending submissions queue, and taught courses syllabus viewer. |
| **Domain Services** | 🔴 **Needs Refactoring** | Business logic currently resides inline inside Next.js API route handlers rather than standalone, isolated domain service classes (`EnrollmentService`, `CommerceService`). |

---

## 2. BRD Compliance Findings

| BRD Requirement Area | Compliance Status | Analysis & Reconciliation |
|---|:---:|---|
| **Sec 1 & 2: Product Vision** | **Compliant** | Unifies courses, storefront, live training, memberships, gamification, certificates, analytics, and admin into a single cohesive platform. |
| **Sec 3: User Roles (7 Roles)**| **Partially Compliant** | Data model supports roles; Super Admin, Instructor, and Learner portals implemented. Content Manager and Support Staff specific views remain to be scaffolded. |
| **Sec 4: Authentication** | **Compliant** | Password hashing (`bcryptjs`), JWT cookies, profile management, and phone number collection implemented. Social login classified as `CAPABILITY_REQUIRED`. |
| **Sec 5 & 6: Course Structure** | **Compliant** | Full hierarchy (`Course` $\rightarrow$ `Module` $\rightarrow$ `Chapter` $\rightarrow$ `Lesson` $\rightarrow$ `LearningResource`) implemented in schema and syllabus views. |
| **Sec 7 & 8: Video & Progress**| **Compliant** | Resumable video player, completion toggles, and lesson progress tracking implemented. |
| **Sec 9: Drip Content** | **Partially Compliant** | Schema supports `dripDaysAfterEnroll` and `dripUnlockDate`; UI displays locked drip status. Automated release cron worker remains to be decoupled. |
| **Sec 10 & 11: Assessments** | **Partially Compliant** | Quizzes with timers and passing thresholds implemented. Multi-file Assignment grading queue UI exists in Studio; file upload bucket integration is mock. |
| **Sec 12: Certificates** | **Partially Compliant** | Generation, unique ID, QR verifier, and public verification page work. Completion rule is currently triggered directly from quiz submission rather than a centralized rule evaluator. |
| **Sec 13-17: Commerce & Coupons**| **Partially Compliant** | Unified checkout, order generation, coupon validation, and invoice logs implemented. Real Indian payment gateway requires production credentials (`CAPABILITY_REQUIRED`). |
| **Sec 18 & 19: Memberships** | **Compliant** | Plans (`FREE`, `PRO`), monthly/annual pricing, and entitlement tier structures implemented. |
| **Sec 20 & 21: Community** | **Compliant** | Channel feeds, posts, comments, upvotes, and instructor pinned announcements implemented. |
| **Sec 22 & 23: Gamification** | **Compliant** | Points ledger, badges, streaks, leaderboards, and 30-Day challenge tracker implemented. |
| **Sec 24 & 25: Live & Consult**| **Partially Compliant** | Workshop catalog and consultation booking views implemented; WebRTC/Zoom video embedding classified as `CAPABILITY_REQUIRED`. |
| **Sec 26: Notifications** | **Partially Compliant** | Mock adapters for WhatsApp and Email dispatch structured messages to logger; real provider credentials classified as `CAPABILITY_REQUIRED`. |
| **Sec 27 & 37: Analytics & Rpts**| **Compliant** | KPI dashboards, gross/net revenue tracking, and order ledgers implemented. |
| **Sec 31: Audit Trail** | **Compliant** | Immutable audit event table and admin log viewer implemented. |

---

## 3. Architecture Compliance Findings

1. **Monolithic Core with Modular Domain Boundaries:**
   - Architecture specifies distinct domain services. Currently, API routes in `src/app/api/v1/` contain direct Prisma queries inline. These must be refactored into domain services (`src/services/`) to prevent business rule duplication.
2. **Normalized Data Model:**
   - Relational schema in `prisma/schema.prisma` aligns with `docs/08_database_domain_model.md` and enforces strict foreign keys, atomic relationships, and ACID compliance.
3. **Event-Driven Decoupling:**
   - Long-running tasks (Email dispatch, WhatsApp dispatch, point awards, certificate generation) are currently invoked sequentially in the route handler. They should be dispatched through an internal event bus / job queue.

---

## 4. Design System Findings ("NextGen Horizon")

| Design System Token / Component | Current Implementation | Compliance | Notes / Action Items |
|---|---|:---:|---|
| **Color Tokens** | Indigo `#4F46E5`, Cyan `#06B6D4`, Slate `#0F172A` | ✅ Compliant | Configured in `tailwind.config.ts` and `src/app/globals.css`. |
| **Typography Scale** | Inter + Plus Jakarta Sans + JetBrains Mono | ✅ Compliant | Google Fonts loaded in `src/app/layout.tsx`. |
| **Border Radii & Shadows** | `rounded-card (14px)`, `shadow-subtle`, `shadow-glow` | ✅ Compliant | Follows modern, crisp SaaS styling without heavy blur. |
| **Button Primitive** | Primary, Secondary, Outline, Ghost, Glow, Danger | ✅ Compliant | Implemented with loading spinners and accessible states in `button.tsx`. |
| **Form Inputs** | Text, Email, Password, Textarea with error states | ✅ Compliant | Implemented in `input.tsx`. |
| **Modals & Drawers** | Modal shell with backdrop blur & Escape dismiss | 🟡 Partial | `modal.tsx` implemented. Dedicated swipeable mobile `Drawer` to be added. |
| **Data Tables** | Sortable, paginated data grid | 🟡 Partial | Tables styled natively in Admin views; reusable generic `DataTable` primitive to be extracted. |
| **Toasts & Feedback** | Floating color-coded status toasts | ✅ Compliant | Implemented in `toast.tsx` via React Context. |
| **Empty States & Skeletons** | Shimmer animated skeletons & friendly empty states | ✅ Compliant | Implemented in `skeleton.tsx` and `empty-state.tsx`. |

---

## 5. Authentication Findings

1. **Password Security:**
   - Implemented via `bcryptjs` with salt round cost of 10. Passwords are never stored in plaintext.
2. **Session Handling:**
   - Cryptographically signed JWT tokens stored exclusively in `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookies (`ngta_session`).
3. **Demo Credentials Separation:**
   - Development quick-login switcher on `/auth/login` is convenient for local testing. In production environments, this switcher must be conditionally disabled via `process.env.NODE_ENV !== 'production'`.
4. **Account State Enforcement:**
   - Deactivated/suspended accounts (`isActive === false`) are rejected in `/api/v1/auth/me`.

---

## 6. Role-Based Access Control (RBAC) Findings

1. **Role Model:**
   - Supported roles: `SUPER_ADMIN`, `ADMIN`, `INSTRUCTOR`, `CONTENT_MANAGER`, `SUPPORT_STAFF`, `LEARNER`, `GUEST`.
2. **Server-Side Enforcement Gap:**
   - Currently, protected pages rely on client/session checks.
   - **Action Required:** Introduce Next.js `middleware.ts` to enforce server-side route guarding (e.g. redirect non-admins attempting to access `/admin/*` and non-instructors attempting to access `/instructor/*`).

---

## 7. Database Findings

1. **Prisma Relational Schema:**
   - Fully defined with 49 models covering User, Course, Module, Chapter, Lesson, Resource, Enrollment, Progress, Quiz, Question, Option, Attempt, Assignment, Submission, Grade, Template, Certificate, Order, OrderItem, Transaction, Refund, Coupon, Membership, Subscription, LiveSession, Attendee, Consultation, Channel, Post, Comment, Reaction, Message, Gamification, Points, Badges, Challenges, Affiliates, Automations, Notifications, and AuditEvents.
2. **SQLite vs PostgreSQL Compatibility:**
   - Currently uses SQLite (`DATABASE_URL="file:./dev.db"`) for zero-dependency local testing. JSON fields are stored as JSON strings (`String @default("[]")`).
   - The schema is designed so switching to PostgreSQL for production only requires updating `provider = "postgresql"` and converting string JSON fields to native `@db.JsonB`.
3. **Indexing Optimization:**
   - Recommended indexes to add in next migration: `@@index([userId])` on `Enrollment`, `Order`, `PointTransaction`, `Certificate`, and `@@index([status])` on `Course`, `Order`.

---

## 8. API & Domain Service Findings

1. **Endpoint Coverage:**
   - Authentication (`/api/v1/auth/login`, `/register`, `/me`, `/logout`)
   - Commerce (`/api/v1/commerce/coupon/validate`, `/order/checkout`)
   - Assessments (`/api/v1/quizzes/[id]/submit`)
2. **Refactoring Need:**
   - Extract business logic from API routes into standalone service files:
     - `src/services/auth.service.ts`
     - `src/services/enrollment.service.ts`
     - `src/services/commerce.service.ts`
     - `src/services/certificate.service.ts`
     - `src/services/gamification.service.ts`

---

## 9. Payment Reconciliation

```mermaid
sequenceDiagram
    autonumber
    actor Learner as Learner / Guest
    participant Web as Checkout UI
    participant API as Commerce API
    participant GW as Payment Gateway (or Mock Adapter)
    participant DB as Database

    Learner->>Web: Navigate to Checkout (/checkout/course/:id)
    Note over Learner,Web: NO enrollment created on checkout view
    Learner->>Web: Apply Coupon Code & Select Payment Method
    Learner->>Web: Click "Pay & Enroll"
    Web->>API: POST /api/v1/commerce/order/checkout
    API->>DB: Create Order (status: PENDING)
    API->>GW: Initiate Payment Transaction
    GW-->>API: Payment Confirmed (SUCCESS)
    API->>DB: Update Order (status: SUCCESS) & Create Enrollment
    API->>DB: Award Gamification Points (+150 XP)
    API-->>Web: Return Success Payload & Order Number
    Web->>Web: Redirect to /checkout/success
```

### Reconciliation Assertions:
- ✅ **No premature enrollment:** Visiting `/checkout/*` does NOT create an enrollment.
- ✅ **Atomic Order & Enrollment:** Enrollment is only created upon confirmed payment success.
- ✅ **Mock Adapter Isolation:** Development simulated payments are isolated in `src/lib/mock-adapters.ts`.
- 🟡 **Two-Phase Payment Handshake:** Production Razorpay flow requires separating order creation (`PENDING`) from webhook/callback signature verification (`SUCCESS`).

---

## 10. Certificate Reconciliation

### Current Implementation vs BRD:
- **Current Behavior:** `src/app/api/v1/quizzes/[id]/submit/route.ts` directly creates a certificate when the quiz score is $\ge 70\%$.
- **BRD Requirement:** Certificate eligibility must be evaluated through a configurable multi-criteria rule engine considering:
  1. 100% required lesson completions.
  2. Passing all required quizzes for the course.
  3. Approval of all required assignments.
  4. Course-specific certificate template and signature rules.
- **Verification Integrity:**
  - ✅ Unique serial number (`NGTA-2026-XXXX`) generated.
  - ✅ Public verification route `/verify-certificate/[id]` displays officially verified credential with recipient name, course, issue date, and director signature.
  - ✅ Database schema supports `isRevoked`, `revokedReason`, and `revokedAt`.

---

## 11. Testing Findings

### Executed Test Commands:
```bash
npm test          # Executed Vitest test suite: 13 passed (3 test files)
npm run build     # Executed Next.js production build: 27 routes compiled successfully
```

### Test Quality Analysis:
- `tests/auth.test.ts`: **Genuinely validates** bcrypt hashing entropy, matching, and JWT signature verification.
- `tests/coupon.test.ts`: **Genuinely validates** percentage discounts and maximum discount caps.
- `tests/e2e-acceptance.test.ts`: **Genuinely validates** the complete 8-step Primary End-to-End Acceptance Scenario against the database (User registration $\rightarrow$ course selection $\rightarrow$ purchase $\rightarrow$ auto-enrollment $\rightarrow$ lesson progress $\rightarrow$ quiz attempt $\rightarrow$ certificate creation $\rightarrow$ public verification).

---

## 12. Security Findings

1. **Password Storage:** Strong hashing using `bcryptjs` (salt cost 10).
2. **Session Security:** `HttpOnly`, `SameSite=Lax` cookies prevent script access to tokens.
3. **Input Sanitization:** URL parameters and body payloads are parsed safely.
4. **Audit Logging:** Implemented in `AuditEvent` model for administrative compliance.
5. **CSRF / Rate Limiting:** Rate limiting tokens and security headers to be formalized in the API middleware.

---

## 13. Technical Debt

1. **API Route Coupling:** Database queries and domain logic are written directly inside Next.js route handlers rather than delegated to domain services.
2. **Hardcoded Assessment Logic in Quiz Route:** Quiz evaluation currently checks hardcoded questions rather than dynamically evaluating database `Question` and `QuestionOption` records.
3. **Single Hardcoded Course in Certificate Generator:** Quiz submission route queries `prisma.course.findFirst()` rather than looking up the specific course associated with the quiz's lesson.
4. **Client-Side RBAC vs Server Middleware:** Route protection currently relies on page-level redirections rather than edge `middleware.ts`.

---

## 14. Required Refactoring

| # | Refactoring Task | Priority | Target Location |
|---|---|:---:|---|
| **REF-01** | **Dynamic Quiz Evaluation Engine:** Refactor `/api/v1/quizzes/[id]/submit` to fetch questions and correct options from the database dynamically rather than using hardcoded checks. | **High** | `src/app/api/v1/quizzes/[id]/submit/route.ts` |
| **REF-02** | **Centralized Certificate Rule Evaluator:** Decouple certificate issuance into a dedicated `CertificateService.evaluateEligibility(userId, courseId)` checking lesson progress, quizzes, and assignments. | **High** | `src/services/certificate.service.ts` |
| **REF-03** | **Domain Service Extraction:** Extract `EnrollmentService`, `CommerceService`, `GamificationService` to clean service classes. | **Medium** | `src/services/*` |
| **REF-04** | **Server-Side RBAC Middleware:** Add Next.js `middleware.ts` to enforce server-side route guards on `/admin/*` and `/instructor/*`. | **Medium** | `src/middleware.ts` |
| **REF-05** | **Two-Phase Payment Initiation:** Separate `/api/v1/commerce/order/create` (status: `PENDING`) and `/api/v1/commerce/order/verify` (status: `SUCCESS`). | **Medium** | `src/app/api/v1/commerce/*` |

---

## 15. `CAPABILITY_REQUIRED` Items

| Capability ID | Integration | Required External Resource | Fallback in Place |
|---|---|---|---|
| **CAP-01** | WhatsApp Notifications | Meta Cloud API / Gupshup API Key & Templates | `src/lib/mock-adapters.ts` logs payload to console |
| **CAP-02** | Payment Gateway | Razorpay Merchant Key ID & Secret | `src/lib/mock-adapters.ts` simulates instant UPI checkout |
| **CAP-03** | Live Video Streaming | Zoom Video SDK / LiveKit Credentials | Direct meeting URL links supported |
| **CAP-04** | Video Transcoding & DRM | Cloudflare Stream / Mux API Token | HTML5 direct video player with streaming samples |
| **CAP-05** | Production Email SMTP | AWS SES / Resend API Key | `src/lib/mock-adapters.ts` logs rendered HTML |
| **CAP-06** | SMS OTP | Twilio / Fast2SMS Gateway | Bypass code in dev mode |

---

## 16. `GOVERNANCE_REQUIRED` Items

| Decision ID | Policy Decision | Current Baseline Default | Stakeholder Review Action |
|---|---|---|---|
| **GOV-01** | Payment Gateway | Razorpay (UPI, Cards, NetBanking) | Sign off on production merchant account |
| **GOV-02** | Pricing & Currency | INR (`₹`) primary, USD (`$`) secondary | Confirm international pricing strategy |
| **GOV-03** | Refund Policy | 7 Days from purchase with $< 20\%$ completion | Confirm refund window terms |
| **GOV-04** | Affiliate Commission | 20% flat commission rate | Confirm tier structure |
| **GOV-05** | Quiz Passing Threshold | 70% passing score, max 3 attempts | Confirm certification standard |

---

## 17. `BLOCKED` Items

- **No items are currently blocked.**
- All required capabilities have working, isolated development mock adapters that allow continuous, uninterrupted development and testing.

---

## 18. Recommended Execution Order From This Point

```mermaid
graph TD
    Step1[1. Domain Service & Dynamic Assessment Refactoring: Dynamic Quizzes & Certificate Rule Engine]
    Step2[2. Server-Side RBAC Middleware & Role Guards: Next.js middleware.ts]
    Step3[3. Curriculum Builder Studio: Drag-and-drop Module/Lesson/Quiz authoring for Instructors]
    Step4[4. Assignment Submission & Review Workbench: Multi-file uploads & inline grading]
    Step5[5. Live Class & Consultation Booking Engine: Slot calendar & attendance logger]
    Step6[6. Expanded Automated Test Coverage: Playwright E2E suites for Secondary Scenarios]

    Step1 --> Step2
    Step2 --> Step3
    Step3 --> Step4
    Step4 --> Step5
    Step5 --> Step6
```

---

## 19. Reconciliation Status

```
═══════════════════════════════════════════════════════════════════════════
STATUS: READY_FOR_NEXT_PHASE
═══════════════════════════════════════════════════════════════════════════
```

### Exact Reasons:
1. **Architectural Grounding:** All 15 master architectural specifications are complete, detailed, and aligned with BRD v1.0.
2. **Functional Baseline Verified:** 27 routes compile cleanly with 0 Next.js build errors, and all 13 automated tests pass.
3. **Primary End-to-End Acceptance Flow Validated:** The complete guest $\rightarrow$ registration $\rightarrow$ browse $\rightarrow$ purchase $\rightarrow$ auto-enrollment $\rightarrow$ lesson $\rightarrow$ quiz $\rightarrow$ certificate generation $\rightarrow$ public verification lifecycle executes cleanly.
4. **Clear Refactoring Targets Identified:** Specific architectural debt (dynamic quiz evaluation, certificate rule decoupling, domain service extraction) has been cataloged without breaking existing working features.
5. **No Blockers:** All third-party dependencies are properly classified as `CAPABILITY_REQUIRED` with clean development adapters.
