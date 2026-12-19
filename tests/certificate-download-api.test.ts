import fs from "fs";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "../src/lib/prisma";
import { generateToken } from "../src/lib/auth";
import { generateCertificatePdf } from "../src/lib/pdf/certificate-pdf";
import { GET } from "../src/app/api/v1/certificates/[id]/download/route";

describe("Certificate PDF Generator & Authorized Download API", () => {
  let ownerUser: any;
  let otherLearnerUser: any;
  let adminUser: any;
  let testCertificate: any;

  beforeAll(async () => {
    // 1. Ensure owner learner exists
    ownerUser = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });
    if (!ownerUser) {
      ownerUser = await prisma.user.create({
        data: {
          email: "learner.pdf@ngta.com",
          fullName: "Aarav Patel",
          passwordHash: "hash123",
          roles: "LEARNER",
        },
      });
    }

    // 2. Ensure second learner exists
    otherLearnerUser = await prisma.user.findFirst({
      where: { email: "e2e.student@ngta.com" },
    });
    if (!otherLearnerUser) {
      otherLearnerUser = await prisma.user.create({
        data: {
          email: "other.learner@ngta.com",
          fullName: "Other Student",
          passwordHash: "hash123",
          roles: "LEARNER",
        },
      });
    }

    // 3. Ensure admin user exists
    adminUser = await prisma.user.findFirst({
      where: { roles: { contains: "ADMIN" } },
    });
    if (!adminUser) {
      adminUser = await prisma.user.create({
        data: {
          email: "admin.cert@ngta.com",
          fullName: "Admin Officer",
          passwordHash: "hash123",
          roles: "ADMIN",
        },
      });
    }

    // 4. Resolve or create course
    let course = await prisma.course.findFirst({
      where: { status: "PUBLISHED" },
    });

    // 5. Create or find certificate belonging to owner
    testCertificate = await prisma.certificate.findFirst({
      where: { userId: ownerUser.id },
    });

    if (!testCertificate) {
      const serial = Math.floor(10000 + Math.random() * 90000);
      testCertificate = await prisma.certificate.create({
        data: {
          certificateNumber: `NGTA-2026-TEST-${serial}`,
          userId: ownerUser.id,
          courseId: course?.id || "demo-course",
          recipientName: ownerUser.fullName,
          courseTitle: course?.title || "Selenium with Java - AI Integrated Masterclass",
          qrVerificationUrl: `http://localhost:3000/verify-certificate/NGTA-2026-TEST-${serial}`,
        },
      });
    }
  });

  afterAll(() => {
    if (fs.existsSync("Certificate-NGTA-2026-31239.pdf")) {
      fs.unlinkSync("Certificate-NGTA-2026-31239.pdf");
    }
    if (fs.existsSync("Certificate-NGTA-2026-8841-REVOKED.pdf")) {
      fs.unlinkSync("Certificate-NGTA-2026-8841-REVOKED.pdf");
    }
  });

  describe("Pure PDF Generator Binary Conformance", () => {
    it("should generate a byte-accurate PDF 1.4 document", () => {
      const buffer = generateCertificatePdf({
        recipientName: "Aarav Patel",
        courseTitle: "Selenium with Java - AI Integrated Masterclass",
        certNumber: "NGTA-2026-8841",
        issueDate: "September 25, 2026",
        signatoryName: "Vikram Sharma",
        signatoryTitle: "Academy Director, NextGen Testing Academy",
      });

      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.length).toBeGreaterThan(1500);

      // Verify PDF header
      const headerStr = buffer.slice(0, 15).toString("binary");
      expect(headerStr).toContain("%PDF-1.4");

      // Verify PDF EOF trailer
      const tailStr = buffer.slice(-20).toString("binary");
      expect(tailStr).toContain("%%EOF");

      // Verify accurate startxref pointer
      const fullContent = buffer.toString("binary");
      const actualXrefIndex = fullContent.lastIndexOf("xref\n0 7");
      const startXrefMarker = fullContent.lastIndexOf("startxref\n") + "startxref\n".length;
      const recordedXref = parseInt(fullContent.slice(startXrefMarker, fullContent.indexOf("\n%%EOF")).trim(), 10);

      expect(actualXrefIndex).toBe(recordedXref);

      // Verify embedded database-backed strings
      expect(fullContent).toContain("Aarav Patel");
      expect(fullContent).toContain("Selenium with Java - AI Integrated Masterclass");
      expect(fullContent).toContain("NGTA-2026-8841");
      expect(fullContent).toContain("Vikram Sharma");
    });
  });

  describe("GET /api/v1/certificates/[id]/download Endpoint Authorization", () => {
    it("should reject unauthenticated requests with 401", async () => {
      const req = new NextRequest(`http://localhost:3000/api/v1/certificates/${testCertificate.certificateNumber}/download`);
      const res = await GET(req, { params: { id: testCertificate.certificateNumber } });

      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error.message).toContain("Authentication required");
    });

    it("should reject unauthorized requests (different learner) with 403", async () => {
      const otherToken = generateToken({
        userId: otherLearnerUser.id,
        email: otherLearnerUser.email,
        fullName: otherLearnerUser.fullName,
        roles: ["LEARNER"],
      });

      const req = new NextRequest(`http://localhost:3000/api/v1/certificates/${testCertificate.certificateNumber}/download`, {
        headers: {
          Cookie: `ngta_session=${otherToken}`,
        },
      });

      const res = await GET(req, { params: { id: testCertificate.certificateNumber } });
      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error.message).toContain("Forbidden");
    });

    it("should return 404 for non-existent certificate", async () => {
      const ownerToken = generateToken({
        userId: ownerUser.id,
        email: ownerUser.email,
        fullName: ownerUser.fullName,
        roles: ["LEARNER"],
      });

      const req = new NextRequest("http://localhost:3000/api/v1/certificates/NON_EXISTENT_ID/download", {
        headers: {
          Cookie: `ngta_session=${ownerToken}`,
        },
      });

      const res = await GET(req, { params: { id: "NON_EXISTENT_ID" } });
      expect(res.status).toBe(404);
      const json = await res.json();
      expect(json.success).toBe(false);
    });

    it("should allow the verified certificate owner to download with 200 and valid PDF headers", async () => {
      const ownerToken = generateToken({
        userId: ownerUser.id,
        email: ownerUser.email,
        fullName: ownerUser.fullName,
        roles: ["LEARNER"],
      });

      const req = new NextRequest(`http://localhost:3000/api/v1/certificates/${testCertificate.certificateNumber}/download`, {
        headers: {
          Cookie: `ngta_session=${ownerToken}`,
        },
      });

      const res = await GET(req, { params: { id: testCertificate.certificateNumber } });
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("application/pdf");
      expect(res.headers.get("content-disposition")).toContain(`attachment; filename="Certificate-${testCertificate.certificateNumber}.pdf"`);

      const arrayBuffer = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      expect(buffer.slice(0, 8).toString("binary")).toContain("%PDF-1.4");
      expect(buffer.toString("binary")).toContain(testCertificate.certificateNumber);
    });

    it("should allow an ADMIN to download any certificate with 200", async () => {
      const adminToken = generateToken({
        userId: adminUser.id,
        email: adminUser.email,
        fullName: adminUser.fullName,
        roles: ["ADMIN"],
      });

      const req = new NextRequest(`http://localhost:3000/api/v1/certificates/${testCertificate.certificateNumber}/download`, {
        headers: {
          Cookie: `ngta_session=${adminToken}`,
        },
      });

      const res = await GET(req, { params: { id: testCertificate.certificateNumber } });
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("application/pdf");
    });

    it("should allow public verification download when ?public=true is provided without session token", async () => {
      const req = new NextRequest(`http://localhost:3000/api/v1/certificates/${testCertificate.certificateNumber}/download?public=true`);
      const res = await GET(req, { params: { id: testCertificate.certificateNumber } });

      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("application/pdf");
      expect(res.headers.get("content-disposition")).toContain(`attachment; filename="Certificate-${testCertificate.certificateNumber}.pdf"`);

      const arrayBuffer = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      expect(buffer.slice(0, 8).toString("binary")).toContain("%PDF-1.4");
    });

    it("should generate valid PDF for seeded demo certificate NGTA-2026-8841 via public link", async () => {
      const req = new NextRequest("http://localhost:3000/api/v1/certificates/NGTA-2026-8841/download?public=true");
      const res = await GET(req, { params: { id: "NGTA-2026-8841" } });

      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("application/pdf");
      expect(res.headers.get("content-disposition")).toContain('attachment; filename="Certificate-NGTA-2026-8841.pdf"');

      const arrayBuffer = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      expect(buffer.slice(0, 8).toString("binary")).toContain("%PDF-1.4");
      expect(buffer.toString("binary")).toContain("NGTA-2026-8841");
    });
  });

  describe("Section 16: Certificate Status Accuracy & Cross-View Consistency", () => {
    it("Test 1 — Issued Certificate: should generate normal PDF without REVOKED text for status=ISSUED", async () => {
      const ownerToken = generateToken({
        userId: ownerUser.id,
        email: ownerUser.email,
        fullName: ownerUser.fullName,
        roles: ["LEARNER"],
      });

      const req = new NextRequest("http://localhost:3000/api/v1/certificates/NGTA-2026-31239/download", {
        headers: {
          Cookie: `ngta_session=${ownerToken}`,
        },
      });

      const res = await GET(req, { params: { id: "NGTA-2026-31239" } });
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("application/pdf");

      const arrayBuffer = await res.arrayBuffer();
      const pdfBuffer = Buffer.from(arrayBuffer);
      fs.writeFileSync("Certificate-NGTA-2026-31239.pdf", pdfBuffer);
      const pdfText = pdfBuffer.toString("binary");

      expect(pdfText).toContain("%PDF");
      expect(pdfText).toContain("NGTA-2026-31239");
      expect(pdfText).toContain("Aarav Patel");
      expect(pdfText).not.toContain("CERTIFICATE REVOKED");
      expect(pdfText).not.toContain("Status: REVOKED");
      expect(pdfText).toContain("Verification: Cryptographically Verified");
    });

    it("Test 2 — Revoked Certificate: should generate revoked watermark for status=REVOKED", async () => {
      const adminToken = generateToken({
        userId: adminUser.id,
        email: adminUser.email,
        fullName: adminUser.fullName,
        roles: ["ADMIN"],
      });

      const req = new NextRequest("http://localhost:3000/api/v1/certificates/NGTA-2026-8841/download", {
        headers: {
          Cookie: `ngta_session=${adminToken}`,
        },
      });

      const res = await GET(req, { params: { id: "NGTA-2026-8841" } });
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("application/pdf");

      const arrayBuffer = await res.arrayBuffer();
      const pdfBuffer = Buffer.from(arrayBuffer);
      fs.writeFileSync("Certificate-NGTA-2026-8841-REVOKED.pdf", pdfBuffer);
      const pdfText = pdfBuffer.toString("binary");

      expect(pdfText).toContain("%PDF");
      expect(pdfText).toContain("NGTA-2026-8841");
      expect(pdfText).toContain("*** CERTIFICATE REVOKED ***");
      expect(pdfText).toContain("Status: REVOKED");
    });

    it("Test 3 — Ownership Security Enforcement", async () => {
      // 1. Unauthenticated -> 401
      const unauthReq = new NextRequest("http://localhost:3000/api/v1/certificates/NGTA-2026-31239/download");
      const unauthRes = await GET(unauthReq, { params: { id: "NGTA-2026-31239" } });
      expect(unauthRes.status).toBe(401);

      // 2. Different Learner -> 403
      const otherToken = generateToken({
        userId: otherLearnerUser.id,
        email: otherLearnerUser.email,
        fullName: otherLearnerUser.fullName,
        roles: ["LEARNER"],
      });
      const diffReq = new NextRequest("http://localhost:3000/api/v1/certificates/NGTA-2026-31239/download", {
        headers: { Cookie: `ngta_session=${otherToken}` },
      });
      const diffRes = await GET(diffReq, { params: { id: "NGTA-2026-31239" } });
      expect(diffRes.status).toBe(403);

      // 3. Certificate Owner -> 200
      const ownerToken = generateToken({
        userId: ownerUser.id,
        email: ownerUser.email,
        fullName: ownerUser.fullName,
        roles: ["LEARNER"],
      });
      const ownerReq = new NextRequest("http://localhost:3000/api/v1/certificates/NGTA-2026-31239/download", {
        headers: { Cookie: `ngta_session=${ownerToken}` },
      });
      const ownerRes = await GET(ownerReq, { params: { id: "NGTA-2026-31239" } });
      expect(ownerRes.status).toBe(200);

      // 4. Admin -> 200
      const adminToken = generateToken({
        userId: adminUser.id,
        email: adminUser.email,
        fullName: adminUser.fullName,
        roles: ["ADMIN"],
      });
      const adminReq = new NextRequest("http://localhost:3000/api/v1/certificates/NGTA-2026-31239/download", {
        headers: { Cookie: `ngta_session=${adminToken}` },
      });
      const adminRes = await GET(adminReq, { params: { id: "NGTA-2026-31239" } });
      expect(adminRes.status).toBe(200);
    });

    it("Test 4 — Status Consistency Across Representations", async () => {
      // Database record
      const cert31239 = await prisma.certificate.findUnique({
        where: { certificateNumber: "NGTA-2026-31239" },
      });
      expect(cert31239).toBeDefined();
      expect(cert31239?.isRevoked).toBe(false);

      const cert8841 = await prisma.certificate.findUnique({
        where: { certificateNumber: "NGTA-2026-8841" },
      });
      expect(cert8841).toBeDefined();
      expect(cert8841?.isRevoked).toBe(true);
      expect(cert8841?.revokedReason).toContain("Academic integrity violation");

      // Verify PDF generation matches database status
      const pdfBuffer31239 = generateCertificatePdf({
        recipientName: cert31239!.recipientName,
        courseTitle: cert31239!.courseTitle,
        certNumber: cert31239!.certificateNumber,
        issueDate: "September 25, 2026",
        isRevoked: cert31239!.isRevoked,
        status: cert31239!.isRevoked ? "REVOKED" : "ISSUED",
      });
      expect(pdfBuffer31239.toString("binary")).not.toContain("CERTIFICATE REVOKED");

      const pdfBuffer8841 = generateCertificatePdf({
        recipientName: cert8841!.recipientName,
        courseTitle: cert8841!.courseTitle,
        certNumber: cert8841!.certificateNumber,
        issueDate: "August 20, 2026",
        isRevoked: cert8841!.isRevoked,
        status: cert8841!.isRevoked ? "REVOKED" : "ISSUED",
      });
      expect(pdfBuffer8841.toString("binary")).toContain("*** CERTIFICATE REVOKED ***");
      expect(pdfBuffer8841.toString("binary")).toContain("Status: REVOKED");
    });
  });
});

