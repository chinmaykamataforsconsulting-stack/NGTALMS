# 08. Database & Domain Model Proposal

## 1. Relational Architecture & Normalization Principles

The **NGTA LMS** data model is a fully normalized, ACID-compliant relational schema designed for PostgreSQL. It strictly adheres to:
- **Third Normal Form (3NF)** with explicit foreign key constraints and referential integrity.
- **Polymorphic Commerce Abstraction:** Decoupled `Product` and `Order` entities so that Courses, Memberships, Live Events, and Consultations share a single financial pipeline.
- **Hierarchical Pedagogy:** Explicit hierarchical relationships (`Course` $\rightarrow$ `Module` $\rightarrow$ `Chapter` $\rightarrow$ `Lesson` $\rightarrow$ `LearningResource`).
- **Comprehensive Indexing:** B-Tree and compound indexes on foreign keys, tenant scopes, status fields, and query filters.
- **Auditability & Temporal Tracking:** Universal `createdAt`, `updatedAt`, and soft delete (`deletedAt`) timestamps on critical business records.

```mermaid
erDiagram
    User ||--o{ UserRole : has
    Role ||--o{ UserRole : assigned_to
    Role ||--o{ RolePermission : has
    Permission ||--o{ RolePermission : defines

    User ||--o{ CourseInstructor : teaches
    Course ||--o{ CourseInstructor : taught_by
    Category ||--o{ Course : contains
    Course ||--o{ Module : contains
    Module ||--o{ Chapter : contains
    Chapter ||--o{ Lesson : contains
    Lesson ||--o{ LearningResource : attaches
    Lesson ||--o{ Quiz : tests_with
    Lesson ||--o{ Assignment : assigns

    User ||--o{ Enrollment : enrolls_in
    Course ||--o{ Enrollment : has_learners
    Enrollment ||--o{ LessonProgress : tracks
    Lesson ||--o{ LessonProgress : recorded_for

    Quiz ||--o{ Question : contains
    Question ||--o{ QuestionOption : has
    User ||--o{ QuizAttempt : takes
    Quiz ||--o{ QuizAttempt : attempted_for
    QuizAttempt ||--o{ QuizAnswer : records

    Assignment ||--o{ AssignmentSubmission : receives
    User ||--o{ AssignmentSubmission : submits
    AssignmentSubmission ||--o| AssignmentGrade : graded_with

    Course ||--o{ Certificate : issues
    User ||--o{ Certificate : earns
    CertificateTemplate ||--o{ Certificate : formatted_by

    Product ||--o{ Price : priced_at
    Order ||--o{ OrderItem : contains
    OrderItem }o--|| Product : references
    User ||--o{ Order : places
    Order ||--o{ PaymentTransaction : paid_via
    Order ||--o{ Refund : refunded_with
    Coupon ||--o{ CouponRedemption : redeemed_in
    Order ||--o{ CouponRedemption : applies

    MembershipPlan ||--o{ MembershipTier : offers
    User ||--o{ UserSubscription : subscribes
    MembershipTier ||--o{ UserSubscription : unlocks

    User ||--o{ LiveSessionAttendee : registers
    LiveSession ||--o{ LiveSessionAttendee : admits
    User ||--o{ ConsultationBooking : books

    Community ||--o{ Channel : contains
    Channel ||--o{ Post : hosts
    Post ||--o{ Comment : receives
    Post ||--o{ Reaction : receives

    User ||--o| GamificationProfile : holds
    User ||--o{ PointTransaction : earns
    Badge ||--o{ UserBadge : awarded_to
    Challenge ||--o{ ChallengeTask : steps
    User ||--o{ UserChallengeProgress : advances

    User ||--o| Affiliate : registers_as
    Affiliate ||--o{ AffiliateReferral : refers
    AffiliateReferral ||--o{ AffiliateCommission : earns
```

---

## 2. Core Entity Definitions & Schema Specifications

### 2.1 Identity, RBAC & Profile Domain

```sql
-- 1. Users Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone_number VARCHAR(30),
    avatar_url TEXT,
    bio TEXT,
    timezone VARCHAR(50) DEFAULT 'Asia/Kolkata',
    is_active BOOLEAN DEFAULT TRUE,
    is_email_verified BOOLEAN DEFAULT FALSE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

-- 2. Roles Table
CREATE TABLE roles (
    id VARCHAR(50) PRIMARY KEY, -- 'SUPER_ADMIN', 'ADMIN', 'INSTRUCTOR', 'CONTENT_MANAGER', 'SUPPORT_STAFF', 'LEARNER'
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. Permissions Table
CREATE TABLE permissions (
    id VARCHAR(100) PRIMARY KEY, -- 'COURSE_CREATE', 'COURSE_PUBLISH', 'ORDER_REFUND', etc.
    module VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. Role Permissions Mapping
CREATE TABLE role_permissions (
    role_id VARCHAR(50) REFERENCES roles(id) ON DELETE CASCADE,
    permission_id VARCHAR(100) REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- 5. User Roles Mapping
CREATE TABLE user_roles (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role_id VARCHAR(50) REFERENCES roles(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id)
);
```

