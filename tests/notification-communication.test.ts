import { describe, it, expect } from "vitest";
import { NotificationTemplates } from "../src/lib/communication/templates";
import { NotificationService } from "../src/lib/services/notification.service";
import { MockEmailProvider } from "../src/lib/communication/email-provider";
import { MockWhatsAppProvider } from "../src/lib/communication/whatsapp-provider";
import { prisma } from "../src/lib/prisma";

describe("Notification, Email & Communication System", () => {
  it("should render and sanitize HTML email templates preventing script injection", () => {
    const maliciousName = "<script>alert('pwned')</script>Aarav";
    const emailPayload = NotificationTemplates.welcome(maliciousName);

    expect(emailPayload.subject).toContain("Welcome");
    expect(emailPayload.html).not.toContain("<script>");
    expect(emailPayload.html).toContain("&lt;script&gt;");
  });

  it("should dispatch in-app and email notifications with downstream failure isolation", async () => {
    let learner = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (!learner) {
      learner = await prisma.user.create({
        data: {
          email: "learner.notif@nextgentestingacademy.com",
          fullName: "Notif Learner",
          passwordHash: "hash123",
          roles: "LEARNER",
        },
      });
    }

    if (learner) {
      const emailPayload = NotificationTemplates.enrollmentConfirmed(
        learner.fullName,
        "Selenium with Java Masterclass",
        "selenium-with-java-ai-masterclass"
      );

      const notif = await NotificationService.dispatch({
        userId: learner.id,
        category: "TRANSACTIONAL",
        type: "SUCCESS",
        title: "Enrollment Active!",
        message: "You are officially enrolled in Selenium Masterclass.",
        actionUrl: "/app/learning/selenium-with-java-ai-masterclass",
        emailPayload,
        eventId: `evt_test_${Date.now()}`,
      });

      expect(notif).toBeDefined();
      expect(notif?.userId).toBe(learner.id);
      expect(notif?.isRead).toBe(false);

      // Verify in database
      const found = await prisma.notification.findUnique({
        where: { id: notif!.id },
      });

      expect(found).toBeDefined();
      expect(found?.title).toBe("Enrollment Active!");
    }
  });

  it("should prevent duplicate notifications for idempotent events", async () => {
    let learner = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (learner) {
      const testTitle = `Idempotent Test ${Date.now()}`;
      const testMessage = "Test Idempotent message payload";

      // First dispatch
      const first = await NotificationService.dispatch({
        userId: learner.id,
        category: "TRANSACTIONAL",
        title: testTitle,
        message: testMessage,
        eventId: "duplicate_event_key_1",
      });

      // Second dispatch with same event payload
      const second = await NotificationService.dispatch({
        userId: learner.id,
        category: "TRANSACTIONAL",
        title: testTitle,
        message: testMessage,
        eventId: "duplicate_event_key_1",
      });

      expect(first?.id).toBe(second?.id);
    }
  });

  it("should isolate provider errors so calling transactions do not crash", async () => {
    let learner = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (learner) {
      // Mock faulty email provider
      const faultyEmailProvider = {
        sendEmail: async () => {
          throw new Error("Resend Gateway 503 Outage");
        },
      };

      NotificationService.setProviders(faultyEmailProvider as any, new MockWhatsAppProvider());

      // Calling dispatch must NOT throw despite email failure
      const notif = await NotificationService.dispatch({
        userId: learner.id,
        category: "TRANSACTIONAL",
        title: "Payment Confirmed",
        message: "Your payment was processed.",
        emailPayload: {
          subject: "Test Subject",
          html: "<p>Test</p>",
        },
      });

      expect(notif).toBeDefined();

      // Reset providers
      NotificationService.setProviders(new MockEmailProvider(), new MockWhatsAppProvider());
    }
  });

  it("should enforce object-level authorization (IDOR protection) on marking notifications read", async () => {
    let learnerA = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    let learnerB = await prisma.user.findFirst({
      where: { email: "instructor@nextgentestingacademy.com" },
    });

    if (learnerA && learnerB) {
      const notif = await prisma.notification.create({
        data: {
          userId: learnerA.id,
          title: "Private Notification for Learner A",
          message: "Secure information",
          isRead: false,
        },
      });

      // Learner B attempting to mark Learner A's notification as read must be rejected
      await expect(
        NotificationService.markAsRead(notif.id, learnerB.id)
      ).rejects.toThrow(/Unauthorized/);
    }
  });
});
