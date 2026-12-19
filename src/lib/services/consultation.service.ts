import { prisma } from "@/lib/prisma";

export const MAX_BOOKING_DAYS_AHEAD = 14;
export const DEFAULT_SLOT_DURATION_MINUTES = 45;
export const DEFAULT_TIMEZONE = "Asia/Kolkata";
export const HOLD_DURATION_MINUTES = 10;
export const CONSULTATION_BASE_FEE = 1999.0;

export interface ConsultationSlot {
  startTime: string; // e.g. "10:00"
  endTime: string;   // e.g. "10:45"
  displayTime: string; // e.g. "10:00 AM - 10:45 AM"
  isoStart: string;  // ISO 8601
  isoEnd: string;    // ISO 8601
  isAvailable: boolean;
  isHeldByMe?: boolean;
  unavailabilityReason?: string;
}

export class ConsultationService {
  /**
   * Helper: Parse HH:mm to minutes from midnight
   */
  static timeToMinutes(timeStr: string): number {
    const [h, m] = timeStr.split(":").map(Number);
    return h * 60 + m;
  }

  /**
   * Helper: Format minutes from midnight to HH:mm string
   */
  static minutesToTime(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  /**
   * Helper: Format HH:mm into 12-hour display string (e.g., "10:00 AM")
   */
  static format12Hour(timeStr: string): string {
    const [hStr, mStr] = timeStr.split(":");
    let h = parseInt(hStr, 10);
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12;
    if (h === 0) h = 12;
    return `${h}:${mStr} ${ampm}`;
  }

  /**
   * Helper: Build ISO timestamp for a date string (YYYY-MM-DD) and time string (HH:mm)
   * in the specified timezone (default Asia/Kolkata: UTC+05:30).
   */
  static buildIsoTimestamp(dateStr: string, timeStr: string, timezone: string = DEFAULT_TIMEZONE): Date {
    if (timezone === "Asia/Kolkata") {
      const isoString = `${dateStr}T${timeStr}:00+05:30`;
      return new Date(isoString);
    }
    return new Date(`${dateStr}T${timeStr}:00Z`);
  }

  /**
   * Returns active instructors eligible for 1-on-1 consultations.
   */
  static async getAvailableInstructors() {
    const instructors = await prisma.user.findMany({
      where: {
        roles: { contains: "INSTRUCTOR" },
        isActive: true,
      },
      include: {
        availabilities: {
          where: { isActive: true },
        },
      },
      orderBy: { fullName: "asc" },
    });

    return instructors.map((inst) => {
      const defaultBio = "Principal SDET Architect specializing in enterprise test automation frameworks and AI testing.";
      
      return {
        id: inst.id,
        fullName: inst.fullName,
        email: inst.email,
        avatarUrl: inst.avatarUrl || null,
        bio: inst.bio || defaultBio,
        timezone: inst.timezone || DEFAULT_TIMEZONE,
        feeAmount: CONSULTATION_BASE_FEE,
        slotDurationMinutes: DEFAULT_SLOT_DURATION_MINUTES,
        hasConfiguredAvailability: inst.availabilities.length > 0,
      };
    });
  }

  /**
   * Authoritatively computes available 45-minute slots for an instructor on a specific date.
   * WEEKLY AVAILABILITY - EXCEPTIONS - BOOKINGS - ACTIVE HOLDS = AVAILABLE SLOTS
   */
  static async getAvailableSlots(params: {
    instructorId: string;
    date: string; // "YYYY-MM-DD"
    timezone?: string;
    requestingUserId?: string;
  }): Promise<{ slots: ConsultationSlot[]; message?: string }> {
    const { instructorId, date: dateStr, timezone = DEFAULT_TIMEZONE, requestingUserId } = params;

    // 1. Validate date format (YYYY-MM-DD)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw new Error("Invalid date format. Expected YYYY-MM-DD.");
    }

    // 2. Validate instructor exists and is active
    const instructor = await prisma.user.findFirst({
      where: { id: instructorId, roles: { contains: "INSTRUCTOR" }, isActive: true },
    });
    if (!instructor) {
      throw new Error("Instructor not found or is currently inactive.");
    }

    // 3. Validate booking window (not in past, not beyond MAX_BOOKING_DAYS_AHEAD)
    const now = new Date();
    const targetDateRef = new Date(`${dateStr}T12:00:00+05:30`);
    
    const todayKolkataStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);

    if (dateStr < todayKolkataStr) {
      return { slots: [], message: "Cannot book slots in the past." };
    }

    const maxDate = new Date(now.getTime() + MAX_BOOKING_DAYS_AHEAD * 24 * 60 * 60 * 1000);
    const maxDateStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(maxDate);

    if (dateStr > maxDateStr) {
      return { slots: [], message: `Consultations can only be booked up to ${MAX_BOOKING_DAYS_AHEAD} days in advance.` };
    }

    // 4. Clean up any expired holds globally
    await prisma.consultationHold.deleteMany({
      where: { expiresAt: { lte: now } },
    });

