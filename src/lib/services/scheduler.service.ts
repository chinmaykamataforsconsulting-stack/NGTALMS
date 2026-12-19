import { prisma } from "@/lib/prisma";
import { NotificationService } from "./notification.service";
import { logger } from "@/lib/logger";

export interface ScheduledJobResult {
  jobName: string;
  processedCount: number;
  dispatchedCount: number;
  skippedCount: number;
  errors: string[];
  executionTimeMs: number;
}

export class SchedulerService {
  private static instance: SchedulerService;

  public static getInstance(): SchedulerService {
    if (!SchedulerService.instance) {
      SchedulerService.instance = new SchedulerService();
    }
    return SchedulerService.instance;
  }

  /**
   * Dispatches reminders for upcoming live training workshops with strict idempotency
   */
  public async executeLiveSessionReminders(): Promise<ScheduledJobResult> {
    const startTime = Date.now();
    const result: ScheduledJobResult = {
      jobName: "LIVE_SESSION_REMINDERS",
      processedCount: 0,
      dispatchedCount: 0,
      skippedCount: 0,
      errors: [],
      executionTimeMs: 0,
    };

    try {
      const now = new Date();
      const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      // Find upcoming sessions within the next 24 hours
      const upcomingSessions = await prisma.liveSession.findMany({
        where: {
          scheduledStart: {
            gte: now,
            lte: in24Hours,
          },
          status: "SCHEDULED",
        },
        include: {
          attendees: {
            include: {
              user: true,
            },
          },
        },
      });

      for (const session of upcomingSessions) {
        result.processedCount += session.attendees.length;

        for (const attendee of session.attendees) {
          const eventId = `session-reminder-24h-${session.id}-${attendee.userId}`;

          try {
            const dispatchResult = await NotificationService.dispatch({
              userId: attendee.userId,
              category: "LIVE_SESSION",
              type: "LIVE_CLASS",
              title: `Reminder: ${session.title} starts soon! ⏰`,
              message: `Your live masterclass session is scheduled for ${session.scheduledStart.toUTCString()}. Please check your dashboard for join instructions.`,
              actionUrl: `/app/live-sessions`,
              eventId,
            });

            if (dispatchResult) {
              result.dispatchedCount += 1;
            } else {
              result.skippedCount += 1;
            }
          } catch (err: unknown) {
            result.errors.push(`Failed notifying user ${attendee.userId} for session ${session.id}: ${String(err)}`);
          }
        }
      }
    } catch (err: unknown) {
      result.errors.push(`Scheduler job failed: ${String(err)}`);
      logger.error("Live session reminder job error", { error: String(err) });
    }

    result.executionTimeMs = Date.now() - startTime;
    return result;
  }
}

export const schedulerService = SchedulerService.getInstance();
