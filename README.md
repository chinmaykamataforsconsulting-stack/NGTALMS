# NextGen Testing Academy (NGTA) LMS

NextGen Testing Academy (NGTA) LMS is an enterprise-grade learning management system engineered specifically for software quality engineering and SDET education. Built with Next.js 14 App Router, TypeScript, Tailwind CSS, Prisma ORM, and Vitest.

---

## 🚀 Key Subsystems & Architecture

1. **Identity, Auth & Access Control:** Multi-role RBAC (`SUPER_ADMIN`, `ADMIN`, `INSTRUCTOR`, `CONTENT_MANAGER`, `SUPPORT_STAFF`, `LEARNER`, `GUEST`) with HTTP-only cookie sessions and server-authoritative route protection.
2. **Curriculum & Learning Engine:** Modular course builder, chapter/lesson player with video streaming, lesson completion tracking, and automated drip-scheduling.
3. **Assessment & Tamper-Proof Certification:** Server-scored quizzes, pass-percentage enforcement, unique serial numbers, and public QR verification endpoints (`/verify-certificate/[id]`).
4. **Commerce, Orders & Payments:** Server-authoritative pricing calculation, coupon redemption, atomic order settlement, Razorpay payment verification, and HMAC-SHA256 webhook handling.
5. **Communication & Virtual Classrooms:** 13 standardized responsive HTML email templates (Resend), Meta WhatsApp notifications, and Zoom Server-to-Server OAuth integration with authoritative attendance tracking.
6. **Gamification & Engagement:** Append-only XP ledger (`PointTransaction`), daily streak tracking, SDET rank calculation, and public leaderboard.
7. **Platform Operations & Disaster Recovery:** Distributed Upstash Redis rate limiting, deterministic background reminder scheduler (`/api/v1/cron/reminders`), structured JSON logging with credential redaction, pre-flight migration safety guards, and database recovery validation.

---

## 🛠️ Technology Stack

- **Framework:** [Next.js 14](https://nextjs.org/) (App Router, Server Components & Route Handlers)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) & Lucide React Icons
- **Database & ORM:** [Prisma ORM](https://www.prisma.io/) (SQLite for local zero-config dev, PostgreSQL for production)
- **Authentication:** JWT sessions with `bcryptjs` password hashing
- **Testing:** [Vitest](https://vitest.dev/) (20 test suites, 92 automated tests)

---

## 📁 Repository Structure

```
.
├── docs/                 # Architectural specifications, runbooks, and phase implementation reports
├── prisma/               # Prisma schema, migrations, and seed data
│   └── schema.prisma
├── src/
│   ├── app/              # Next.js App Router (53 static and dynamic routes)
│   │   ├── (public)/     # Public marketing, catalog, checkout, and verification pages
│   │   ├── admin/        # Admin control center and governance dashboard
│   │   ├── api/          # Secure REST API route handlers
│   │   ├── app/          # Authenticated learner portal and course player
│   │   └── instructor/   # Instructor authoring workspace and course builder
│   ├── components/       # NextGen Horizon UI design system components
│   └── lib/              # Core business services, providers, auth, logger, and prisma client
├── tests/                # Comprehensive Vitest unit and integration test suites
├── .env.example          # Safe environment configuration template
└── README.md
```

---

## ⚡ Getting Started

### 1. Prerequisites
- Node.js 20.x LTS or higher
- npm 10.x or higher

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/nextgentestingacademy/NGTA-LMS.git
cd NGTA-LMS

# Install dependencies
npm install

# Setup environment variables
cp .env.example .env
```

### 3. Database Initialization
```bash
# Generate Prisma Client
npx prisma generate

# Push database schema (development)
npx prisma db push

# Seed initial curriculum and roles
npm run prisma:seed
```

### 4. Running the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Running Tests & Production Build

```bash
# Run complete test suite (92 tests across 20 suites)
npm test

# Build optimized production bundle
npm run build
```

---

## 📄 License & Governance

Proprietary and confidential. Developed for NextGen Testing Academy. All rights reserved.
