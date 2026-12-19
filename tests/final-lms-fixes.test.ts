import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { middleware } from "../src/middleware";
import { NextRequest } from "next/server";
import { generateToken } from "../src/lib/auth";
import { POST as logoutPost } from "../src/app/api/v1/auth/logout/route";

describe("Final LMS Fixes Validation Suite", () => {
  const rootDir = path.resolve(__dirname, "..");

  // ========================================================
  // BUG #1: AUTHENTICATION, AUTO-LOGIN & SESSION MANAGEMENT
  // ========================================================
  describe("Bug #1: Authentication, Auto-Login & Session Security", () => {
    it("should redirect unauthenticated visitor from / to /auth/login", () => {
      const req = new NextRequest("http://localhost:3000/");
      const res = middleware(req);
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("http://localhost:3000/auth/login");
    });

    it("should redirect unauthenticated visitor from /login to /auth/login", () => {
      const req = new NextRequest("http://localhost:3000/login");
      const res = middleware(req);
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("http://localhost:3000/auth/login");
    });

    it("should redirect authenticated LEARNER from / to /app/dashboard", () => {
      const token = generateToken({
        userId: "user-123",
        email: "learner@test.com",
        fullName: "Test Learner",
        roles: ["LEARNER"],
      });
      const req = new NextRequest("http://localhost:3000/", {
        headers: { cookie: `ngta_session=${token}` },
      });
      const res = middleware(req);
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("http://localhost:3000/app/dashboard");
    });

    it("should redirect authenticated INSTRUCTOR from / to /instructor/dashboard", () => {
      const token = generateToken({
        userId: "inst-123",
        email: "instructor@test.com",
        fullName: "Test Instructor",
        roles: ["INSTRUCTOR"],
      });
      const req = new NextRequest("http://localhost:3000/", {
        headers: { cookie: `ngta_session=${token}` },
      });
      const res = middleware(req);
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("http://localhost:3000/instructor/dashboard");
    });

    it("should redirect unauthenticated visitor from protected /app/* to /auth/login with redirect param", () => {
      const req = new NextRequest("http://localhost:3000/app/certificates");
      const res = middleware(req);
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe(
        "http://localhost:3000/auth/login?redirect=%2Fapp%2Fcertificates"
      );
    });

    it("should ensure logout clears the root-scoped ngta_session cookie with maxAge: 0 and path: /", async () => {
      const res = await logoutPost();
      const setCookie = res.headers.get("set-cookie");
      expect(setCookie).toBeDefined();
      expect(setCookie).toContain("ngta_session=");
      expect(setCookie).toContain("Path=/");
      expect(setCookie).toContain("Max-Age=0");
    });

    it("should not hardcode default login credentials in login form state", () => {
      const loginPagePath = path.join(rootDir, "src/app/auth/login/page.tsx");
      const content = fs.readFileSync(loginPagePath, "utf-8");
      expect(content).toContain('useState("")');
      expect(content).not.toContain('useState("learner@nextgentestingacademy.com")');
    });

    it("should verify no protected pages or APIs fallback to demo user", () => {
      const filesToCheck = [
        "src/app/app/dashboard/page.tsx",
        "src/app/app/learning/my-courses/page.tsx",
        "src/app/app/certificates/page.tsx",
        "src/app/app/courses/page.tsx",
        "src/app/api/v1/consultations/my-bookings/route.ts",
        "src/app/api/v1/community/posts/[id]/comments/route.ts",
        "src/app/api/v1/commerce/orders/[id]/route.ts",
      ];

      for (const file of filesToCheck) {
        const filePath = path.join(rootDir, file);
        const content = fs.readFileSync(filePath, "utf-8");
        expect(content).not.toContain('email: "learner@nextgentestingacademy.com"');
      }
    });
  });

  // ========================================================
  // BUG #2: LMS CERTIFICATE VERIFICATION ROUTING
  // ========================================================
  describe("Bug #2: Certificate Verification Inside LMS Shell", () => {
    it("should link Verify button in CertificateCard to /app/certificates/[id] without target=_blank", () => {
      const cardPath = path.join(rootDir, "src/components/domain/certificate-card.tsx");
      const content = fs.readFileSync(cardPath, "utf-8");
      expect(content).toContain("href={`/app/certificates/${certificateNumber}`}");
      expect(content).not.toContain('href={`/verify-certificate/${certificateNumber}`}');
      expect(content).not.toContain('target="_blank"');
    });

    it("should wrap /app/* in LearnerLayout via app/layout.tsx and have dedicated certificate verification page", () => {
      const appLayoutPath = path.join(rootDir, "src/app/app/layout.tsx");
      const appLayoutContent = fs.readFileSync(appLayoutPath, "utf-8");
      expect(appLayoutContent).toContain("LearnerLayout");

      const certPagePath = path.join(rootDir, "src/app/app/certificates/[id]/page.tsx");
      expect(fs.existsSync(certPagePath)).toBe(true);

      const certPageContent = fs.readFileSync(certPagePath, "utf-8");
      expect(certPageContent).toContain("DownloadCertificateButton");
      expect(certPageContent).toContain("payload.userId");
      expect(certPageContent).toContain("Back to My Certificates");
    });

    it("should keep public certificate verification route at /verify-certificate/[id] intact", () => {
      const publicCertPath = path.join(rootDir, "src/app/verify-certificate/[id]/page.tsx");
      expect(fs.existsSync(publicCertPath)).toBe(true);

      const content = fs.readFileSync(publicCertPath, "utf-8");
      expect(content).toContain("Navbar");
      expect(content).toContain("Footer");
      expect(content).toContain("DownloadCertificateButton");
    });
  });

  // ========================================================
  // BUG #3: COMPULSORY PHONE NUMBER VALIDATION
  // ========================================================
  describe("Bug #3: Mandatory Phone Number Validation", () => {
    it("should require phone number in PATCH /api/v1/auth/profile route", () => {
      const profileRoutePath = path.join(rootDir, "src/app/api/v1/auth/profile/route.ts");
      const content = fs.readFileSync(profileRoutePath, "utf-8");

      expect(content).toContain("Phone number is required");
      expect(content).toContain("isValidFormat");
      expect(content).toContain("status: 400");
    });

    it("should preserve nullable String? in Prisma schema for database safety", () => {
      const schemaPath = path.join(rootDir, "prisma/schema.prisma");
      const content = fs.readFileSync(schemaPath, "utf-8");
      expect(content).toMatch(/phoneNumber\s+String\?/);
    });

    it("should display Phone Number Required and client validation in settings page", () => {
      const settingsPath = path.join(rootDir, "src/app/app/settings/page.tsx");
      const content = fs.readFileSync(settingsPath, "utf-8");

      expect(content).toContain("Phone Number");
      expect(content).toContain("Required");
      expect(content).toContain("Phone number is required");
      expect(content).toContain("/api/v1/auth/profile");
    });
  });
});