### 2.2 Academic Curriculum & Media Domain

```sql
-- 6. Categories
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    icon_name VARCHAR(50),
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 7. Courses
CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(150) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    subtitle VARCHAR(500),
    description TEXT NOT NULL,
    category_id UUID REFERENCES categories(id) ON DELETE RESTRICT,
    difficulty_level VARCHAR(20) DEFAULT 'ALL_LEVELS', -- 'BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS'
    duration_hours NUMERIC(5, 2) DEFAULT 0.0,
    thumbnail_url TEXT,
    banner_url TEXT,
    trailer_video_url TEXT,
    status VARCHAR(30) DEFAULT 'DRAFT', -- 'DRAFT', 'REVIEW', 'APPROVED', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED'
    is_featured BOOLEAN DEFAULT FALSE,
    prerequisites JSONB DEFAULT '[]'::jsonb,
    learning_outcomes JSONB DEFAULT '[]'::jsonb,
    target_audience JSONB DEFAULT '[]'::jsonb,
    drip_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

-- 8. Course Instructors (Multi-instructor support)
CREATE TABLE course_instructors (
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    is_primary BOOLEAN DEFAULT TRUE,
    revenue_share_pct NUMERIC(5, 2) DEFAULT 0.0,
    PRIMARY KEY (course_id, user_id)
);

-- 9. Modules
CREATE TABLE modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    sort_order INT NOT NULL,
    drip_days_after_enrollment INT DEFAULT 0,
    drip_unlock_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 10. Chapters
CREATE TABLE chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID REFERENCES modules(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    sort_order INT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 11. Lessons
CREATE TABLE lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    lesson_type VARCHAR(30) NOT NULL, -- 'VIDEO', 'AUDIO', 'PDF', 'DOCUMENT', 'TEXT', 'QUIZ', 'ASSIGNMENT'
    content_body TEXT,
    video_url TEXT,
    video_duration_seconds INT DEFAULT 0,
    video_playback_id VARCHAR(150),
    is_free_preview BOOLEAN DEFAULT FALSE,
    sort_order INT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 12. Learning Resources (Attachments)
CREATE TABLE learning_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    resource_type VARCHAR(50) NOT NULL, -- 'PDF_GUIDE', 'CODE_ZIP', 'EXTERNAL_URL', 'CHEATSHEET'
    file_url TEXT NOT NULL,
    file_size_bytes BIGINT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

### 2.3 Enrollment, Progress & Drip Domain

```sql
-- 13. Enrollments
CREATE TABLE enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE RESTRICT,
    enrollment_type VARCHAR(30) NOT NULL, -- 'DIRECT_PURCHASE', 'MEMBERSHIP_INCLUDED', 'ADMIN_GRANT', 'FREE_TRIAL'
    status VARCHAR(30) DEFAULT 'ACTIVE', -- 'ACTIVE', 'COMPLETED', 'SUSPENDED', 'EXPIRED'
    enrolled_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ,
    last_accessed_lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
    completion_percentage NUMERIC(5, 2) DEFAULT 0.0,
    UNIQUE (user_id, course_id)
);

-- 14. Lesson Progress Tracking
CREATE TABLE lesson_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE,
    is_completed BOOLEAN DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    last_playback_position_seconds INT DEFAULT 0,
    total_time_spent_seconds INT DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (enrollment_id, lesson_id)
);
```

### 2.4 Assessments & Grading Domain

```sql
-- 15. Quizzes
CREATE TABLE quizzes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID UNIQUE REFERENCES lessons(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    passing_percentage INT DEFAULT 70,
    time_limit_minutes INT DEFAULT 0, -- 0 = unconstrained
    max_attempts INT DEFAULT 3, -- 0 = infinite
    randomize_questions BOOLEAN DEFAULT TRUE,
    randomize_options BOOLEAN DEFAULT TRUE,
    immediate_result BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 16. Quiz Questions
CREATE TABLE questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE,
    question_type VARCHAR(30) NOT NULL, -- 'SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER'
    prompt_text TEXT NOT NULL,
    explanation TEXT,
    points INT DEFAULT 1,
    sort_order INT NOT NULL
);

