# 10. Security Model & Governance Architecture

## 1. Security Architecture Principles

Security in **NGTA LMS** is designed via **Defense in Depth** across six distinct defensive layers:

```mermaid
graph TD
    Client[Client Request] --> Layer1[Layer 1: Network & Rate Limiting Guard]
    Layer1 --> Layer2[Layer 2: WAF, CORS & Security Headers]
    Layer2 --> Layer3[Layer 3: Authentication & Session Token Verification]
    Layer3 --> Layer4[Layer 4: RBAC & Resource Ownership Guard]
    Layer4 --> Layer5[Layer 5: Strict Input Schema Validation - Zod]
    Layer5 --> Layer6[Layer 6: Parameterized ORM & Secure Data Access]
    Layer6 --> AuditTrail[(Immutable Audit Log Engine)]
```

---

## 2. Defensive Controls & Implementation Specifications

### 2.1 Password Hashing & Authentication
- **Hashing Algorithm:** Passwords hashed with `Argon2id` (memory cost: 65536 KiB, time cost: 3 iterations, parallelism: 4) or `bcrypt` (work factor: 12).
- **Session Tokens:** Stateless cryptographically signed JWTs stored exclusively in `HttpOnly`, `Secure`, `SameSite=Lax` cookies to prevent client-side JavaScript access and mitigate XSS session hijacking.
- **Token Rotation & Invalidation:** Short-lived access tokens (15 minutes) paired with refresh token rotation stored in the database. Password resets or administrative suspensions immediately invalidate all active user sessions.

### 2.2 Role-Based Access Control (RBAC) & Data Scoping
- **Server-Side Enforcement:** Every endpoint and GraphQL/RPC mutation evaluates access rules on the backend; no reliance on frontend UI hiding.
- **Resource Ownership Verification:** Multi-tenant scoping logic ensures instructors can only modify or grade their assigned courses, and learners can only submit/view their personal attempts.
- **Administrative Operation Protection:** Sensitive operations (Role assignments, refund issuance, gateway credential configuration) strictly restricted to `SUPER_ADMIN` with mandatory audit trail logging.

### 2.3 Input Validation & Output Sanitization
- **Strict Schema Validation:** All request payloads (`body`, `query`, `params`) validated against runtime `Zod` schemas before executing domain handlers.
- **XSS Mitigation & Output Encoding:** HTML/Markdown rendering in community posts, lesson notes, and comments sanitized via `DOMPurify` / `sanitize-html` to prevent script injection.
- **SQL Injection Prevention:** 100% of database interactions leverage parameterized queries via PostgreSQL ORM (Prisma / Drizzle), preventing raw SQL concatenation.

### 2.4 CSRF & Cross-Origin Security
- **SameSite Cookie Policy:** `SameSite=Lax` or `Strict` prevents cross-site request forgery for browser sessions.
- **Anti-CSRF Header Check:** State-mutating API requests (`POST`, `PUT`, `DELETE`, `PATCH`) require custom request headers (e.g., `X-Requested-With: XMLHttpRequest` or custom CSRF tokens for form posts).
- **Strict Security Headers (Helmet):**
  - `Content-Security-Policy (CSP)`
  - `Strict-Transport-Security (HSTS: max-age=63072000; includeSubDomains; preload)`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: SAMEORIGIN`
  - `Referrer-Policy: strict-origin-when-cross-origin`

### 2.5 File Upload Validation & Media Security
- **MIME Type & Magic Byte Inspection:** File uploads (Assignment submissions, avatars, course resources) inspected for true binary magic bytes, rejecting disguised executables (`.exe`, `.sh`, `.php`, `.bat`).
- **File Size Limits:** Strictly enforced upload limits (e.g., Avatars: 2MB, Assignment Archives: 25MB, PDF Guides: 50MB, Raw Video: handled via Direct-to-Storage presigned URLs).
- **Secure Cloud Storage:** User files stored in private cloud buckets (S3 / GCS) accessed strictly through short-lived (15-minute) signed URLs.

### 2.6 Rate Limiting & Anti-Abuse
- **Token Bucket Rate Limiting:** Enforced via Redis / In-Memory token bucket:
  - Auth Endpoints (`/api/auth/login`, `/api/auth/register`): Max 5 attempts / minute per IP.
  - Quiz Submissions (`/api/quizzes/:id/submit`): Max 3 submissions / hour.
  - Checkout Initiation (`/api/commerce/checkout`): Max 10 attempts / minute.
  - Public Search & Verify APIs: Max 60 requests / minute.

### 2.7 Immutable Audit Trail
- Every critical event (`USER_CREATED`, `USER_SUSPENDED`, `ROLE_CHANGED`, `COURSE_PUBLISHED`, `COURSE_DELETED`, `PAYMENT_RECEIVED`, `REFUND_ISSUED`, `CERTIFICATE_ISSUED`, `CERTIFICATE_REVOKED`, `CONFIG_CHANGED`) records:
  - `actor_user_id` (Who performed the action)
  - `action` (Normalized action key)
  - `entity_type` & `entity_id` (Target resource)
  - `ip_address` & `user_agent`
  - `metadata` (Diff payload showing before/after changes)
  - `created_at` (Immutable server timestamp)
