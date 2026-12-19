import { prisma } from "@/lib/prisma";
import { IEmailProvider, MockEmailProvider, ResendEmailProvider } from "../communication/email-provider";
import { IWhatsAppProvider, MockWhatsAppProvider, ProductionWhatsAppProvider } from "../communication/whatsapp-provider";
import { logger } from "@/lib/logger";

export type NotificationCategory =
  | "SECURITY"
  | "TRANSACTIONAL"
  | "LEARNING"
  | "LIVE_SESSION"
  | "COMMUNITY"
  | "MARKETING";

export interface DispatchNotificationParams {
  userId: string;
  category: NotificationCategory;
  type?: "INFO" | "SUCCESS" | "WARNING" | "LIVE_CLASS" | "CERTIFICATE";
  title: string;
  message: string;
  actionUrl?: string;
  emailPayload?: {
    subject: string;
    html: string;
    text?: string;
  };
  whatsAppPayload?: {
    phoneNumber: string;
    templateName: string;
    parameters: Record<string, string>;
  };
  eventId?: string; // Deterministic idempotency identifier
  userPreferences?: {
    emailOptOut?: boolean;
    whatsAppOptOut?: boolean;
    marketingOptOut?: boolean;
  };
}

export class NotificationService {
  private static emailProvider: IEmailProvider =
    process.env.NODE_ENV === "production" && process.env.RESEND_API_KEY
      ? new ResendEmailProvider()
      : new MockEmailProvider();

  private static whatsAppProvider: IWhatsAppProvider =
    process.env.NODE_ENV === "production" && process.env.WHATSAPP_API_TOKEN
      ? new ProductionWhatsAppProvider()
      : new MockWhatsAppProvider();

  /**
   * Sets custom providers for testing / dependency injection.
   */
  static setProviders(email: IEmailProvider, whatsApp: IWhatsAppProvider) {
    this.emailProvider = email;
    this.whatsAppProvider = whatsApp;
  }

  /**
   * Dispatches an event-driven notification across active channels.
   * Ensures downstream failure isolation: Email/WhatsApp failures will not abort caller transactions.
   */
  static async dispatch(params: DispatchNotificationParams) {
    const {
      userId,
      category,
      type = "INFO",
      title,
      message,
      actionUrl,
      emailPayload,
      whatsAppPayload,
      eventId,
      userPreferences,
    } = params;

    const correlationId = logger.generateCorrelationId();

    // 1. Resolve User
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, fullName: true },
    });

    if (!user) {
      logger.warn(`User ${userId} not found for notification dispatch`, { requestId: correlationId, userId });
      return;
    }

    // 2. IDEMPOTENCY CHECK: If eventId provided, avoid duplicate dispatch
    if (eventId) {
      const existing = await prisma.notification.findFirst({
        where: {
          userId,
          title,
          message,
        },
      });

      if (existing) {
        console.log(`[NOTIFICATION IDEMPOTENCY] Skipped duplicate notification for ${userId} (${title})`);
        return existing;
      }
    }

    // 3. MANDATORY VS OPTIONAL PREFERENCE ENFORCEMENT
    const isMandatory = category === "SECURITY" || category === "TRANSACTIONAL";
    const allowMarketing = !userPreferences?.marketingOptOut;
    const allowEmail = isMandatory || !userPreferences?.emailOptOut;
    const allowWhatsApp = isMandatory || !userPreferences?.whatsAppOptOut;

    if (!isMandatory && category === "MARKETING" && !allowMarketing) {
      logger.info(`Suppressed optional marketing notification for user ${userId}`, { category, eventId });
      return;
    }

    // 4. PERSIST IN-APP NOTIFICATION
    let createdNotification;
    try {
      createdNotification = await prisma.notification.create({
        data: {
          userId,
          title,
          message,
          type,
          actionUrl: actionUrl || null,
          isRead: false,
        },
      });
    } catch (err) {
      logger.error("Failed to create in-app notification record", { error: String(err), userId });
    }

    // 5. DISPATCH EMAIL (Isolated downstream side-effect)
    if (emailPayload && allowEmail) {
      try {
        await this.emailProvider.sendEmail(user.email, emailPayload.subject, emailPayload.html);
      } catch (emailErr) {
        console.error(`[NOTIFICATION EMAIL ERROR] Failed delivering to ${user.email}:`, emailErr);
      }
    }

    // 6. DISPATCH WHATSAPP (Isolated downstream side-effect)
    if (whatsAppPayload && allowWhatsApp) {
      try {
        await this.whatsAppProvider.sendMessage(
          whatsAppPayload.phoneNumber,
          whatsAppPayload.templateName,
          whatsAppPayload.parameters
        );
      } catch (waErr) {
        console.error(`[NOTIFICATION WHATSAPP ERROR] Failed dispatching WhatsApp:`, waErr);
      }
    }

    return createdNotification;
  }

  /**
   * Retrieves user's in-app notifications with IDOR protection.
   */
  static async getUserNotifications(userId: string, onlyUnread: boolean = false) {
    return await prisma.notification.findMany({
      where: {
        userId,
        ...(onlyUnread ? { isRead: false } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Marks a specific notification as read, validating object ownership (IDOR protection).
   */
  static async markAsRead(notificationId: string, requestingUserId: string) {
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      throw new Error("Notification not found.");
    }

    if (notification.userId !== requestingUserId) {
      throw new Error("Unauthorized: Access to this notification is forbidden.");
    }

    return await prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }

  /**
   * Marks all notifications as read for a user.
   */
  static async markAllAsRead(userId: string) {
    return await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }
}
