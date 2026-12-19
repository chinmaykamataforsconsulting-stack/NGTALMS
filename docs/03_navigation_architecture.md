# 03. Navigation Architecture Specification

## 1. Multi-Persona Navigation Paradigms

NGTA LMS employs distinct, tailored navigation paradigms optimized for each user persona rather than forcing a one-size-fits-all layout.

```mermaid
graph LR
    subgraph Navigation Shells
        PublicNav[Public Storefront Shell]
        LearnerNav[Learner App Shell]
        FocusNav[Distraction-Free Classroom Shell]
        StudioNav[Instructor Studio Shell]
        AdminNav[Command Center Shell]
    end

    GuestUser[Guest / Visitor] --> PublicNav
    LearnerUser[Learner] --> LearnerNav
    LearnerUser --> FocusNav
    InstructorUser[Instructor] --> StudioNav
    AdminUser[Super Admin / Ops] --> AdminNav
```

---

## 2. Navigation Schemes by Persona

### 2.1 Public & Storefront Navigation Scheme
- **Global Header (Sticky with blur backdrop):**
  - Brand Logo (NextGen Testing Academy).
  - Primary Navigation Links: *Courses*, *Workshops*, *Memberships*, *Consultations*, *Success Stories*, *About Us*.
  - Global Search Trigger (`Cmd/Ctrl + K` instant command palette).
  - Action Cluster: Currency Selector (INR `₹` / USD `$`), *Log In* (Ghost button), *Explore Courses* / *Get Started* (High-contrast primary CTA).
- **Global Footer (Comprehensive 5-Column layout):**
  - Academy Mission & Social Proof Badges.
  - Course Categories (Manual Testing, Selenium, Playwright, Cypress, JMeter, GenAI).
  - Learning Formats (Self-Paced, Live Workshops, 1-on-1 Mentorship, VIP Membership).
  - Verification & Trust (Certificate Verification, Privacy Policy, Terms of Service, Refund Policy).
  - Newsletter & Community Join Form.

### 2.2 Learner Experience Navigation Scheme
- **Top Application Bar:**
  - Sidebar Toggle (for expandable/collapsible desktop navigation).
  - Context Title / Dynamic Breadcrumbs.
  - Gamification Quick-HUD:
    - **Streak Badge:** Dynamic flame icon showing active consecutive learning days (e.g., `🔥 12 Days`).
    - **Point Counter:** Gem/Trophy badge displaying total reward points (e.g., `⚡ 1,450 XP`).
  - Notification Bell with unread badge count & interactive dropdown tray (Live class alerts, assignment feedback, community replies).
  - User Profile Menu: Avatar with status ring, Quick links (My Profile, Certificates, Billing, Dark/Light Mode toggle, Log Out).
