import { prisma } from "@/lib/prisma";
import { MockMeetingProvider, ZoomMeetingProvider, MeetingProvider } from "../meeting-providers/meeting-provider.interface";
import { NotificationService } from "./notification.service";
import { GamificationService } from "./gamification.service";
import { logger } from "@/lib/logger";

let meetingProvider: MeetingProvider =
  process.env.NODE_ENV === "production" && process.env.ZOOM_CLIENT_ID
    ? new ZoomMeetingProvider()
    : new MockMeetingProvider();

export interface LiveSessionPublicView {
  id: string;
  title: string;
  description: string | null;
  sessionType: string;
  scheduledStart: Date;
  scheduledEnd: Date;
  maxCapacity: number;
  registeredCount: number;
  seatsAvailable: number;
  status: string;
  instructorName: string;
  courseTitle: string | null;
}

export class LiveTrainingService {
  /**
   * Sets custom provider for testing or dependency injection.
   */
  static setMeetingProvider(provider: MeetingProvider) {
    meetingProvider = provider;
  }

  /**
   * Creates a new live workshop or masterclass session.
   */
  static async createSession(params: {
    actorUserId: string;
    title: string;
    description?: string;
    sessionType?: string;
    courseId?: string;
    scheduledStart: Date;
    scheduledEnd: Date;
    maxCapacity?: number;
  }) {
    const {
      actorUserId,
      title,
      description,
      sessionType = "WORKSHOP",
      courseId,
      scheduledStart,
      scheduledEnd,
      maxCapacity = 100,
    } = params;

    // 1. Verify actor permissions
    const actor = await prisma.user.findUnique({
      where: { id: actorUserId },
      select: { id: true, fullName: true, roles: true },
    });

    if (
      !actor ||
      (!actor.roles.includes("INSTRUCTOR") &&
        !actor.roles.includes("ADMIN") &&
        !actor.roles.includes("SUPER_ADMIN"))
    ) {
      throw new Error("Unauthorized: Only instructors and administrators may create live sessions.");
    }

    // 2. Provision meeting room via provider abstraction
    const durationMinutes = Math.max(
      30,
      Math.round((scheduledEnd.getTime() - scheduledStart.getTime()) / (1000 * 60))
    );

    const roomInfo = await meetingProvider.createMeeting({
      title,
      startTime: scheduledStart,
      durationMinutes,
    });

    // 3. Persist session in database
    const session = await prisma.liveSession.create({
      data: {
        title,
        description: description || null,
        sessionType,
        instructorId: actorUserId,
        courseId: courseId || null,
        scheduledStart,
        scheduledEnd,
        maxCapacity,
        meetingUrl: roomInfo.joinUrl,
        status: "SCHEDULED",
      },
      include: {
        instructor: { select: { id: true, fullName: true } },
        course: { select: { id: true, title: true } },
      },
    });

    // 4. Audit Logging
    await prisma.auditEvent.create({
      data: {
        actorUserId,
        action: "LIVE_SESSION_CREATED",
        entityType: "LiveSession",
        entityId: session.id,
        metadata: JSON.stringify({
          title,
          provider: roomInfo.provider,
          meetingId: roomInfo.meetingId,
        }),
      },
    });

    return session;
  }

  /**
   * Updates an existing live session and syncs with provider.
   */
  static async updateSession(params: {
    actorUserId: string;
    sessionId: string;
    title?: string;
    description?: string;
    scheduledStart?: Date;
    scheduledEnd?: Date;
    maxCapacity?: number;
  }) {
    const { actorUserId, sessionId, title, description, scheduledStart, scheduledEnd, maxCapacity } = params;

    const session = await prisma.liveSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new Error("Live session not found.");
    }

    // Authorization check: Assigned instructor or Admin
    const actor = await prisma.user.findUnique({
      where: { id: actorUserId },
      select: { id: true, roles: true },
    });

    const isAssignedInstructor = session.instructorId === actorUserId;
    const isAdmin = actor?.roles.includes("ADMIN") || actor?.roles.includes("SUPER_ADMIN");

    if (!isAssignedInstructor && !isAdmin) {
      throw new Error("Unauthorized: You do not have permission to update this live session.");
    }