-- 17. Question Options
CREATE TABLE question_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL,
    is_correct BOOLEAN DEFAULT FALSE,
    sort_order INT NOT NULL
);

-- 18. Quiz Attempts
CREATE TABLE quiz_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    attempt_number INT NOT NULL,
    score_percentage NUMERIC(5, 2) NOT NULL,
    is_passed BOOLEAN NOT NULL,
    started_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    submitted_at TIMESTAMPTZ
);

-- 19. Quiz Answers Record
CREATE TABLE quiz_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_attempt_id UUID REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
    selected_option_ids JSONB DEFAULT '[]'::jsonb,
    text_answer TEXT,
    is_correct BOOLEAN NOT NULL,
    score_awarded INT NOT NULL
);

-- 20. Assignments
CREATE TABLE assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID UNIQUE REFERENCES lessons(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    instructions TEXT NOT NULL,
    rubric_criteria JSONB DEFAULT '[]'::jsonb,
    max_score INT DEFAULT 100,
    attachment_urls JSONB DEFAULT '[]'::jsonb,
    allow_resubmission BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 21. Assignment Submissions
CREATE TABLE assignment_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID REFERENCES assignments(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    submission_files JSONB NOT NULL, -- Array of file URLs & metadata
    student_notes TEXT,
    status VARCHAR(30) DEFAULT 'PENDING', -- 'PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'REVISION_REQUESTED'
    attempt_number INT DEFAULT 1,
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 22. Assignment Grades & Feedback
CREATE TABLE assignment_grades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID UNIQUE REFERENCES assignment_submissions(id) ON DELETE CASCADE,
    graded_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    score INT NOT NULL,
    feedback_text TEXT NOT NULL,
    graded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

### 2.5 Credentialing & Verification Domain

```sql
-- 23. Certificate Templates
CREATE TABLE certificate_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    template_html TEXT NOT NULL,
    background_image_url TEXT,
    signatory_name VARCHAR(150),
    signatory_title VARCHAR(150),
    signature_image_url TEXT,
    academy_seal_url TEXT,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 24. Certificates
CREATE TABLE certificates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_number VARCHAR(100) UNIQUE NOT NULL, -- e.g. 'NGTA-2026-89123'
    user_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    course_id UUID REFERENCES courses(id) ON DELETE RESTRICT,
    template_id UUID REFERENCES certificate_templates(id) ON DELETE RESTRICT,
    recipient_name VARCHAR(150) NOT NULL,
    course_title VARCHAR(255) NOT NULL,
    issued_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    is_revoked BOOLEAN DEFAULT FALSE,
    revoked_reason TEXT,
    revoked_at TIMESTAMPTZ,
    qr_verification_url TEXT NOT NULL,
    pdf_download_url TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

### 2.6 Commerce, Memberships & Orders Domain

```sql
-- 25. Products (Polymorphic catalog)
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_type VARCHAR(30) NOT NULL, -- 'COURSE', 'MEMBERSHIP', 'WORKSHOP', 'CONSULTATION'
    entity_id UUID NOT NULL, -- References courses(id), membership_plans(id), etc.
    title VARCHAR(255) NOT NULL,
    sku VARCHAR(100) UNIQUE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 26. Prices
CREATE TABLE prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    currency VARCHAR(10) DEFAULT 'INR',
    amount NUMERIC(10, 2) NOT NULL,
    discount_amount NUMERIC(10, 2) DEFAULT 0.00,
    billing_interval VARCHAR(20), -- 'ONE_TIME', 'MONTHLY', 'ANNUALLY'
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 27. Coupons
CREATE TABLE coupons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    discount_type VARCHAR(20) NOT NULL, -- 'PERCENTAGE', 'FIXED'
    discount_value NUMERIC(10, 2) NOT NULL,
    min_order_amount NUMERIC(10, 2) DEFAULT 0.00,
    max_discount_cap NUMERIC(10, 2),
    total_usage_limit INT,
    current_usage_count INT DEFAULT 0,
    per_user_limit INT DEFAULT 1,
    valid_from TIMESTAMPTZ NOT NULL,
    valid_until TIMESTAMPTZ NOT NULL,
    applicable_product_ids JSONB DEFAULT '[]'::jsonb, -- Empty = All products
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 28. Orders
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number VARCHAR(100) UNIQUE NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    subtotal_amount NUMERIC(10, 2) NOT NULL,
    discount_amount NUMERIC(10, 2) DEFAULT 0.00,
    tax_amount NUMERIC(10, 2) DEFAULT 0.00,
    total_amount NUMERIC(10, 2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'INR',
    status VARCHAR(30) DEFAULT 'INITIATED', -- 'INITIATED', 'PENDING', 'SUCCESS', 'FAILED', 'REFUNDED', 'CANCELLED'
    affiliate_id UUID,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 29. Order Items
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE RESTRICT,
    price_id UUID REFERENCES prices(id) ON DELETE RESTRICT,
    unit_price NUMERIC(10, 2) NOT NULL,
    quantity INT DEFAULT 1,
    total_price NUMERIC(10, 2) NOT NULL
);

-- 30. Payment Transactions
CREATE TABLE payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE RESTRICT,
    gateway_provider VARCHAR(50) NOT NULL, -- 'RAZORPAY', 'STRIPE', 'CASHFREE'
    gateway_transaction_id VARCHAR(150) UNIQUE,
    gateway_order_id VARCHAR(150),
    payment_method VARCHAR(50), -- 'UPI', 'CREDIT_CARD', 'DEBIT_CARD', 'NETBANKING', 'WALLET'
    amount NUMERIC(10, 2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'INR',
    status VARCHAR(30) NOT NULL, -- 'PENDING', 'SUCCESS', 'FAILED', 'REFUNDED'
    gateway_raw_response JSONB,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 31. Refunds
CREATE TABLE refunds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE RESTRICT,
    payment_transaction_id UUID REFERENCES payment_transactions(id) ON DELETE RESTRICT,
    amount NUMERIC(10, 2) NOT NULL,
    reason TEXT NOT NULL,
    processed_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    gateway_refund_id VARCHAR(150),
    status VARCHAR(30) DEFAULT 'PENDING', -- 'PENDING', 'SUCCESS', 'FAILED'
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 32. Membership Plans & Tiers
CREATE TABLE membership_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    tier_level VARCHAR(30) NOT NULL, -- 'FREE', 'BASIC', 'PRO', 'PREMIUM'
    monthly_price NUMERIC(10, 2) DEFAULT 0.00,
    annual_price NUMERIC(10, 2) DEFAULT 0.00,
    trial_period_days INT DEFAULT 0,
    perks JSONB DEFAULT '[]'::jsonb,
    included_course_ids JSONB DEFAULT '[]'::jsonb,
    community_channel_ids JSONB DEFAULT '[]'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 33. User Subscriptions
CREATE TABLE user_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    membership_plan_id UUID REFERENCES membership_plans(id) ON DELETE RESTRICT,
    status VARCHAR(30) DEFAULT 'ACTIVE', -- 'ACTIVE', 'TRIAL', 'PAST_DUE', 'CANCELLED', 'EXPIRED'
    billing_interval VARCHAR(20) NOT NULL, -- 'MONTHLY', 'ANNUALLY'
    current_period_start TIMESTAMPTZ NOT NULL,
    current_period_end TIMESTAMPTZ NOT NULL,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    cancelled_at TIMESTAMPTZ,
    gateway_subscription_id VARCHAR(150),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

### 2.7 Live Sessions, Consultations, Community & Gamification

```sql
-- 34. Live Sessions
CREATE TABLE live_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    session_type VARCHAR(30) NOT NULL, -- 'LIVE_CLASS', 'WEBINAR', 'WORKSHOP', 'QA_SESSION'
    instructor_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    scheduled_start TIMESTAMPTZ NOT NULL,
    scheduled_end TIMESTAMPTZ NOT NULL,
    max_capacity INT DEFAULT 500,
    meeting_url TEXT NOT NULL,
    recording_url TEXT,
    status VARCHAR(30) DEFAULT 'SCHEDULED', -- 'SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED'
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 35. Live Session Attendees
CREATE TABLE live_session_attendees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    live_session_id UUID REFERENCES live_sessions(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    attended BOOLEAN DEFAULT FALSE,
    joined_at TIMESTAMPTZ,
    duration_minutes INT DEFAULT 0,
    UNIQUE (live_session_id, user_id)
);

-- 36. 1-on-1 Consultation Slots & Bookings
CREATE TABLE consultation_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    instructor_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    learner_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    scheduled_time TIMESTAMPTZ NOT NULL,
    duration_minutes INT DEFAULT 45,
    is_paid BOOLEAN DEFAULT TRUE,
    fee_amount NUMERIC(10, 2) DEFAULT 0.00,
    meeting_url TEXT,
    status VARCHAR(30) DEFAULT 'CONFIRMED', -- 'CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED'
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 37. Community Spaces & Channels
CREATE TABLE community_channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    channel_type VARCHAR(30) NOT NULL, -- 'COURSE', 'COHORT', 'MEMBERSHIP', 'TOPIC'
    associated_entity_id UUID, -- References course_id, cohort_id, or membership_plan_id
    is_private BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 38. Community Posts
CREATE TABLE community_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel_id UUID REFERENCES community_channels(id) ON DELETE CASCADE,
    author_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255),
    content TEXT NOT NULL,
    media_attachments JSONB DEFAULT '[]'::jsonb,
    is_pinned BOOLEAN DEFAULT FALSE,
    is_locked BOOLEAN DEFAULT FALSE,
    upvotes_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

-- 39. Comments & Replies
CREATE TABLE community_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID REFERENCES community_posts(id) ON DELETE CASCADE,
    parent_comment_id UUID REFERENCES community_comments(id) ON DELETE CASCADE, -- Nested replies
    author_id UUID REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

-- 40. Direct & Group Messages
CREATE TABLE direct_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
    recipient_id UUID REFERENCES users(id) ON DELETE CASCADE,
    group_id UUID,
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 41. Gamification Profiles & Points
CREATE TABLE gamification_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    total_points INT DEFAULT 0,
    current_streak_days INT DEFAULT 0,
    longest_streak_days INT DEFAULT 0,
    last_activity_date DATE DEFAULT CURRENT_DATE,
    current_rank_title VARCHAR(100) DEFAULT 'Novice Tester'
);

-- 42. Point Transactions Ledger
CREATE TABLE point_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    points INT NOT NULL,
    activity_type VARCHAR(50) NOT NULL, -- 'LESSON_COMPLETE', 'QUIZ_PASS', 'LIVE_ATTEND', 'COMMUNITY_HELP'
    reference_id UUID,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 43. Badges & User Badges
CREATE TABLE badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(100) UNIQUE NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    icon_url TEXT NOT NULL,
    criteria_type VARCHAR(50) NOT NULL,
    points_reward INT DEFAULT 100,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_badges (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    badge_id UUID REFERENCES badges(id) ON DELETE CASCADE,
    awarded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, badge_id)
);

-- 44. Challenges
CREATE TABLE challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(100) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    duration_days INT DEFAULT 30,
    tasks_schema JSONB NOT NULL,
    reward_badge_id UUID REFERENCES badges(id) ON DELETE SET NULL,
    reward_points INT DEFAULT 500,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

### 2.8 Automations, Affiliates & Audit Logs

```sql
-- 45. Affiliates
CREATE TABLE affiliates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
    referral_code VARCHAR(50) UNIQUE NOT NULL,
    commission_percentage NUMERIC(5, 2) DEFAULT 20.00,
    status VARCHAR(30) DEFAULT 'PENDING', -- 'PENDING', 'APPROVED', 'SUSPENDED'
    total_earnings NUMERIC(10, 2) DEFAULT 0.00,
    payout_details JSONB,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 46. Affiliate Referrals & Commissions
CREATE TABLE affiliate_commissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    affiliate_id UUID REFERENCES affiliates(id) ON DELETE RESTRICT,
    order_id UUID REFERENCES orders(id) ON DELETE RESTRICT,
    sale_amount NUMERIC(10, 2) NOT NULL,
    commission_amount NUMERIC(10, 2) NOT NULL,
    payout_status VARCHAR(30) DEFAULT 'PENDING', -- 'PENDING', 'APPROVED', 'PAID'
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 47. Workflow Automations
CREATE TABLE automation_workflows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    trigger_event VARCHAR(100) NOT NULL, -- 'LEARNER_ENROLLED', 'USER_INACTIVE_14_DAYS', 'COURSE_COMPLETED'
    conditions JSONB DEFAULT '[]'::jsonb,
    actions JSONB NOT NULL, -- Array of actions: SEND_EMAIL, SEND_WHATSAPP, ADD_COMMUNITY, SCHEDULE_TASK
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 48. Automation Execution Logs
CREATE TABLE automation_execution_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_id UUID REFERENCES automation_workflows(id) ON DELETE CASCADE,
    triggered_by_entity_id UUID NOT NULL,
    execution_status VARCHAR(30) NOT NULL, -- 'SUCCESS', 'FAILED', 'RETRYING'
    error_message TEXT,
    retry_count INT DEFAULT 0,
    executed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 49. Immutable Audit Logs
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL, -- 'COURSE_CREATED', 'PAYMENT_RECEIVED', 'REFUND_ISSUED', 'ROLE_CHANGED'
    entity_type VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100) NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```
