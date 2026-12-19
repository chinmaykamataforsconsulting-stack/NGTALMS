# 09. API & Domain Service Architecture Proposal

## 1. Domain Service Layer Architecture

NGTA LMS isolates business rules inside dedicated **Domain Services**. The API controllers remain thin orchestrators handling serialization, input validation, and HTTP status codes.

```mermaid
graph TD
    APIControllers[RESTful API Controllers] --> DTOValidation[Zod DTO Validation Middleware]
    DTOValidation --> RBACGuard[RBAC & Entitlement Guards]
    RBACGuard --> DomainServices[Encapsulated Domain Services Layer]

    subgraph Core Domain Services
        AuthService[Auth & Security Service]
        EnrollmentService[Enrollment & Drip Service]
        CommerceService[Orders, Payments & Webhooks Service]
        AssessmentService[Quiz & Grading Engine Service]
        LiveSessionService[Live Broadcast & Consultation Service]
        CommunityService[Community & Messaging Service]
        GamificationService[Points, Streaks & Badges Service]
        CertificateService[Certificate & Verification Service]
        AutomationService[Event Engine & Workflow Dispatcher]
        AnalyticsService[Reporting & Aggregation Service]
    end

    DomainServices --> CoreDomainServices
    CoreDomainServices --> DataAccess[(Prisma / PostgreSQL ORM)]
    CoreDomainServices --> EventBus[Domain Event Publisher]
```

---

## 2. Comprehensive RESTful API Endpoint Registry

### 2.1 Authentication & Identity Endpoints (`/api/v1/auth`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Register new learner account with email/password | No |
| `POST` | `/api/v1/auth/login` | Authenticate user, issue secure HttpOnly JWT cookie | No |
| `POST` | `/api/v1/auth/logout` | Invalidate active session and clear cookie | Yes |
| `POST` | `/api/v1/auth/forgot-password`| Request password reset email token | No |
| `POST` | `/api/v1/auth/reset-password` | Set new password with verified token | No |
| `GET` | `/api/v1/auth/me` | Fetch authenticated user profile and roles | Yes |
| `PATCH`| `/api/v1/auth/profile` | Update profile information, timezone, avatar | Yes |
| `PATCH`| `/api/v1/auth/password` | Change password with current password confirmation | Yes |

---

### 2.2 Course Catalog & Learning Endpoints (`/api/v1/courses`)

| Method | Endpoint | Description | Auth / Role Required |
|---|---|---|---|
| `GET` | `/api/v1/courses` | List published courses with category/price/rating filters | Public |
| `GET` | `/api/v1/courses/:slug` | Retrieve public course details, curriculum outline, FAQs | Public |
| `POST` | `/api/v1/courses` | Create new course draft | Instructor / Admin |
| `PUT` | `/api/v1/courses/:id` | Update course metadata, pricing, outcomes | Instructor (Own) / Admin |
| `PATCH`| `/api/v1/courses/:id/status` | Transition status (`SUBMIT_REVIEW`, `PUBLISH`, `ARCHIVE`)| Admin |
| `POST` | `/api/v1/courses/:id/modules` | Add module to course with drip rules | Instructor / Admin |
| `PUT` | `/api/v1/modules/:id/reorder` | Reorder modules/lessons in curriculum | Instructor / Admin |
| `POST` | `/api/v1/modules/:id/chapters`| Create chapter within module | Instructor / Admin |
| `POST` | `/api/v1/chapters/:id/lessons`| Add lesson (Video/Audio/PDF/Doc/Quiz/Assignment) | Instructor / Admin |
| `GET` | `/api/v1/classroom/:courseSlug/curriculum` | Fetch full player curriculum with drip lock statuses | Enrolled Learner |
| `GET` | `/api/v1/classroom/lessons/:lessonId` | Fetch lesson content & signed stream URL (if unlocked)| Enrolled Learner |
| `POST` | `/api/v1/classroom/lessons/:lessonId/progress` | Record video timestamp position & mark completed | Enrolled Learner |

---

### 2.3 Assessment & Grading Endpoints (`/api/v1/assessments`)

| Method | Endpoint | Description | Auth / Role Required |
|---|---|---|---|
| `GET` | `/api/v1/quizzes/:quizId` | Fetch quiz metadata & questions (options randomized) | Enrolled Learner |
| `POST` | `/api/v1/quizzes/:quizId/start` | Start timed attempt, track attempt start timestamp | Enrolled Learner |
| `POST` | `/api/v1/quizzes/:quizId/submit`| Submit answers, compute score, check passing criteria | Enrolled Learner |
| `POST` | `/api/v1/assignments/:id/submit`| Upload submission files and notes | Enrolled Learner |
| `GET` | `/api/v1/instructor/submissions`| List student submissions in grading queue | Instructor / Admin |
| `POST` | `/api/v1/instructor/submissions/:id/grade`| Assign score, feedback, and Approve/Reject status | Instructor / Admin |

