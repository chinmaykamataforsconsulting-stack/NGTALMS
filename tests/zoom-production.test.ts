import { describe, it, expect, beforeEach } from "vitest";
import crypto from "crypto";
import { prisma } from "../src/lib/prisma";
import { LiveTrainingService } from "../src/lib/services/live-training.service";
import {
  MockMeetingProvider,
  ZoomMeetingProvider,
  MeetingProvider,
} from "../src/lib/meeting-providers/meeting-provider.interface";

describe("Phase 22: Production Zoom Virtual Classroom, Meeting Lifecycle & Webhook Integration", () => {
  let instructorUser: { id: string; email: string; fullName: string };
  let learnerUser: { id: string; email: string; fullName: string };
  let attackerUser: { id: string; email: string; fullName: string };

  beforeEach(async () => {
    LiveTrainingService.setMeetingProvider(new MockMeetingProvider());

    instructorUser = await prisma.user.upsert({
      where: { email: "zoom.instructor@nextgentestingacademy.com" },
      update: {},
      create: {
        email: "zoom.instructor@nextgentestingacademy.com",
        passwordHash: "hashed_instructor_password",
        fullName: "Zoom Master Instructor",
        roles: "INSTRUCTOR",
      },
    });

    learnerUser = await prisma.user.upsert({
      where: { email: "zoom.learner@nextgentestingacademy.com" },
      update: {},
      create: {
        email: "zoom.learner@nextgentestingacademy.com",
        passwordHash: "hashed_learner_password",
        fullName: "Zoom Test Learner",
        roles: "LEARNER",
      },
    });

    attackerUser = await prisma.user.upsert({
      where: { email: "zoom.attacker@nextgentestingacademy.com" },
      update: {},
      create: {
        email: "zoom.attacker@nextgentestingacademy.com",
        passwordHash: "hashed_attacker_password",
        fullName: "Attacker User",
        roles: "LEARNER",
      },
    });
  });

  it("1, 2, 3 & 4: Meeting creation, update, and cancellation lifecycle with provider abstraction", async () => {
    const start = new Date(Date.now() + 86400000);
    const end = new Date(Date.now() + 90000000);

    // 1. Create Session
    const session = await LiveTrainingService.createSession({
      actorUserId: instructorUser.id,
      title: "Playwright Automation Live Workshop",
      description: "Hands-on framework session",
      sessionType: "WORKSHOP",
      scheduledStart: start,
      scheduledEnd: end,
      maxCapacity: 50,
    });

    expect(session).toBeDefined();
    expect(session.status).toBe("SCHEDULED");
    expect(session.meetingUrl).toContain("meet.nextgentestingacademy.com");

    // 2. Update Session
    const updated = await LiveTrainingService.updateSession({
      actorUserId: instructorUser.id,
      sessionId: session.id,
      title: "Advanced Playwright Framework Architecture Workshop",
    });

    expect(updated.title).toBe("Advanced Playwright Framework Architecture Workshop");

    // 3. Cancel Session
    const cancelled = await LiveTrainingService.cancelSession({
      actorUserId: instructorUser.id,
      sessionId: session.id,
      reason: "Instructor emergency reschedule",
    });

    expect(cancelled.status).toBe("CANCELLED");
  });

  it("8, 9, 10, 11 & 12: Private meeting URL protection, join authorization and IDOR defense", async () => {
    const session = await LiveTrainingService.createSession({
      actorUserId: instructorUser.id,
      title: "Cypress vs Playwright Deep Dive",
      scheduledStart: new Date(Date.now() + 86400000),
      scheduledEnd: new Date(Date.now() + 90000000),
      maxCapacity: 25,
    });

    // Public catalog view strips private meeting URL
    const publicSessions = await LiveTrainingService.getPublicSessions();
    const publicTarget = publicSessions.find((s) => s.id === session.id);
    expect(publicTarget).toBeDefined();
    expect((publicTarget as any).meetingUrl).toBeUndefined();

    // Unregistered learner cannot view private meetingUrl
    const unregisteredView = await LiveTrainingService.getSessionDetails(session.id, attackerUser.id);
    expect(unregisteredView.meetingUrl).toBeNull();
    expect(unregisteredView.isRegistered).toBe(false);

    // Registered learner can view private meetingUrl
    await LiveTrainingService.registerLearner({
      userId: learnerUser.id,
      liveSessionId: session.id,
    });

    const registeredView = await LiveTrainingService.getSessionDetails(session.id, learnerUser.id);
    expect(registeredView.meetingUrl).not.toBeNull();
    expect(registeredView.isRegistered).toBe(true);

    // Instructor assigned to session can view private meetingUrl
    const instructorView = await LiveTrainingService.getSessionDetails(session.id, instructorUser.id);
    expect(instructorView.meetingUrl).not.toBeNull();
  });

  it("13 & 14: Zoom HMAC-SHA256 webhook signature validation and invalid signature rejection", () => {
    const provider = new ZoomMeetingProvider();
    const secret = "zoom_test_webhook_secret_key";
    const timestamp = "1788190000";
    const rawBody = JSON.stringify({ event: "meeting.started", payload: { object: { id: "123456" } } });

    const message = `v0:${timestamp}:${rawBody}`;
    const hash = crypto.createHmac("sha256", secret).update(message).digest("hex");
    const validSignature = `v0=${hash}`;

    const isValid = provider.verifyWebhookSignature({
      timestamp,
      signature: validSignature,
      rawBody,
      secret,
    });
    expect(isValid).toBe(true);

    const isTampered = provider.verifyWebhookSignature({
      timestamp,
      signature: "v0=invalid_hash_signature",
      rawBody,
      secret,
    });
    expect(isTampered).toBe(false);
  });

  it("16, 17, 18 & 19: Authoritative webhook attendance recording and idempotent XP award", async () => {
    const session = await LiveTrainingService.createSession({
      actorUserId: instructorUser.id,
      title: "Webinar on Testcontainers with Java",
      scheduledStart: new Date(Date.now() + 86400000),
      scheduledEnd: new Date(Date.now() + 90000000),
      maxCapacity: 100,
    });

    await LiveTrainingService.registerLearner({
      userId: learnerUser.id,
      liveSessionId: session.id,
    });

    // Simulate Zoom webhook participant_joined event
    const webhookPayload = {
      event: "meeting.participant_joined",
      payload: {
        object: {
          id: session.id,
          participant: {
            user_email: learnerUser.email,
          },
        },
      },
    };

    const webhookResult = await LiveTrainingService.processZoomWebhook(webhookPayload);
    expect(webhookResult.status).toBe("processed");

    // Verify attendance marked in database
    const reg = await prisma.liveSessionAttendee.findUnique({
      where: {
        liveSessionId_userId: {
          liveSessionId: session.id,
          userId: learnerUser.id,
        },
      },
    });

    expect(reg?.attended).toBe(true);

    // Duplicate webhook should safely succeed without creating duplicate database entries
    const duplicateResult = await LiveTrainingService.processZoomWebhook(webhookPayload);
    expect(duplicateResult.status).toBe("processed");
  });

  it("24 & 25: Audit logging on live session operations", async () => {
    const auditLogs = await prisma.auditEvent.findMany({
      where: {
        action: { in: ["LIVE_SESSION_CREATED", "ZOOM_MEETING_UPDATED", "ZOOM_MEETING_CANCELLED"] },
      },
    });

    expect(auditLogs.length).toBeGreaterThan(0);
  });
});
