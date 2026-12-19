# 15. Governance-Required Decisions & Business Policy Alignment

## 1. Governance Protocol & Alignment Framework

In accordance with **BRD Section 49**, when architectural or business parameters require executive stakeholder alignment, they are documented explicitly under `GOVERNANCE_REQUIRED` without blocking autonomous engineering development. Sensible production defaults are provisioned to maintain execution momentum.

```mermaid
graph TD
    GovItem[Governance-Required Item] --> Eval[Evaluate Default Policy]
    Eval --> DocumentGov[Document in docs/15_governance_required_decisions.md]
    DocumentGov --> ApplyDefault[Apply Safe Standard Default in System Config]
    DocumentGov --> StakeholderReview[Stakeholder Signs Off / Customizes via Admin Settings]
```

---

## 2. Business & Commercial Policy Matrix

| Policy ID | Decision Area | Recommended Production Default | Alternative Options | Status |
|---|---|---|---|:---:|
| **GOV-01** | **Primary Payment Gateway Provider** | **Razorpay** (Standard for Indian UPI, Cards, NetBanking & Subscriptions) | Cashfree, Stripe India, PayU | `GOVERNANCE_REQUIRED` (Default applied in config) |
| **GOV-02** | **Default Currency & Localization** | **INR (`₹`)** with secondary multi-currency display (USD `$`) | Single Currency (INR only), Dynamic IP-based Geo-Currency | `GOVERNANCE_REQUIRED` (Default applied in config) |
| **GOV-03** | **Course Refund Policy Window** | **7 Days from purchase** with less than 20% course completion | 14 Days, 30 Days, Strictly Non-Refundable | `GOVERNANCE_REQUIRED` (Default applied in config) |
| **GOV-04** | **Default Affiliate Commission Rate** | **20% recurring/one-time** on successful referral conversions | 10%, 15%, Tiered by volume | `GOVERNANCE_REQUIRED` (Default applied in config) |
| **GOV-05** | **Default Quiz Passing Threshold** | **70% passing score** with maximum 3 attempts allowed | 80% passing score, Unlimited attempts | `GOVERNANCE_REQUIRED` (Default applied in config) |
| **GOV-06** | **Certificate Issuance Conditions** | **100% lesson progress AND all quizzes passed** with valid verification QR | 80% progress threshold, Optional quizzes | `GOVERNANCE_REQUIRED` (Default applied in config) |
| **GOV-07** | **Assignment Review SLA** | **48 Hours** from submission by instructor | 24 Hours, 72 Hours | `GOVERNANCE_REQUIRED` (Default applied in config) |
| **GOV-08** | **Membership Billing Cycles** | **Monthly (`₹1,499/mo`) & Annual (`₹12,999/yr` - 28% savings)** | Quarterly, Lifetime Access | `GOVERNANCE_REQUIRED` (Default applied in config) |

---

## 3. Technology Stack Governance Decision Record (ADR-001)

### Context & Decision
To satisfy the non-functional requirements (page load $< 2s$, API response $< 500ms$, robust type safety, zero-downtime database migrations, and responsive modern UX):

1. **Framework & Full-Stack Core:** **Next.js 14+ (App Router)** with **TypeScript**. Enables unified server-side rendering (SSR) for SEO-optimized storefront landing pages and fast, interactive client-side rendering (CSR) for the authenticated learner classroom.
2. **Styling & Design System:** **Tailwind CSS** configured with the custom **"NextGen Horizon"** token palette, Lucide icons, and accessible headless UI primitives (`@radix-ui/react-*`).
3. **Database & ORM:** **PostgreSQL** relational database with **Prisma ORM** for type-safe database access, automated migrations, and schema introspection.
4. **Authentication & Session Security:** Encrypted JWT stored in `HttpOnly`, `SameSite=Lax`, `Secure` cookies with role-based middleware guards.
5. **State Management & Data Fetching:** **TanStack Query (React Query)** for client-side caching, optimistic mutations, and real-time cache invalidation, paired with **Zustand** for global UI state (streaks, drawer states, theme).
6. **Testing Suite:** **Vitest** for unit/integration tests and **Playwright** for multi-browser end-to-end user acceptance tests.