    // 5. Determine day-of-week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
    const dayOfWeek = targetDateRef.getDay();

    // 6. Fetch weekly availability for this day of week
    const availabilities = await prisma.instructorAvailability.findMany({
      where: {
        instructorId,
        dayOfWeek,
        isActive: true,
      },
      orderBy: { startTime: "asc" },
    });

    if (availabilities.length === 0) {
      return { slots: [], message: "Instructor has no scheduled hours on this day." };
    }

    // 7. Fetch exceptions for this instructor on this specific date
    const exceptions = await prisma.instructorAvailabilityException.findMany({
      where: {
        instructorId,
        date: dateStr,
      },
    });

    const allDayBlocked = exceptions.find((ex) => ex.isBlocked && !ex.startTime && !ex.endTime);
    if (allDayBlocked) {
      return {
        slots: [],
        message: allDayBlocked.reason ? `Unavailable: ${allDayBlocked.reason}` : "Instructor is unavailable on this date.",
      };
    }

    // 8. Fetch existing bookings for this instructor on this date
    const dayStartUtc = new Date(`${dateStr}T00:00:00+05:30`);
    const dayEndUtc = new Date(`${dateStr}T23:59:59+05:30`);

    const existingBookings = await prisma.consultationBooking.findMany({
      where: {
        instructorId,
        scheduledTime: {
          gte: dayStartUtc,
          lte: dayEndUtc,
        },
        status: { not: "CANCELLED" },
      },
    });

    // 9. Fetch active holds for this instructor on this date
    const activeHolds = await prisma.consultationHold.findMany({
      where: {
        instructorId,
        scheduledTime: {
          gte: dayStartUtc,
          lte: dayEndUtc,
        },
        expiresAt: { gt: now },
      },
    });

    // 10. Generate candidate slots from availability windows
    const slots: ConsultationSlot[] = [];
    const duration = DEFAULT_SLOT_DURATION_MINUTES;

    for (const avail of availabilities) {
      const windowStartMin = this.timeToMinutes(avail.startTime);
      const windowEndMin = this.timeToMinutes(avail.endTime);
      const slotDuration = avail.slotDurationMinutes || duration;
      const stride = 60; // 45 min slot + 15 min buffer

      for (let curr = windowStartMin; curr + slotDuration <= windowEndMin; curr += stride) {
        const slotStartStr = this.minutesToTime(curr);
        const slotEndStr = this.minutesToTime(curr + slotDuration);

        const slotStartUtc = this.buildIsoTimestamp(dateStr, slotStartStr, timezone);
        const slotEndUtc = this.buildIsoTimestamp(dateStr, slotEndStr, timezone);

        let isAvailable = true;
        let isHeldByMe = false;
        let unavailabilityReason: string | undefined = undefined;

        // Check A: Past time check if date is today
        if (dateStr === todayKolkataStr && slotStartUtc.getTime() <= now.getTime()) {
          isAvailable = false;
          unavailabilityReason = "Time has passed";
        }

        // Check B: Exception window overlap
        if (isAvailable) {
          for (const ex of exceptions) {
            if (ex.isBlocked && ex.startTime && ex.endTime) {
              const exStartMin = this.timeToMinutes(ex.startTime);
              const exEndMin = this.timeToMinutes(ex.endTime);
              if (curr < exEndMin && curr + slotDuration > exStartMin) {
                isAvailable = false;
                unavailabilityReason = ex.reason || "Instructor unavailable";
                break;
              }
            }
          }
        }

        // Check C: Existing booking overlap
        if (isAvailable) {
          for (const b of existingBookings) {
            const bStart = b.scheduledTime.getTime();
            const bEnd = bStart + b.durationMinutes * 60 * 1000;
            if (slotStartUtc.getTime() < bEnd && slotEndUtc.getTime() > bStart) {
              isAvailable = false;
              unavailabilityReason = "Already booked";
              break;
            }
          }
        }

        // Check D: Active hold overlap
        if (isAvailable) {
          for (const h of activeHolds) {
            const hStart = h.scheduledTime.getTime();
            const hEnd = hStart + h.durationMinutes * 60 * 1000;
            if (slotStartUtc.getTime() < hEnd && slotEndUtc.getTime() > hStart) {
              if (requestingUserId && h.learnerId === requestingUserId) {
                isHeldByMe = true;
              } else {
                isAvailable = false;
                unavailabilityReason = "Currently reserved";
                break;
              }
            }
          }
        }

        slots.push({
          startTime: slotStartStr,
          endTime: slotEndStr,
          displayTime: `${this.format12Hour(slotStartStr)} - ${this.format12Hour(slotEndStr)}`,
          isoStart: slotStartUtc.toISOString(),
          isoEnd: slotEndUtc.toISOString(),
          isAvailable,
          isHeldByMe,
          unavailabilityReason,
        });
      }
    }

