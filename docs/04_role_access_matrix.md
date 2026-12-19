# 04. Role & Access Control (RBAC) Matrix

## 1. Primary User Roles & Architectural Scope

The NGTA LMS security and access control model enforces the principle of **least privilege**. Access rights are evaluated at both the API/service layer and presentation layer using dynamic permission sets.

```mermaid
graph TD
    SuperAdmin[Super Administrator] --> Admin[Administrator]
    Admin --> Instructor[Instructor]
    Admin --> ContentManager[Content Manager]
    Admin --> SupportStaff[Support Staff]
    SuperAdmin --> Learner[Learner]
    SuperAdmin --> Guest[Guest / Prospect]
```

### 1.1 Persona Definition
1. **Super Administrator (`SUPER_ADMIN`):** Unrestricted platform governance, system configuration, payment gateway setup, API keys, role management, and root audit logging.
2. **Administrator (`ADMIN`):** Operational oversight, course publishing approval, learner/instructor management, manual refunds, coupons, community moderation, and reports.
3. **Instructor (`INSTRUCTOR`):** Course authoring, module/lesson/quiz creation, assignment grading, live class hosting, consultation slot management, and student communication.
4. **Content Manager (`CONTENT_MANAGER`):** Resource uploading, curriculum organization, media asset library management, and lesson drafting (cannot publish without approval).
5. **Support Staff (`SUPPORT_STAFF`):** Learner account inspection, enrollment troubleshooting, order/transaction verification, ticket resolution, and support inquiries (cannot modify billing/payouts).
6. **Learner (`LEARNER`):** Course browsing, checkout/enrollment, media consumption, quiz taking, assignment submissions, community interactions, live attendance, and certificate earning.
7. **Guest (`GUEST`):** Unauthenticated public visitor exploring catalog, viewing landing pages, reading FAQs, registering, and initiating checkout.

---

## 2. Granular Entity-Action Permission Matrix

| Subsystem / Resource | Action | Super Admin | Admin | Instructor | Content Manager | Support Staff | Learner | Guest |
|---|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Public Storefront** | View Catalog & Landing Pages | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| | Search & Filter Courses | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| | Verify Public Certificates | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Authentication & Profile** | Register / Login / Reset Password | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| | Manage Own Profile & Timezone | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| | Activate / Deactivate Any User | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Assign Roles & Permissions | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Course & Curriculum** | Create Course Draft | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| | Edit Course Content (Own) | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| | Edit Course Content (Any) | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Approve & Publish Course | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Archive / Delete Course | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | View Enrolled Lessons & Media | ✅ | ✅ | ✅ (Own) | ✅ (Own) | ❌ | ✅ (Enrolled) | ❌ |
| **Assessments & Grading** | Create / Edit Quizzes & Questions | ✅ | ✅ | ✅ (Own) | ✅ (Own) | ❌ | ❌ | ❌ |
| | Take Quizzes | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (Enrolled) | ❌ |
| | Submit Assignments | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (Enrolled) | ❌ |
| | Grade Assignments & Add Feedback | ✅ | ✅ | ✅ (Own) | ❌ | ❌ | ❌ | ❌ |
| **Commerce & Orders** | Initiate Order & Payment | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| | View Own Order History & Invoices | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ |
| | Search All Orders & Transactions | ✅ | ✅ | ❌ | ❌ | ✅ (Read) | ❌ | ❌ |
| | Issue Manual Refunds | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Create / Manage Coupons | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Memberships & Subscriptions** | Create / Manage Membership Tiers | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Subscribe / Upgrade / Cancel Own Plan | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| **Live Sessions & Consultations**| Schedule Live Class / Webinar | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| | Host Live Class Broadcast | ✅ | ✅ | ✅ (Assigned) | ❌ | ❌ | ❌ | ❌ |
| | Attend Live Class | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (Eligible) | ❌ |
| | Configure Consultation Calendar | ✅ | ✅ | ✅ (Own) | ❌ | ❌ | ❌ | ❌ |
| | Book 1-on-1 Consultation Slot | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| **Community & Messaging** | Create Community Channels | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Post / Comment in Allowed Channel | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (Entitled) | ❌ |
| | Moderate / Pin / Delete Posts | ✅ | ✅ | ✅ (Own Course) | ❌ | ❌ | ❌ | ❌ |
| | Send Direct / Group Messages | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (Permitted)| ❌ |
| **Gamification & Certificates** | Configure Point Rules & Badges | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Earn Points & Unlock Badges | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| | View Global Leaderboard | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| | Design / Issue Certificate Templates | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Revoke / Reissue Certificate | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Download Earned Certificate | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (Awarded) | ❌ |
| **Automations & Notifications** | Build Event Automation Workflows | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | View Automation Logs & Retries | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Broadcast Email / WhatsApp | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Affiliates & Marketing** | Register as Affiliate | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| | Approve Affiliates & Payouts | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | View Affiliate Dashboard & Links | ✅ (All) | ✅ (All) | ❌ | ❌ | ❌ | ✅ (Approved)| ❌ |
| **System & Security** | View Audit Logs | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Configure Payment Gateway & Keys | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Configure Academy Branding & Logo | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | Download CSV / PDF Analytics Reports| ✅ | ✅ | ✅ (Own Scope)| ❌ | ❌ | ❌ | ❌ |

---

## 3. Membership Tier Entitlement Gate Matrix

| Tier Feature / Access Level | `FREE` Tier | `BASIC` Tier | `PRO` Tier | `PREMIUM VIP` Tier | Direct Purchase |
|---|:---:|:---:|:---:|:---:|:---:|
| **Free Preview Lessons** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Foundational Courses (Catalog subset)** | ❌ | ✅ | ✅ | ✅ | ❌ (Unless bought) |
| **Advanced & Masterclass Courses** | ❌ | ❌ | ✅ | ✅ | ✅ (Purchased) |
| **Live Webinars & Q&As** | ❌ | ❌ | ✅ | ✅ | ❌ (Unless ticketed)|
| **Live Multi-Week Workshops** | ❌ | ❌ | ❌ | ✅ | ❌ (Unless ticketed)|
| **Community General Channels** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **VIP Pro & Mastermind Channels** | ❌ | ❌ | ✅ | ✅ | ❌ |
| **1-on-1 Consultation Discounts / Credits**| ❌ | ❌ | 10% Off | 1 Free/Quarter + 25% Off | Standard Price |
| **Downloadable Code Repos & Starter Kits**| ❌ | ✅ | ✅ | ✅ | ✅ |
| **Verified Course Completion Certificates**| ❌ | ✅ | ✅ | ✅ | ✅ |
| **Priority Assignment Review (< 24h)** | ❌ | ❌ | ❌ | ✅ | Standard Queue |

---

## 4. Enforcement Architecture

1. **API Middleware Token Verification:** Validates encrypted JWT session on every request, populating `req.user` with authenticated User ID, Role, and active Subscription Tier.
2. **Permission Guard Functions:** Declarative decorators/guards (`@RequirePermission('COURSE_PUBLISH')` or `assertCan(user, 'UPDATE', course)`) evaluated before route execution.
3. **Tenant & Owner Scoping:** Database queries automatically append `WHERE instructorId = :userId` or verify enrollment status before returning sensitive lesson or grading data.
