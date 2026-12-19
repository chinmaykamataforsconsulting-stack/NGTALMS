# 06. Page Inventory & Route Matrix

## 1. Inventory Summary

This catalog enumerates all routes, pages, and interactive views across the NGTA LMS ecosystem.

```mermaid
graph TD
    Root[NGTA LMS Platform]
    Root --> PublicPages[Public Storefront & Discovery - 12 Views]
    Root --> AuthPages[Authentication & Security - 5 Views]
    Root --> LearnerPages[Learner Experience & Classroom - 14 Views]
    Root --> InstructorPages[Instructor Studio & Grading - 8 Views]
    Root --> AdminPages[Admin Command Center & Operations - 18 Views]
```

---

## 2. Exhaustive Route Inventory

### 2.1 Public & Storefront Routes (Unauthenticated / Guest)

| Route Path | Page Title | Key Sections & UI Components | Access Level |
|---|---|---|---|
| `/` | NGTA LMS - Next-Gen QA & SDET Academy | Hero section, Dual CTAs, Value Proposition, Featured Course Carousel, Category Grid, Instructor Showcase, Live Training Banner, VIP Membership Pitch, Testimonials & Case Studies, Social Proof Bar, FAQ Accordion, Final CTA Banner, 5-Column Footer | Public |
| `/courses` | Explore Courses & Programs | Search filter bar, Multi-faceted category sidebar, Difficulty filters, Price range slider, Course Card Grid, Sorting dropdown, Pagination | Public |
| `/courses/[slug]` | [Course Title] - Comprehensive Syllabus & Enrollment | Sticky Enrollment Bar, Course Hero with Trailer Video, Curriculum Accordion (Modules/Lessons), Instructor Bio, Target Audience, Prerequisites, Included Resources, Student Reviews, Pricing Box, Checkout CTA | Public |
| `/workshops` | Live Intensive Testing Workshops | Upcoming live bootcamp schedule, Syllabus, Live Q&A format description, Seat capacity countdown, Pricing & Enrollment | Public |
| `/workshops/[slug]` | [Workshop Title] - Live Bootcamp Registration | Workshop schedule, Agenda by time slot, Instructor background, Ticket tiers, Register CTA | Public |
| `/memberships` | All-Access VIP Membership Plans | Tier comparison table (`FREE`, `BASIC`, `PRO`, `PREMIUM`), Feature matrix checklist, Monthly/Annual billing toggle, Plan CTA buttons, Membership FAQ | Public |
| `/consultations` | 1-on-1 SDET & Career Mentorship | Mentorship topics, Instructor list, Booking process explanation, Free vs Paid slot details | Public |
| `/instructors/[slug]` | Instructor Profile - [Instructor Name] | High-res photo, Bio, Career credentials, Taught courses list, Average student rating, Student testimonials | Public |
| `/verify-certificate/[id]` | Official Certificate Verification | Tamper-proof credential verification badge, Student Name, Course Completed, Issue Date, Instructor Signature, Academy Seal, Download PDF button | Public |
| `/about` | About NextGen Testing Academy | Academy mission, Engineering-first pedagogy, Founder note, Stats (10,000+ engineers trained) | Public |
| `/faq` | Frequently Asked Questions | Categorized accordion (Enrollment, Payments, Live Classes, Certificates, Memberships, Refunds) | Public |
| `/contact` | Contact Academy Support | Support inquiry form, WhatsApp direct link, Email, Office address, Response time commitment | Public |

### 2.2 Authentication & Onboarding Routes

| Route Path | Page Title | Key Sections & UI Components | Access Level |
|---|---|---|---|
| `/auth/login` | Log In to NGTA LMS | Email & Password form, Show/hide password, Remember me checkbox, Forgot password link, Social login buttons, Register redirect | Public |
| `/auth/register` | Create Learner Account | Full name, Email, Phone number, Password with strength meter, Terms agree checkbox, Instant Signup button | Public |
| `/auth/forgot-password` | Reset Your Password | Email entry form, Send recovery link button, Back to login link | Public |
| `/auth/reset-password` | Set New Password | New password input, Confirm password input, Token validation banner, Update password button | Public (with token) |
| `/auth/verify-email` | Verify Email Address | Verification status spinner, Success confirmation card, Auto-redirect countdown to dashboard | Public (with token) |

### 2.3 Checkout & Commerce Routes

| Route Path | Page Title | Key Sections & UI Components | Access Level |
|---|---|---|---|
| `/checkout/[type]/[id]` | Secure Checkout | Order summary card, Pricing breakdown (Subtotal, Tax, Discount), Coupon application input with real-time validator, Payment method selector (UPI, Card, NetBanking, Wallets), Secure Pay CTA | Authenticated |
| `/checkout/success` | Order Confirmed & Enrolled | Order receipt summary, Transaction ID, Direct "Go to Course" CTA, Welcome instructions, WhatsApp community invite button | Authenticated |

