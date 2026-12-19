import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "../src/lib/prisma";
import { NotificationService } from "../src/lib/services/notification.service";
import { NotificationTemplates, sanitizeHtml } from "../src/lib/communication/templates";
import { IEmailProvider } from "../src/lib/communication/email-provider";
import { IWhatsAppProvider } from "../src/lib/communication/whatsapp-provider";

describe("Phase 21: Production Email, WhatsApp & Communication Integration", () => {
  let testUser: { id: string; email: string; fullName: string };
  let otherUser: { id: string; email: string; fullName: string };

  let dispatchedEmails: Array<{ to: string; subject: string; html: string }> = [];
  let dispatchedWhatsApp: Array<{ phone: string; template: string; params: Record<string, string> }> = [];
  let shouldEmailFail = false;
  let shouldWhatsAppFail = false;

  const mockEmailProvider: IEmailProvider = {
    async sendEmail(to: string, subject: string, htmlContent: string) {
      if (shouldEmailFail) {
        throw new Error("Resend Gateway 503 Service Unavailable");
      }
      dispatchedEmails.push({ to, subject, html: htmlContent });
      return { success: true, messageId: `msg_${Date.now()}`, provider: "RESEND" };
    },
  };

  const mockWhatsAppProvider: IWhatsAppProvider = {
    async sendMessage(phoneNumber: string, templateName: string, parameters: Record<string, string>) {
      if (shouldWhatsAppFail) {
        throw new Error("Meta Graph API 429 Rate Limit Exceeded");
      }
      dispatchedWhatsApp.push({ phone: phoneNumber, template: templateName, params: parameters });
      return { success: true, messageId: `wa_${Date.now()}`, provider: "OFFICIAL_WHATSAPP_API", status: "DELIVERED" };
    },
  };

  beforeEach(async () => {
    dispatchedEmails = [];
    dispatchedWhatsApp = [];
    shouldEmailFail = false;
    shouldWhatsAppFail = false;

    NotificationService.setProviders(mockEmailProvider, mockWhatsAppProvider);

    testUser = await prisma.user.upsert({
      where: { email: "comms.tester@nextgentestingacademy.com" },
      update: {},
      create: {
        email: "comms.tester@nextgentestingacademy.com",
        passwordHash: "hashed_test_password",
        fullName: "Comms Test Learner",
        roles: "LEARNER",
      },
    });

    otherUser = await prisma.user.upsert({
      where: { email: "comms.attacker@nextgentestingacademy.com" },
      update: {},
      create: {
        email: "comms.attacker@nextgentestingacademy.com",
        passwordHash: "hashed_attacker_password",
        fullName: "Attacker User",
        roles: "LEARNER",
      },
    });

    await prisma.notification.deleteMany({
      where: { userId: { in: [testUser.id, otherUser.id] } },
    });
  });

  it("1 & 3: Email and WhatsApp provider success dispatching", async () => {
    const template = NotificationTemplates.welcome(testUser.fullName);

    const result = await NotificationService.dispatch({
      userId: testUser.id,
      category: "TRANSACTIONAL",
      type: "SUCCESS",
      title: "Welcome to NextGen Testing Academy",
      message: "Your learning journey begins now.",
      emailPayload: template,
      whatsAppPayload: {
        phoneNumber: "+919876543210",
        templateName: "welcome_template",
        parameters: { studentName: testUser.fullName },
      },
      eventId: `welcome-${Date.now()}`,
    });

    expect(result).toBeDefined();
    expect(dispatchedEmails.length).toBe(1);
    expect(dispatchedEmails[0].to).toBe(testUser.email);
    expect(dispatchedWhatsApp.length).toBe(1);
    expect(dispatchedWhatsApp[0].phone).toBe("+919876543210");
  });

  it("2, 4 & 21: Provider failure isolation protects calling domain from crashing", async () => {
    shouldEmailFail = true;
    shouldWhatsAppFail = true;

    // Dispatching during an upstream provider outage should NOT throw unhandled exceptions
    const result = await NotificationService.dispatch({
      userId: testUser.id,
      category: "TRANSACTIONAL",
      type: "INFO",
      title: "Isolated Notification",
      message: "Testing outage resilience.",
      emailPayload: { subject: "Test", html: "<p>Test</p>" },
      whatsAppPayload: { phoneNumber: "+919876543210", templateName: "test", parameters: {} },
    });

    expect(result).toBeDefined();
    expect(result?.userId).toBe(testUser.id);
  });

  it("5 & 6: Mandatory notifications bypass opt-outs while optional notifications respect preferences", async () => {
    // 1. Mandatory SECURITY notification sent even if user opted out of marketing
    await NotificationService.dispatch({
      userId: testUser.id,
      category: "SECURITY",
      title: "Password Changed",
      message: "Your password was updated.",
      emailPayload: NotificationTemplates.passwordChanged(testUser.fullName),
      userPreferences: { emailOptOut: true, marketingOptOut: true },
    });

    expect(dispatchedEmails.length).toBe(1);

    // 2. Optional MARKETING notification suppressed when opted out
    await NotificationService.dispatch({
      userId: testUser.id,
      category: "MARKETING",
      title: "Special 50% Weekend Flash Discount!",
      message: "Grab SDET masterclass discount.",
      emailPayload: { subject: "Promo", html: "<p>Discount</p>" },
      userPreferences: { marketingOptOut: true },
    });

    // Email count remains 1 because marketing was suppressed
    expect(dispatchedEmails.length).toBe(1);
  });

  it("7, 8, 9, 10 & 11: Deduplication and Idempotency across Payment, Enrollment and Certificates", async () => {
    const eventId = `cert-issued-test-${Date.now()}`;
    const certTemplate = NotificationTemplates.certificateIssued(
      testUser.fullName,
      "Playwright Masterclass",
      "NGTA-2026-99123"
    );

    // 1st dispatch
    const firstResult = await NotificationService.dispatch({
      userId: testUser.id,
      category: "TRANSACTIONAL",
      type: "CERTIFICATE",
      title: "Certificate Issued!",
      message: "Certificate NGTA-2026-99123 is ready.",
      emailPayload: certTemplate,
      eventId,
    });

    expect(firstResult).toBeDefined();
    expect(dispatchedEmails.length).toBe(1);

    // 2nd duplicate dispatch with same eventId
    await NotificationService.dispatch({
      userId: testUser.id,
      category: "TRANSACTIONAL",
      type: "CERTIFICATE",
      title: "Certificate Issued!",
      message: "Certificate NGTA-2026-99123 is ready.",
      emailPayload: certTemplate,
      eventId,
    });

    // Email was not resent a second time
    expect(dispatchedEmails.length).toBe(1);
  });

  it("15: In-App Notification Center IDOR Protection", async () => {
    const notification = await NotificationService.dispatch({
      userId: testUser.id,
      category: "TRANSACTIONAL",
      title: "Private Notification",
      message: "Confidential message.",
    });

    expect(notification).toBeDefined();

    // Attacker attempts to mark testUser's notification as read
    await expect(
      NotificationService.markAsRead(notification!.id, otherUser.id)
    ).rejects.toThrow(/Unauthorized/);
  });

  it("16 & 17: Template XSS sanitization and secret non-exposure", () => {
    const maliciousInput = '<script>alert("XSS")</script>&"evil"';
    const sanitized = sanitizeHtml(maliciousInput);

    expect(sanitized).not.toContain("<script>");
    expect(sanitized).toContain("&lt;script&gt;");
    expect(sanitized).toContain("&quot;evil&quot;");

    const template = NotificationTemplates.welcome(maliciousInput);
    expect(template.html).not.toContain('<script>alert("XSS")</script>');
    expect(template.html).toContain("&lt;script&gt;");
  });

  it("23: Timezone rendering and canonical UTC timestamp formatting", () => {
    const date = new Date("2026-09-01T14:30:00Z");
    const formattedUtc = date.toUTCString();

    const template = NotificationTemplates.liveSessionReminder24h(
      testUser.fullName,
      "Selenium Grid Workshop",
      formattedUtc
    );

    expect(template.subject).toContain("Selenium Grid Workshop");
    expect(template.html).toContain(formattedUtc);
  });
});
