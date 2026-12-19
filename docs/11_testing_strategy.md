# 11. Comprehensive Testing Strategy & Acceptance Criteria

## 1. Testing Pyramid & Tooling Framework

NGTA LMS enforces rigorous automated quality gates across all architectural layers.

```mermaid
graph TD
    subgraph Testing Pyramid
        E2E[End-to-End Acceptance Tests - Playwright]
        Integration[Integration & API Contract Tests - Vitest / Supertest]
        Unit[Unit Tests - Vitest / React Testing Library]
    end

    Unit --> Integration
    Integration --> E2E
```

| Layer | Framework / Tool | Scope & Coverage |
|---|---|---|
| **Unit Tests** | `Vitest`, `@testing-library/react` | Domain business logic, point calculation rules, drip schedule date calculations, coupon discount evaluation, schema validators, isolated React UI components. |
| **Integration Tests** | `Vitest`, `Supertest`, Testcontainers PostgreSQL | Database queries, Prisma repositories, API endpoints, payment webhook state transitions, auth middleware, file upload handlers. |
| **End-to-End (E2E) Tests**| `Playwright` | Full multi-browser user journeys (Chrome, Edge, Safari/WebKit, Firefox), mobile viewport emulation, primary and secondary acceptance workflows. |
| **Security & Compliance** | `OWASP ZAP`, `npm audit`, `eslint-plugin-security` | Static code analysis, token expiration checks, CSRF validation, rate limiting verification, SQL injection and XSS fuzzing. |

---

## 2. Core Acceptance Test Suites

### 2.1 Primary End-to-End Acceptance Scenario (BRD Section 44 & 45)
**Requirement:** Must execute end-to-end autonomously without manual database intervention.

```mermaid
sequenceDiagram
    autonumber
    actor Guest as Guest User
    participant Web as Storefront & Auth UI
    participant API as Backend API & Services
    participant DB as PostgreSQL Database
    participant Cert as Certificate Engine

    Guest->>Web: Navigate to Storefront (/)
    Guest->>Web: Register Account (name, email, password)
    Web->>API: POST /api/v1/auth/register
    API->>DB: Create User & Issue JWT Session
    Guest->>Web: Browse Course Catalog & Select Course
    Guest->>Web: Initiate Checkout (Apply Valid Coupon)
    Web->>API: POST /api/v1/commerce/order/checkout
    API->>DB: Create Order & Payment Transaction
    API-->>Web: Simulate Payment Success Webhook
    API->>DB: Transition Order to SUCCESS & Create Enrollment
    Web->>Web: Redirect to Learner Dashboard (/app/dashboard)
    Note over Guest,Web: Course appears with 0% progress
    Guest->>Web: Enter Classroom & Watch Lesson Video
    Web->>API: POST /api/v1/classroom/lessons/:id/progress (position, completed=true)
    API->>DB: Update LessonProgress & Enrollment percentage
    Guest->>Web: Start Quiz (/app/learning/:slug/quiz/:quizId)
    Guest->>Web: Select Correct Answers & Submit Quiz
    Web->>API: POST /api/v1/quizzes/:quizId/submit
    API->>DB: Record QuizAttempt & Verify Score >= Passing%
    Note over API,DB: 100% Course Progress Achieved
    API->>Cert: Trigger Automatic Certificate Generation
    Cert->>DB: Insert Certificate Record with Unique Number & QR URL
    Guest->>Web: View Earned Certificate in Dashboard (/app/certificates)
    Guest->>Web: Navigate to Public Verification URL (/verify-certificate/:certNumber)
    Web->>API: GET /api/v1/certificates/verify/:certNumber
    API-->>Web: Return Verified Status, Student Name, Issue Date & Course Title
```

---

### 2.2 Secondary Acceptance Scenario: Instructor Workflow (BRD Section 45)
1. **Login:** Instructor logs into `/auth/login`.
2. **Create Course:** Initiates course creation wizard at `/instructor/courses/new` (Title, Subtitle, Category, Pricing).
3. **Build Curriculum:** Adds Modules, Chapters, and Lessons via interactive curriculum tree.
4. **Upload Resources:** Attaches downloadable code zip files and lecture PDF guides.
5. **Create Quiz:** Builds end-of-module quiz with multiple-choice questions, passing score (80%), and randomized options.
6. **Configure Certificate Rule:** Sets automatic certificate issuance upon 100% lesson and quiz completion.
7. **Submit Course:** Submits course status transition to `REVIEW`.
8. **Admin Approval:** Admin reviews course in `/admin/courses` and approves status to `PUBLISHED`.
9. **Storefront Verification:** Course immediately appears in public catalog `/courses` with correct pricing and syllabus.

---

### 2.3 Secondary Acceptance Scenario: Live Class Workflow (BRD Section 46)
1. **Schedule Session:** Instructor schedules a live workshop at `/instructor/live-classes` with start time, duration, meeting link, and 500-seat capacity.
2. **Learner Registration:** Enrolled learner clicks "Register for Live Class" on `/app/live-sessions`.
3. **Notification Reminder:** Event system triggers automated email/WhatsApp reminder prior to scheduled start.
4. **Attendance Logging:** Learner joins session via authenticated link; attendance event records joined timestamp and duration.
5. **Recording Archival:** Post-session, instructor uploads recording URL; recording becomes accessible to enrolled learners in session archive.

---

### 2.4 Secondary Acceptance Scenario: Membership Workflow (BRD Section 47)
1. **Select Plan:** Learner visits `/memberships` and selects `PRO` tier plan with annual billing.
2. **Checkout & Activation:** Completes checkout; subscription record is activated with billing period timestamps.
3. **Community Unlock:** System automatically enrolls learner in Pro-exclusive community channels.
4. **Course Catalog Unlock:** All included courses under `PRO` tier automatically unlock in learner dashboard without individual purchasing.
5. **Renewal Reminder:** Scheduled cron automations verify upcoming renewal and issue notifications.

---

### 2.5 Secondary Acceptance Scenario: Community & Gamification Loop (BRD Section 48)
1. **Enter Community:** Learner navigates to `/app/community/channels/selenium-frameworks`.
2. **Create Post:** Creates new post sharing test automation framework code snippet.
3. **Peer & Instructor Interaction:** Peer learner leaves comment; instructor replies with feedback.
4. **Points Awarded:** Gamification engine detects post creation and replies, awarding `+25 XP` for post and `+50 XP` for instructor response.
5. **Leaderboard Update:** Real-time leaderboard updates to reflect new point rankings.

---

## 3. Automated Test Execution Commands

```bash
# Execute unit tests with code coverage
npm run test:unit -- --coverage

# Execute integration and API contract tests
npm run test:integration

# Execute complete Playwright End-to-End acceptance test suite
npx playwright test

# Execute security and dependency vulnerability audit
npm audit --audit-level=high
```
