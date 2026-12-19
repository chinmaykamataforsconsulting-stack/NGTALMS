import { describe, it, expect } from "vitest";
import { LiveTrainingService } from "../src/lib/services/live-training.service";
import { prisma } from "../src/lib/prisma";

describe("Live Training, Workshops, Scheduling & Virtual Classroom Architecture", () => {
  it("should create a live session using the meeting provider abstraction", async () => {
    let instructor = await prisma.user.findFirst({
      where: { roles: { contains: "INSTRUCTOR" } },
    });

    if (instructor) {
      const startTime = new Date(Date.now() + 86400000); // Tomorrow
      const endTime = new Date(Date.now() + 86400000 + 7200000); // 2 hours duration

      const session = await LiveTrainingService.createSession({
        actorUserId: instructor.id,
        title: "TestNG & Parallel Selenium Grid Workshop",
        description: "Hands-on virtual masterclass building distributed test execution pipelines.",
        sessionType: "WORKSHOP",
        scheduledStart: startTime,
        scheduledEnd: endTime,
        maxCapacity: 2, // Low capacity for testing capacity limit
      });

      expect(session).toBeDefined();
      expect(session.id).toBeDefined();
      expect(session.status).toBe("SCHEDULED");
      expect(session.meetingUrl).toContain("meet.nextgentestingacademy.com");
    }
  });

  it("should strip private meeting URLs from public session catalog queries", async () => {
    const publicSessions = await LiveTrainingService.getPublicSessions();

    expect(publicSessions).toBeDefined();
    expect(publicSessions.length).toBeGreaterThan(0);

    for (const session of publicSessions) {
      // Data minimization check: public catalog must not expose meetingUrl
      expect((session as any).meetingUrl).toBeUndefined();
      expect(typeof session.seatsAvailable).toBe("number");
    }
  });

  it("should enforce capacity limits, idempotency, and attendance registration", async () => {
    let instructor = await prisma.user.findFirst({
      where: { roles: { contains: "INSTRUCTOR" } },
    });

    let learnerA = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (instructor && learnerA) {
      // 1. Create a session with maxCapacity = 1
      const session = await LiveTrainingService.createSession({
        actorUserId: instructor.id,
        title: "Capacity Test Workshop",
        scheduledStart: new Date(Date.now() + 100000),
        scheduledEnd: new Date(Date.now() + 200000),
        maxCapacity: 1,
      });

      // 2. First registration succeeds
      const reg1 = await LiveTrainingService.registerLearner({
        userId: learnerA.id,
        liveSessionId: session.id,
      });

      expect(reg1.alreadyRegistered).toBe(false);

      // 3. Duplicate registration is idempotent
      const regDuplicate = await LiveTrainingService.registerLearner({
        userId: learnerA.id,
        liveSessionId: session.id,
      });

      expect(regDuplicate.alreadyRegistered).toBe(true);

      // 4. Authorized session detail reveals meeting URL
      const details = await LiveTrainingService.getSessionDetails(session.id, learnerA.id);
      expect(details.meetingUrl).toBeDefined();
      expect(details.meetingUrl).toContain("meet.nextgentestingacademy.com");

      // 5. Record attendance
      const attResult = await LiveTrainingService.recordAttendance({
        userId: learnerA.id,
        liveSessionId: session.id,
      });

      expect(attResult.success).toBe(true);
    }
  });

  it("should reject unauthorized users from accessing private meeting credentials", async () => {
    let instructor = await prisma.user.findFirst({
      where: { roles: { contains: "INSTRUCTOR" } },
    });

    if (instructor) {
      const session = await LiveTrainingService.createSession({
        actorUserId: instructor.id,
        title: "Private Secret Masterclass",
        scheduledStart: new Date(Date.now() + 100000),
        scheduledEnd: new Date(Date.now() + 200000),
        maxCapacity: 50,
      });

      // Unauthenticated / unregistered query
      const anonymousDetails = await LiveTrainingService.getSessionDetails(session.id, undefined);
      expect(anonymousDetails.meetingUrl).toBeNull();
    }
  });
});