    return { slots };
  }

  /**
   * Authoritatively validates availability and places an atomic 10-minute hold.
   * Race-condition safe against concurrent hold attempts.
   */
  static async createSlotHold(params: {
    instructorId: string;
    learnerId: string;
    scheduledTime: string | Date;
    timezone?: string;
  }) {
    const { instructorId, learnerId, timezone = DEFAULT_TIMEZONE } = params;

    const scheduledDate = typeof params.scheduledTime === "string" 
      ? new Date(params.scheduledTime) 
      : params.scheduledTime;

    if (isNaN(scheduledDate.getTime())) {
      throw new Error("Invalid scheduledTime format.");
    }

    const now = new Date();
    if (scheduledDate.getTime() <= now.getTime()) {
      throw new Error("Cannot book a consultation slot in the past.");
    }

    const durationMinutes = DEFAULT_SLOT_DURATION_MINUTES;
    const requestedStart = scheduledDate.getTime();
    const requestedEnd = requestedStart + durationMinutes * 60 * 1000;

    // Atomic transaction for concurrency safety
    return await prisma.$transaction(async (tx) => {
      // 1. Purge expired holds
      await tx.consultationHold.deleteMany({
        where: { expiresAt: { lte: now } },
      });

      // 2. Check for confirmed overlapping bookings
      // requestedStart < existingEnd && requestedEnd > existingStart
      const potentialBookings = await tx.consultationBooking.findMany({
        where: {
          instructorId,
          status: { not: "CANCELLED" },
        },
      });

      const hasBookingOverlap = potentialBookings.some((b) => {
        const bStart = b.scheduledTime.getTime();
        const bEnd = bStart + b.durationMinutes * 60 * 1000;
        return requestedStart < bEnd && requestedEnd > bStart;
      });

      if (hasBookingOverlap) {
        throw new Error("This slot has already been booked by another learner.");
      }

      // 3. Check for active overlapping holds by OTHER learners
      const potentialHolds = await tx.consultationHold.findMany({
        where: {
          instructorId,
          expiresAt: { gt: now },
        },
      });

      const conflictingHold = potentialHolds.find((h) => {
        const hStart = h.scheduledTime.getTime();
        const hEnd = hStart + h.durationMinutes * 60 * 1000;
        const overlaps = requestedStart < hEnd && requestedEnd > hStart;
        return overlaps && h.learnerId !== learnerId;
      });

      if (conflictingHold) {
        throw new Error("This slot is temporarily held by another learner. Please select another slot.");
      }

      // 4. Release any existing holds this learner has for the same instructor/slot
      await tx.consultationHold.deleteMany({
        where: {
          instructorId,
          learnerId,
          scheduledTime: scheduledDate,
        },
      });

      // 5. Create new 10-minute hold
      const expiresAt = new Date(now.getTime() + HOLD_DURATION_MINUTES * 60 * 1000);
      const hold = await tx.consultationHold.create({
        data: {
          instructorId,
          learnerId,
          scheduledTime: scheduledDate,
          durationMinutes,
          expiresAt,
        },
      });

      return {
        holdId: hold.id,
        instructorId: hold.instructorId,
        learnerId: hold.learnerId,
        scheduledTime: hold.scheduledTime.toISOString(),
        durationMinutes: hold.durationMinutes,
        expiresAt: hold.expiresAt.toISOString(),
      };
    });
  }

  /**
   * Releases an active hold with IDOR learner ownership verification.
   */
  static async releaseSlotHold(params: { holdId: string; learnerId: string }) {
    const { holdId, learnerId } = params;

    const hold = await prisma.consultationHold.findUnique({
      where: { id: holdId },
    });

    if (!hold) {
      return { success: true, message: "Hold already released or expired." };
    }

    if (hold.learnerId !== learnerId) {
      throw new Error("Forbidden: You do not own this hold.");
    }

    await prisma.consultationHold.delete({
      where: { id: holdId },
    });

    return { success: true };
  }

  /**
   * Retrieves all consultation bookings for the authenticated learner.
   */
  static async getLearnerBookings(learnerId: string) {
    const bookings = await prisma.consultationBooking.findMany({
      where: { learnerId },
      include: {
        instructor: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
            bio: true,
          },
        },
        order: {
          select: {
            orderNumber: true,
            totalAmount: true,
            currency: true,
            status: true,
          },
        },
      },
      orderBy: { scheduledTime: "asc" },
    });

    return bookings;
  }

  /**
   * Retrieves a single booking with IDOR object-level access control.
   */
  static async getBookingById(bookingId: string, requestingUserId: string, userRoles: string = "") {
    const booking = await prisma.consultationBooking.findUnique({
      where: { id: bookingId },
      include: {
        instructor: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
            bio: true,
          },
        },
        learner: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
        order: true,
      },
    });

    if (!booking) {
      throw new Error("Consultation booking not found.");
    }

    const isLearner = booking.learnerId === requestingUserId;
    const isInstructor = booking.instructorId === requestingUserId;
    const isAdmin = userRoles.includes("ADMIN") || userRoles.includes("SUPER_ADMIN");

    if (!isLearner && !isInstructor && !isAdmin) {
      throw new Error("Forbidden: You are not authorized to view this consultation.");
    }

    return booking;
  }
}
