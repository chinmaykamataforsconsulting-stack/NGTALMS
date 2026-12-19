# 02. Information Architecture (IA) Specification

## 1. Global Taxonomy & Content Ontology

The Information Architecture for **NGTA LMS** organizes rich educational content, commerce objects, community channels, and assessment artifacts into a deterministic, highly structured hierarchical taxonomy.

```mermaid
graph TD
    subgraph Academic & Pedagogical Ontology
        Tenant[NextGen Testing Academy] --> Category[Domain Category e.g. Automation Testing]
        Category --> Course[Course e.g. Selenium Java Masterclass]
        Course --> Module[Module e.g. Core Framework Architecture]
        Module --> Chapter[Chapter e.g. Page Object Model]
        Chapter --> Lesson[Lesson e.g. Thread-Safe WebDriver Init]
        Lesson --> Resource[Resource: Video / PDF / Code / Audio]
        Lesson --> Quiz[Quiz Assessment]
        Lesson --> Assignment[Practical Assignment]
    end

    subgraph Membership & Entitlement Ontology
        MembershipPlan[Membership Plan e.g. NGTA All-Access]
        MembershipPlan --> TierFree[Free Tier]
        MembershipPlan --> TierBasic[Basic Tier]
        MembershipPlan --> TierPro[Pro Tier]
        MembershipPlan --> TierPremium[Premium VIP Tier]
        TierPremium --> IncludedCourses[Granted Courses]
        TierPremium --> IncludedLive[Live Classes & Workshops]
        TierPremium --> IncludedCommunity[Exclusive VIP Channels]
        TierPremium --> IncludedConsult[1-on-1 Consultation Credits]
    end

    subgraph Social & Community Ontology
        Community[Community Space]
        Community --> CourseChannel[Course Cohort Channel]
        Community --> TopicChannel[Subject Matter Channel]
        Community --> VIPChannel[Membership Tier Channel]
        CourseChannel --> Post[Discussion Post / Announcement]
        Post --> Comment[Comments & Code Reviews]
        Comment --> Reply[Nested Replies]
        Post --> Reaction[Reactions & Upvotes]
    end

    subgraph Gamification & Engagement Ontology
        GamificationSystem[Gamification Core]
        GamificationSystem --> PointRules[Point Triggers]
        GamificationSystem --> Badges[Skill & Completion Badges]
        GamificationSystem --> Streaks[Daily Activity Streaks]
        GamificationSystem --> Leaderboards[Global & Cohort Leaderboards]
        GamificationSystem --> Challenges[30-Day Challenge Milestones]
    end
```

---

## 2. Content Hierarchy & Relational Scope

### 2.1 Academic Structure
- **Category:** Top-level thematic cluster (e.g., *Manual Testing with AI*, *API & Microservices Testing*, *Selenium with Java*, *Playwright with TypeScript*, *Performance Testing with JMeter*, *Generative AI for QA*).
- **Course:** Complete educational product with standalone commercial metadata (Pricing, Banner, Thumbnail, Prerequisites, Learning Outcomes, Target Audience, FAQs).
- **Module:** High-level logical phase within a course (e.g., *Module 1: Foundations*, *Module 2: Advanced Design Patterns*). Supports drip scheduling rules.
- **Chapter:** Sub-thematic unit within a module grouping tightly related concepts.
- **Lesson:** The atomic unit of instruction containing:
  - *Primary Media:* Video (streaming HLS/MP4), Audio lecture, Markdown article, or PDF document.
  - *Downloadable Attachments:* Code repositories, starter kits, cheatsheets, slides.
  - *Formative Assessments:* Interactive in-lesson checks, formal end-of-lesson quizzes, or project assignments.
- **Learning Resource:** Reusable digital asset indexed in the academy media library (PDFs, downloadable archives, transcripts, external links).

### 2.2 Commercial & Entitlement Structure
- **Product Object:** Abstract billable entity mapped to either a Course, a Membership Plan, a Live Workshop Pass, or a Consultation package.
- **Pricing & Discounts:** Standard retail price, promotional discount price, coupon codes, bundle pricing rules.
- **Entitlement Gate:** Polymorphic authorization evaluator determining if a user has access to a lesson/channel/event based on:
  1. Direct one-off course purchase.
  2. Active subscription tier coverage.
  3. Free preview configuration.
  4. Drip release eligibility timestamp.
  5. Prerequisite achievement gate.

---

## 3. Global Sitemap & Path Topology