### 2.4 Learner Experience Routes (Authenticated Learner)

| Route Path | Page Title | Key Sections & UI Components | Access Level |
|---|---|---|---|
| `/app/dashboard` | Learner Dashboard | Welcome header, Streak & XP HUD, "Continue Learning" active course card with resume button, Upcoming live sessions widget, Daily challenge progress, Recent announcements, Quick stats | Learner |
| `/app/learning/my-courses` | My Enrolled Courses | Filter tabs (In Progress, Completed, Bookmarked), Course Progress Cards, Certificate quick-access | Learner |
| `/app/learning/[slug]` | Classroom Player | Distraction-free player shell, Resumable Video/Audio/Doc player, Collapsible curriculum sidebar, Drip lock alerts, Next/Prev lesson controls, Mark Complete button, Tabbed drawer (Resources, Notes, Q&A) | Enrolled Learner |
| `/app/learning/[slug]/quiz/[quizId]` | Interactive Quiz Assessment | Quiz instructions, Countdown timer, Question navigation grid, Single/Multiple choice radio/checkboxes, Flag question for review, Submit Quiz modal, Instant score report | Enrolled Learner |
| `/app/learning/[slug]/assignment/[id]` | Assignment Submission Hub | Assignment description, Rubric guidelines, File download attachments, Multi-file drag-and-drop uploader, Submission notes textarea, Submission status badge, Instructor feedback display | Enrolled Learner |
| `/app/live-sessions` | Live Classes & Webinars | Calendar / List view of upcoming sessions, "Join Live Broadcast" button, Add to Google/iCal button, Past session recordings archive with searchable tags | Enrolled Learner |
| `/app/consultations` | 1-on-1 Consultations | Book new consultation wizard (Pick instructor, select date/time slot, describe topic), List of upcoming sessions with meeting links, Reschedule / Cancel dialogs | Enrolled Learner |
| `/app/community/feed` | Community Activity Hub | Create post input with rich text/code formatting, Channel category filter, Trending posts feed, Post card with comments/reactions | Enrolled Learner |
| `/app/community/channels/[channelId]` | #[Channel Name] Discussions | Channel header, Pinned announcements, Post thread list, Filter by unresolved/resolved, Search posts | Enrolled Learner |
| `/app/community/posts/[postId]` | Discussion Thread | Full post content, Author bio badge, Nested comment tree, Reply composer, Upvote reaction buttons | Enrolled Learner |
| `/app/messages` | Direct & Group Messages | Active chat conversation sidebar, Real-time message thread view, File attachment sender, Typing indicators | Enrolled Learner |
| `/app/challenges` | Skill Challenges & Roadmaps | Active challenges grid (e.g. 30-Day Selenium Master), Milestone timeline, Daily task checkboxes, Badge reward preview | Enrolled Learner |
| `/app/leaderboard` | Academy Leaderboard | Podium top 3 learners, Searchable leaderboard table (Weekly, Monthly, All-time), Current user rank banner, XP breakdown | Learner |
| `/app/certificates` | My Earned Certificates | Certificate gallery grid, Download PDF buttons, Share to LinkedIn modals, Public verification link copy | Enrolled Learner |
| `/app/orders` | Order History & Invoices | Tabular log of purchases, Invoices, Download Tax Receipt PDF buttons, Status badges | Authenticated |
| `/app/membership` | Membership Management | Current active tier badge, Next renewal date, Included entitlements list, Upgrade/Downgrade plan modal, Cancel subscription flow | Authenticated |
| `/app/settings` | Account & Preferences | Profile avatar upload, Full name, Phone, Bio, Timezone selector, Password change form, Notification preferences (Email & WhatsApp checkboxes) | Authenticated |

### 2.5 Instructor Studio Routes (Authenticated Instructor / Admin)

| Route Path | Page Title | Key Sections & UI Components | Access Level |
|---|---|---|---|
| `/instructor/dashboard` | Instructor Studio Overview | Active students count, Course rating average, Total course completions, Pending submissions counter, Recent reviews feed | Instructor / Admin |
| `/instructor/courses` | My Courses | Course list with status pills (`DRAFT`, `REVIEW`, `APPROVED`, `PUBLISHED`, `ARCHIVED`), Create New Course button, Action menus | Instructor / Admin |
| `/instructor/courses/new` | Create New Course | Multi-step wizard: Basic info, Thumbnail/Banner upload, Category & Tags, Pricing & Discounts, Learning outcomes | Instructor / Admin |
| `/instructor/courses/[id]/builder` | Curriculum Tree Builder | Interactive drag-and-drop module/chapter/lesson tree, Drip content rule configuration, Resource file uploader, Quiz builder drawer, Assignment builder drawer, Submit for Review button | Instructor / Admin |
| `/instructor/submissions` | Assignment Grading Queue | Submissions table with filter by course/status, Submission detail inspector, File downloader, Inline grading slider & feedback editor, Approve / Reject / Request Revision actions | Instructor / Admin |
| `/instructor/live-classes` | Live Class Scheduler | Schedule new live class form (Title, Date, Time, Zoom/WebRTC link, Capacity, Course/Membership linkage), Attendance roster, Recording URL updater | Instructor / Admin |
| `/instructor/consultations` | Consultation Availability Manager | Weekly recurring availability schedule builder, Buffer time settings, Blackout dates calendar, Booked sessions list | Instructor / Admin |
| `/instructor/learners` | Learner Progress Matrix | Course-by-course student roster, Lesson completion percentage, Last active timestamp, Direct message trigger | Instructor / Admin |