- **Persistent Left Sidebar Navigation:**
  - **Core Hub:**
    - `Dashboard` (Home overview, continue learning card, today's schedule).
    - `My Courses` (Active enrollments, completed courses, bookmarked lessons).
    - `Live Sessions` (Upcoming webinars, workshops, past recordings).
    - `1-on-1 Consultations` (Booked mentorship slots, join video room).
  - **Community & Social:**
    - `Community Feed` (Global discussions, announcements, trending topics).
    - `Channels` (Course channels, cohort chat rooms).
    - `Direct Messages` (1-on-1 chats with instructors/peers).
  - **Growth & Recognition:**
    - `Daily Challenges` (30-Day automated testing roadmaps).
    - `Leaderboard` (Weekly rank, top performers).
    - `My Certificates` (Verified credentials, LinkedIn share buttons).
  - **Account:**
    - `Membership Plan` (Tier status, perks, billing).
    - `Order History` (Invoices, transaction receipts).
    - `Settings` (Preferences, notifications, password).

### 2.3 Distraction-Free Classroom / Course Player Navigation
When a learner enters a course player (`/app/learning/[courseSlug]`), the default application shell transforms into **Classroom Focus Mode**:
- **Minimal Top Bar:**
  - *Exit Classroom* button (returns smoothly to Learner Dashboard).
  - Course Title & Module Progress Indicator (`72% Complete`).
  - *Previous Lesson* and *Next Lesson* directional controls.
  - *Mark Complete & Continue* persistent primary CTA.
- **Collapsible Curriculum Drawer (Right/Left):**
  - Module accordions with lesson item status icons:
    - `✓ Completed` (Emerald checkmark)
    - `▶ Current / In Progress` (Active highlighted state with timestamp)
    - `🔒 Locked / Drip-Scheduled` (Lock icon with unlock countdown badge)
  - Interactive tabs within player: *Overview / Transcript*, *Resources & Code Downloads*, *Discussion & Q&A*, *Notes*.

### 2.4 Instructor Studio Navigation Scheme
- **Top Bar:** Quick switch between *Instructor Mode* and *Learner View*, Active Course Selector, Notification tray.
- **Sidebar Workflow:**
  - `Studio Dashboard` (Active students, revenue share, course ratings).
  - `Courses & Curriculum` (Course listing, Draft/Published states, Course Builder).
  - `Assignment Submissions` (Grading inbox with pending review counter).
  - `Live Studio` (Schedule and launch live broadcasts/webinars).
  - `Consultations Calendar` (Set working hours, view booked slots).
  - `Learner Roster` (Student progress matrix, drop-off analytics).
  - `Messages` (Direct student inquiry inbox).

### 2.5 Admin Command Center Navigation Scheme
- **Dense, High-Information Sidebar Grouping:**
  - **Executive:** `Dashboard`, `Real-Time Metrics`.
  - **Academics:** `Courses`, `Curriculum Approvals`, `Categories & Tags`, `Certificates & Templates`.
  - **Users & Staff:** `Learners Directory (360 Profile)`, `Instructors`, `Staff & Roles (RBAC)`.
  - **Commerce & Growth:** `Orders & Transactions`, `Refunds`, `Coupons & Promos`, `Membership Plans`, `Affiliates & Payouts`.
  - **Live & Community:** `Live Events`, `Consultation Bookings`, `Community Channels`, `Moderation Queue`.
  - **Automation & Comms:** `Automations Workflow Studio`, `Notification Logs (Email & WhatsApp)`, `Audit Logs`.
  - **System:** `Analytics & Export Reports`, `Branding & Theme Settings`, `Payment Gateway & API Keys`.

---

## 3. Dedicated Mobile Navigation & Responsive Strategy

Rather than simply scaling down the desktop interface, the mobile experience provides dedicated, ergonomic touch-first navigation.

```mermaid
graph TD
    subgraph Mobile Interface Topology
        MobileTop[Compact Top Header with Logo, Points HUD & Avatar]
        MobileViewport[Main Content Scrollable Stage]
        MobileBottomNav[Persistent Bottom Navigation Bar]
        MobileSheets[Swipeable Bottom Sheets for Filters/Curriculum]
    end

    MobileTop --> MobileViewport
    MobileViewport --> MobileBottomNav
    MobileBottomNav --> MobileSheets
```

### 3.1 Mobile Viewport Layout Strategy
1. **Persistent Mobile Bottom Bar (Learner App):**
   - **Home** (Dashboard & Continue Learning).
   - **Courses** (My Learning & Progress).
   - **Live** (Upcoming classes & webinars).
   - **Community** (Feed & Channel discussions).
   - **Profile** (Badges, Certificates, Settings).
2. **Swipeable Bottom Sheets:**
   - On mobile, curriculum navigation in the course player opens as an interactive, thumb-friendly bottom sheet rather than an awkward desktop sidebar.
   - Filter controls (category, price, difficulty) on storefront search appear via a swipe-to-dismiss bottom modal.
3. **Touch-Optimized Interactive Targets:**
   - Minimum tap target size of `48px x 48px` on all mobile interactive elements.
   - Horizontal swipe carousels for courses, achievements, and live session cards with snap points.
   - Native-feeling pull-to-refresh on community feed and dashboard notifications.

### 3.2 Responsive Breakpoint Matrix

| Breakpoint | Target Devices | Navigation Treatment |
|---|---|---|
| **`< 640px` (Mobile)** | Smart phones | Bottom Nav Bar + Slide-up Bottom Sheets + Floating Action Buttons |
| **`640px - 1023px` (Tablet)** | iPads & Tablets | Collapsible Slim Icon Sidebar + Top Bar + Responsive Multi-Column Grids |
| **`1024px - 1439px` (Laptop)** | Laptops & Standard Desktops | Full Expanded Sidebar Navigation + Breadcrumbs + Dual-Pane Views |
| **`≥ 1440px` (Ultra-Wide)** | High-Res Monitors | Max-width content containers (`max-w-7xl` / `max-w-screen-2xl`) with multi-column analytics panels |