---

### 2.4 Commerce, Checkout & Orders (`/api/v1/commerce`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/v1/commerce/coupon/validate` | Verify coupon code validity, discount value, and caps | Yes |
| `POST` | `/api/v1/commerce/order/checkout` | Create order, apply coupon, initialize payment transaction | Yes |
| `POST` | `/api/v1/commerce/payment/webhook`| Handle payment gateway webhook (Razorpay/Stripe) | Public (Signed) |
| `GET` | `/api/v1/commerce/orders/my-orders`| List authenticated user's orders and invoices | Yes |
| `GET` | `/api/v1/commerce/orders/:id/invoice`| Download PDF invoice for order | Yes |
| `POST` | `/api/v1/commerce/orders/:id/refund` | Process full/partial refund | Admin |

---

### 2.5 Live Sessions & Consultations (`/api/v1/live`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/v1/live/sessions` | List scheduled live webinars and workshops | Yes |
| `POST` | `/api/v1/live/sessions` | Schedule new live class | Instructor / Admin |
| `POST` | `/api/v1/live/sessions/:id/register`| Register for live session | Enrolled Learner |
| `POST` | `/api/v1/live/sessions/:id/attend`| Record attendance timestamp and minutes attended | Enrolled Learner |
| `GET` | `/api/v1/consultations/availability/:instructorId` | Fetch available 1-on-1 booking slots | Yes |
| `POST` | `/api/v1/consultations/book` | Book consultation slot | Yes |
| `POST` | `/api/v1/consultations/:id/cancel`| Cancel booked consultation | Yes |

---

### 2.6 Communities & Messaging (`/api/v1/community`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/v1/community/channels` | List community channels accessible by user | Yes |
| `GET` | `/api/v1/community/channels/:id/posts` | Paginated feed of posts within a channel | Yes |
| `POST` | `/api/v1/community/channels/:id/posts` | Create new discussion post with code/media | Yes |
| `POST` | `/api/v1/community/posts/:id/comments` | Post comment or nested reply | Yes |
| `POST` | `/api/v1/community/posts/:id/upvote` | Toggle upvote on post | Yes |
| `GET` | `/api/v1/messages/threads` | List active direct message threads | Yes |
| `POST` | `/api/v1/messages/send` | Send direct message to instructor/peer | Yes |

---

### 2.7 Gamification & Certificates (`/api/v1/gamification`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/v1/gamification/profile` | Get current XP, badges, and streak statistics | Yes |
| `GET` | `/api/v1/gamification/leaderboard` | Get weekly/monthly/all-time leaderboards | Yes |
| `GET` | `/api/v1/challenges/:id` | Get challenge timeline and task progress | Yes |
| `POST` | `/api/v1/challenges/:id/tasks/:taskId/complete`| Check off daily challenge task | Yes |
| `GET` | `/api/v1/certificates/my-certificates` | List earned course certificates | Yes |
| `GET` | `/api/v1/certificates/verify/:certNumber` | Public verification API returning validity & recipient| Public |
| `POST` | `/api/v1/certificates/templates` | Create / update certificate design template | Admin |

---

### 2.8 Automations, Analytics & Admin Operations (`/api/v1/admin`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/v1/admin/kpis` | Executive metrics: Gross/Net Revenue, DAU, Completion | Admin |
| `GET` | `/api/v1/admin/analytics/dropoff/:courseId` | Step-by-step module drop-off rate report | Admin |
| `GET` | `/api/v1/admin/reports/export` | Export CSV/XLSX report (Learners, Revenue, Quizzes) | Admin |
| `GET` | `/api/v1/admin/automations` | List active event workflows and logs | Admin |
| `POST` | `/api/v1/admin/automations` | Create event-driven automation pipeline | Admin |
| `GET` | `/api/v1/admin/affiliates` | Affiliate partner roster and commission ledger | Admin |
| `POST` | `/api/v1/admin/affiliates/:id/payout` | Mark affiliate commission payout as settled | Admin |
| `GET` | `/api/v1/admin/audit-logs` | Query security audit trail with actor/action filters | Super Admin |
| `PUT` | `/api/v1/admin/settings` | Update academy branding, gateway keys, SMTP, API configs| Super Admin |

---

## 3. Standard Request & Response Structure

All API responses strictly adhere to standard envelope formatting:

### Success Response Contract
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "totalCount": 142,
    "totalPages": 8
  },
  "timestamp": "2026-08-29T23:10:00.000Z"
}
```

### Error Response Contract
```json
{
  "success": false,
  "error": {
    "code": "INVALID_COUPON_CODE",
    "message": "The coupon code provided has expired or exceeded its usage limit.",
    "details": [
      { "field": "code", "issue": "Coupon valid_until date was 2026-08-20" }
    ]
  },
  "timestamp": "2026-08-29T23:10:00.000Z"
}
```