### 2.6 Admin Command Center Routes (Super Admin & Admin Operations)

| Route Path | Page Title | Key Sections & UI Components | Access Level |
|---|---|---|---|
| `/admin/dashboard` | Executive Command Center | High-level KPI widgets (Gross Revenue, Net Revenue, Active Learners, New Enrollments, DAU), Revenue chart, Course completion trends, System health status | Admin / Super Admin |
| `/admin/learners` | Learner Management | Searchable learner table, Filter by status/tier, Export CSV button, Learner 360 Drawer (Enrollments, XP, Streaks, Orders, Activity log), Suspend / Activate actions | Admin / Super Admin |
| `/admin/instructors` | Instructor Management | Instructor directory, Approval workflow for new instructors, Commission split configurations | Admin / Super Admin |
| `/admin/courses` | Platform Course Directory | All academy courses, Filter by state, Admin approve/reject workflow, Publish / Unpublish toggles, Featured flag | Admin / Super Admin |
| `/admin/orders` | Orders & Transactions | Full transaction ledger, Search by Transaction ID / Email, Payment status filter, View Gateway payload modal, Issue Refund modal | Admin / Super Admin |
| `/admin/coupons` | Coupon Studio | Active coupon table, Create Coupon modal (Code, % or fixed discount, usage limits, per-user caps, valid dates, course scope) | Admin / Super Admin |
| `/admin/memberships` | Membership Tier Configurator | Plan configuration editor (`FREE`, `BASIC`, `PRO`, `PREMIUM`), Pricing (Monthly/Annual), Entitlement mapping (Courses, Live, VIP channels) | Admin / Super Admin |
| `/admin/live-events` | Global Live Events Manager | Global calendar of live sessions, Registrations tracker, Attendance export | Admin / Super Admin |
| `/admin/consultations` | Consultations Oversight | Global booking schedule, Instructor load distribution, Cancellation/Reschedule logs | Admin / Super Admin |
| `/admin/communities` | Community & Channel Manager | Space & channel creator, Role permission settings, Channel archive | Admin / Super Admin |
| `/admin/moderation` | Content Moderation Queue | Flagged posts and comments queue, Resolve flag, Delete post, Warn/Mute user actions | Admin / Super Admin |
| `/admin/gamification` | Gamification & Badges Studio | XP rule configuration table, Badge creator (Upload icon, set unlocking criteria), 30-Day Challenge manager | Admin / Super Admin |
| `/admin/certificates` | Certificate Template Studio | Visual template selector, Signature uploader, Certificate issuance log, Revoke / Reissue certificate modal | Admin / Super Admin |
| `/admin/automations` | Workflow Automation Builder | Visual pipeline builder (Trigger $\rightarrow$ Conditions $\rightarrow$ Actions), Active workflow cards, Execution logs with retry button | Admin / Super Admin |
| `/admin/affiliates` | Affiliate Program Manager | Affiliate application queue, Referral tracking ledger, Commission calculation report, Mark Payout as Paid modal | Admin / Super Admin |
| `/admin/analytics` | Deep Analytics & Retention | Cohort retention heatmap, Course drop-off funnel, Quiz failure analysis, Revenue MRR breakdown | Admin / Super Admin |
| `/admin/reports` | Exportable Business Reports | One-click report generator (Learners, Enrollments, Revenue, Completions, Quizzes, Attendance) with CSV/XLSX/PDF download | Admin / Super Admin |
| `/admin/team` | Team & RBAC Manager | Staff directory, Invite team member modal, Assign roles (`ADMIN`, `INSTRUCTOR`, `CONTENT_MANAGER`, `SUPPORT_STAFF`), Granular permission toggles | Super Admin |
| `/admin/audit-logs` | Security & Compliance Audit Log | Immutable event stream table (Actor, Action, Entity, IP, User Agent, Timestamp), Filter by entity type or date range | Super Admin |
| `/admin/settings` | Global System & Branding Settings | Academy Name, Logo uploader, Primary/Secondary brand colors, Payment Gateway keys (Razorpay/Stripe), Email SMTP settings, WhatsApp API config | Super Admin |