    // Sync update to meeting provider
    if (session.meetingUrl) {
      await meetingProvider.updateMeeting(session.id, {
        title: title || session.title,
        startTime: scheduledStart || session.scheduledStart,
      });
    }

    const updated = await prisma.liveSession.update({
      where: { id: sessionId },
      data: {
        title: title || session.title,
        description: description !== undefined ? description : session.description,
        scheduledStart: scheduledStart || session.scheduledStart,
        scheduledEnd: scheduledEnd || session.scheduledEnd,
        maxCapacity: maxCapacity || session.maxCapacity,
      },
    });

    await prisma.auditEvent.create({
      data: {
        actorUserId,
        action: "ZOOM_MEETING_UPDATED",
        entityType: "LiveSession",
        entityId: session.id,
        metadata: JSON.stringify({ updatedFields: { title, scheduledStart, scheduledEnd } }),
      },
    });

    return updated;
  }

  /**
   * Cancels an existing live session, notifies attendees, and cancels meeting with provider.
   */
  static async cancelSession(params: {
    actorUserId: string;
    sessionId: string;
    reason?: string;
  }) {
    const { actorUserId, sessionId, reason } = params;

    const session = await prisma.liveSession.findUnique({
      where: { id: sessionId },
      include: { attendees: true },
    });

    if (!session) {
      throw new Error("Live session not found.");
    }

    // Authorization check
    const actor = await prisma.user.findUnique({
      where: { id: actorUserId },
      select: { id: true, roles: true },
    });

    const isAssignedInstructor = session.instructorId === actorUserId;
    const isAdmin = actor?.roles.includes("ADMIN") || actor?.roles.includes("SUPER_ADMIN");

    if (!isAssignedInstructor && !isAdmin) {
      throw new Error("Unauthorized: You do not have permission to cancel this live session.");
    }

    // 1. Cancel in provider
    if (session.meetingUrl) {
      await meetingProvider.cancelMeeting(session.id);
    }

    // 2. Update status in database
    const cancelled = await prisma.liveSession.update({
      where: { id: sessionId },
      data: { status: "CANCELLED" },
    });

    // 3. Notify confirmed attendees (Isolated downstream side-effect)
    for (const attendee of session.attendees) {
      try {
        await NotificationService.dispatch({
          userId: attendee.userId,
          category: "LIVE_SESSION",
          type: "WARNING",
          title: `Cancelled: ${session.title}`,
          message: `The live session "${session.title}" scheduled for ${session.scheduledStart.toDateString()} has been cancelled. Reason: ${reason || "Instructor rescheduling"}.`,
          actionUrl: `/app/live-sessions`,
        });
      } catch (err) {
        logger.error("Failed to notify attendee of session cancellation", { userId: attendee.userId, sessionId });
      }
    }

    // 4. Audit Log
    await prisma.auditEvent.create({
      data: {
        actorUserId,
        action: "ZOOM_MEETING_CANCELLED",
        entityType: "LiveSession",
        entityId: session.id,
        metadata: JSON.stringify({ reason }),
      },
    });

    return cancelled;
  }

  /**
   * Retrieves public session catalog with private meeting credentials stripped.
   */
  static async getPublicSessions(): Promise<LiveSessionPublicView[]> {
    const sessions = await prisma.liveSession.findMany({
      where: {
        status: { in: ["SCHEDULED", "LIVE"] },
      },
      include: {
        instructor: { select: { fullName: true } },
        course: { select: { title: true } },
        attendees: { select: { id: true } },
      },
      orderBy: { scheduledStart: "asc" },
    });

    return sessions.map((s) => {
      const registeredCount = s.attendees.length;
      const seatsAvailable = Math.max(0, s.maxCapacity - registeredCount);

      return {
        id: s.id,
        title: s.title,
        description: s.description,
        sessionType: s.sessionType,
        scheduledStart: s.scheduledStart,
        scheduledEnd: s.scheduledEnd,
        maxCapacity: s.maxCapacity,
        registeredCount,
        seatsAvailable,
        status: s.status,
        instructorName: s.instructor?.fullName || "Academy Lead SDET",
        courseTitle: s.course?.title || null,
      };
    });
  }

  /**
   * Retrieves full session details, revealing private meetingUrl ONLY to authorized attendees, instructors, and admins.
   */
  static async getSessionDetails(sessionId: string, actorUserId?: string) {
    const session = await prisma.liveSession.findUnique({
      where: { id: sessionId },
      include: {
        instructor: { select: { id: true, fullName: true, email: true } },
        course: { select: { id: true, title: true } },
        attendees: {
          include: {
            user: { select: { id: true, fullName: true } },
          },
        },
      },
    });

    if (!session) {
      throw new Error("Live session not found.");
    }

    let isAuthorizedToJoin = false;

    if (actorUserId) {
      const actor = await prisma.user.findUnique({
        where: { id: actorUserId },
        select: { id: true, roles: true },
      });

      const isRegistered = session.attendees.some((a) => a.userId === actorUserId);
      const isInstructor = session.instructorId === actorUserId;
      const isAdmin = actor?.roles.includes("ADMIN") || actor?.roles.includes("SUPER_ADMIN");

      if (isRegistered || isInstructor || isAdmin) {
        isAuthorizedToJoin = true;
      }
    }

    return {
      id: session.id,
      title: session.title,
      description: session.description,
      sessionType: session.sessionType,
      scheduledStart: session.scheduledStart,
      scheduledEnd: session.scheduledEnd,
      maxCapacity: session.maxCapacity,
      registeredCount: session.attendees.length,
      seatsAvailable: Math.max(0, session.maxCapacity - session.attendees.length),
      status: session.status,
      instructor: session.instructor,
      course: session.course,
      isRegistered: Boolean(actorUserId && session.attendees.some((a) => a.userId === actorUserId)),
      // Protect private meetingUrl unless authorized
      meetingUrl: isAuthorizedToJoin ? session.meetingUrl : null,
      recordingUrl: isAuthorizedToJoin ? session.recordingUrl : null,
    };
  }

  /**
   * Registers a learner for a live session with capacity and idempotency guarantees.
   */
  static async registerLearner(params: {
    userId: string;
    liveSessionId: string;
  }) {
    const { userId, liveSessionId } = params;

    const session = await prisma.liveSession.findUnique({
      where: { id: liveSessionId },
      include: { attendees: true },
    });

    if (!session) {
      throw new Error("Live session not found.");
    }

    if (session.status === "CANCELLED" || session.status === "COMPLETED") {
      throw new Error(`Cannot register for a ${session.status.toLowerCase()} session.`);
    }

    // 1. Idempotency check: Already registered
    const existingRegistration = session.attendees.find((a) => a.userId === userId);
    if (existingRegistration) {
      return {
        alreadyRegistered: true,
        registration: existingRegistration,
        message: "You are already registered for this session.",
      };
    }

    // 2. Capacity enforcement
    if (session.attendees.length >= session.maxCapacity) {
      throw new Error("This live session is fully booked. Maximum capacity reached.");
    }

    // 3. Create Attendee record
    const registration = await prisma.liveSessionAttendee.create({
      data: {
        liveSessionId,
        userId,
      },
    });

    // 4. Downstream Notification (Isolated failure)
    try {
      await NotificationService.dispatch({
        userId,
        category: "LIVE_SESSION",
        type: "LIVE_CLASS",
        title: `Registered: ${session.title}`,
        message: `Your seat is confirmed for "${session.title}" on ${session.scheduledStart.toLocaleDateString()}.`,
        actionUrl: `/app/live-sessions`,
      });
    } catch (notifErr) {
      console.error("[LIVE SESSION NOTIFICATION ERROR]", notifErr);
    }

    // 5. Downstream Gamification Effect (+20 XP for registration/attendance commitment)
    try {
      await GamificationService.awardXP({
        userId,
        activityType: "LIVE_ATTEND",
        points: 20,
        description: `Registered for live workshop: ${session.title}`,
        entityId: registration.id,
      });
    } catch (gamifyErr) {
      console.error("[LIVE SESSION GAMIFICATION ERROR]", gamifyErr);
    }

    return {
      alreadyRegistered: false,
      registration,
      message: "Seat confirmed successfully!",
    };
  }

  /**
   * Cancels a learner's registration.
   */
  static async cancelRegistration(params: {
    userId: string;
    liveSessionId: string;
  }) {
    const { userId, liveSessionId } = params;

    const registration = await prisma.liveSessionAttendee.findUnique({
      where: {
        liveSessionId_userId: {
          liveSessionId,
          userId,
        },
      },
    });

    if (!registration) {
      throw new Error("No active registration found for this session.");
    }

    await prisma.liveSessionAttendee.delete({
      where: { id: registration.id },
    });

    return {
      success: true,
      message: "Registration cancelled successfully.",
    };
  }

  /**
   * Retrieves all sessions a learner is registered for.
   */
  static async getLearnerSessions(userId: string) {
    const attendees = await prisma.liveSessionAttendee.findMany({
      where: { userId },
      include: {
        session: {
          include: {
            instructor: { select: { fullName: true } },
            course: { select: { title: true } },
          },
        },
      },
      orderBy: { session: { scheduledStart: "asc" } },
    });

    return attendees.map((a) => ({
      registrationId: a.id,
      registeredAt: a.registeredAt,
      attended: a.attended,
      joinedAt: a.joinedAt,
      session: {
        id: a.session.id,
        title: a.session.title,
        description: a.session.description,
        sessionType: a.session.sessionType,
        scheduledStart: a.session.scheduledStart,
        scheduledEnd: a.session.scheduledEnd,
        status: a.session.status,
        meetingUrl: a.session.meetingUrl,
        instructorName: a.session.instructor.fullName,
        courseTitle: a.session.course?.title || null,
      },
    }));
  }

  /**
   * Records attendance when a registered learner joins the live session.
   */
  static async recordAttendance(params: {
    userId: string;
    liveSessionId: string;
  }) {
    const { userId, liveSessionId } = params;

    const registration = await prisma.liveSessionAttendee.findUnique({
      where: {
        liveSessionId_userId: {
          liveSessionId,
          userId,
        },
      },
    });

    if (!registration) {
      throw new Error("Unauthorized: You must register before joining this live session.");
    }

    if (!registration.attended) {
      await prisma.liveSessionAttendee.update({
        where: { id: registration.id },
        data: {
          attended: true,
          joinedAt: new Date(),
        },
      });
    }

    return { success: true };
  }

  /**
   * Authoritatively processes Zoom webhook events with deterministic idempotency.
   */
  static async processZoomWebhook(payload: {
    event: string;
    payload?: any;
    event_ts?: number;
  }) {
    const { event, payload: eventPayload } = payload;

    if (event === "endpoint.url_validation") {
      return { status: "validated" };
    }

    const meetingObject = eventPayload?.object;
    if (!meetingObject) {
      return { status: "ignored_no_meeting" };
    }

    const meetingId = String(meetingObject.id);
    const session = await prisma.liveSession.findFirst({
      where: {
        OR: [
          { id: meetingId },
          { meetingUrl: { contains: meetingId } },
        ],
      },
    });

    if (!session) {
      return { status: "session_not_found" };
    }

    if (event === "meeting.started") {
      await prisma.liveSession.update({
        where: { id: session.id },
        data: { status: "LIVE" },
      });
    } else if (event === "meeting.ended") {
      await prisma.liveSession.update({
        where: { id: session.id },
        data: { status: "COMPLETED" },
      });
    } else if (event === "meeting.participant_joined") {
      const participantEmail = meetingObject.participant?.user_email || meetingObject.participant?.email;
      if (participantEmail) {
        const attendeeUser = await prisma.user.findUnique({
          where: { email: participantEmail },
        });

        if (attendeeUser) {
          const reg = await prisma.liveSessionAttendee.findUnique({
            where: {
              liveSessionId_userId: {
                liveSessionId: session.id,
                userId: attendeeUser.id,
              },
            },
          });

          if (reg && !reg.attended) {
            await prisma.liveSessionAttendee.update({
              where: { id: reg.id },
              data: { attended: true, joinedAt: new Date() },
            });

            await prisma.auditEvent.create({
              data: {
                actorUserId: attendeeUser.id,
                action: "LIVE_SESSION_ATTENDANCE_RECORDED",
                entityType: "LiveSessionAttendee",
                entityId: reg.id,
                metadata: JSON.stringify({ source: "ZOOM_WEBHOOK", sessionId: session.id }),
              },
            });
          }
        }
      }
    }

    return { status: "processed" };
  }
}