```
/ (Public Storefront)
├── /courses
│   ├── /courses (Catalog & Filter Grid)
│   └── /courses/[courseSlug] (Course Sales Landing Page & Curriculum)
├── /workshops
│   └── /workshops/[workshopSlug] (Live Workshop Sales Page)
├── /memberships (Pricing Tier Comparison & Benefits)
├── /consultations (Book 1-on-1 Strategy & Mentorship Sessions)
├── /instructors
│   └── /instructors/[instructorSlug] (Instructor Bio & Taught Courses)
├── /verify-certificate/[certificateId] (Public Certificate QR Verification Page)
├── /about (Academy Story & Teaching Philosophy)
├── /reviews (Student Success Stories & Testimonials)
├── /faq (Frequently Asked Questions)
├── /contact (Contact & Support)
│
├── /auth
│   ├── /auth/login (Email/Password & OTP Login)
│   ├── /auth/register (Learner Account Signup)
│   ├── /auth/forgot-password (Password Recovery Initiation)
│   ├── /auth/reset-password (Secure Token Password Reset)
│   └── /auth/verify-email (Email Verification Landing)
│
├── /checkout
│   ├── /checkout/[productType]/[productId] (Unified Checkout & Coupon Application)
│   └── /checkout/success (Order Confirmation & Instant Classroom Onboarding)
│
├── /app (Learner Portal - Authenticated)
│   ├── /app/dashboard (Personalized Dashboard, Streaks, In-Progress Courses)
│   ├── /app/learning
│   │   ├── /app/learning/my-courses (Enrolled Courses Grid)
│   │   └── /app/learning/[courseSlug] (Interactive Classroom & Video Player)
│   │       ├── /app/learning/[courseSlug]/lesson/[lessonId]
│   │       ├── /app/learning/[courseSlug]/quiz/[quizId]
│   │       └── /app/learning/[courseSlug]/assignment/[assignmentId]
│   ├── /app/live-sessions (Upcoming Live Classes, Webinars & Past Recordings)
│   ├── /app/consultations (My Booked 1-on-1 Sessions & Join Links)
│   ├── /app/community
│   │   ├── /app/community/feed (Global Activity Feed)
│   │   ├── /app/community/channels/[channelId] (Channel Discussions & Threads)
│   │   └── /app/community/posts/[postId] (Thread View & Nested Comments)
│   ├── /app/messages
│   │   ├── /app/messages (Inbox & Active Conversation List)
│   │   └── /app/messages/[threadId] (Direct & Group Chat Stage)
│   ├── /app/challenges
│   │   ├── /app/challenges (Browse 30-Day & Skill Challenges)
│   │   └── /app/challenges/[challengeId] (Daily Task Execution & Milestone Tracker)
│   ├── /app/leaderboard (Global & Cohort Rankings, Points Breakdown)
│   ├── /app/certificates (My Earned Certificates & PDF Download)
│   ├── /app/orders (Purchase History, Invoices & Receipt Download)
│   ├── /app/membership (Current Plan, Billing Cycle, Upgrade/Cancel)
│   └── /app/settings (Profile, Password, Notification Preferences, Timezone)
│
├── /instructor (Instructor Studio - Authenticated Instructors/Admins)
│   ├── /instructor/dashboard (Instructor Overview, Enrollments & Ratings)
│   ├── /instructor/courses (Course Management & Status Filter)
│   │   ├── /instructor/courses/new (Create Course Wizard)
│   │   └── /instructor/courses/[courseId]/builder (Curriculum Tree Builder)
│   │       ├── /instructor/courses/[courseId]/builder/module/[moduleId]
│   │       ├── /instructor/courses/[courseId]/builder/lesson/[lessonId]
│   │       ├── /instructor/courses/[courseId]/builder/quiz/[quizId]
│   │       └── /instructor/courses/[courseId]/builder/certificate-rules
│   ├── /instructor/submissions (Assignment Grading Queue & Review Tool)
│   ├── /instructor/live-classes (Schedule Live Classes & Webinars)
│   ├── /instructor/consultations (Availability Calendar & Booked Slots)
│   ├── /instructor/learners (Student Progress, Roster & Engagement)
│   └── /instructor/messages (Instructor-Student Communication)
│
└── /admin (Admin Command Center - Super Admin & Operations)
    ├── /admin/dashboard (Executive KPI Dashboard: Revenue, DAU, Completion)
    ├── /admin/learners (Learner Directory, Account Status & 360 Profile)
    ├── /admin/instructors (Instructor Onboarding, Approvals & Split)
    ├── /admin/courses (All Courses, Workflow Approvals & Publishing)
    ├── /admin/orders (Order Log, Transaction Lookup & Manual Refunds)
    ├── /admin/coupons (Discount Code Studio & Usage Limits)
    ├── /admin/memberships (Plan & Tier Configuration)
    ├── /admin/live-events (Global Live Events & Capacity Oversight)
    ├── /admin/consultations (Consultation Bookings & Global Calendar)
    ├── /admin/communities (Channel Management & Content Moderation Queue)
    ├── /admin/gamification (Points Rules, Badges, Challenges & Leaderboards)
    ├── /admin/certificates (Certificate Templates, Signatures & Revocation)
    ├── /admin/automations (Event-Driven Workflow Builder & Execution Logs)
    ├── /admin/affiliates (Affiliate Approvals, Tracking & Payout Ledger)
    ├── /admin/analytics (Custom Date Reports, Cohort Retention & Drop-offs)
    ├── /admin/reports (Download CSV/XLSX/PDF Data Reports)
    ├── /admin/team (Staff Directory, Role Assignment & Permission Grants)
    ├── /admin/audit-logs (Security & Operational Event Trail)
    └── /admin/settings (Academy Branding, Theme, Payment Gateways, SMTP, APIs)
```
