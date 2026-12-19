import { describe, it, expect, beforeAll } from "vitest";
import { ConsultationService } from "../src/lib/services/consultation.service";
import { OrderService } from "../src/lib/services/order.service";
import { PaymentService } from "../src/lib/services/payment.service";
import { PricingService } from "../src/lib/services/pricing.service";
import { prisma } from "../src/lib/prisma";

describe("1-on-1 Mentorship Booking Engine & Concurrency Lifecycle", () => {
  let testInstructor: any;
  let testLearnerA: any;
  let testLearnerB: any;

  beforeAll(async () => {
    // 1. Resolve or create test instructor
    testInstructor = await prisma.user.findFirst({
      where: { email: "instructor@nextgentestingacademy.com" },
    });

    if (!testInstructor) {
      testInstructor = await prisma.user.create({
        data: {
          email: "instructor.test@nextgentestingacademy.com",
          fullName: "Vikram Sharma Test",
          passwordHash: "hash",
          roles: "INSTRUCTOR",
          bio: "Principal SDET Architect",
          timezone: "Asia/Kolkata",
        },
      });
    }

    // Ensure weekly availability exists for test instructor (Mon = 1, 10:00 - 18:00)
    await prisma.instructorAvailability.deleteMany({
      where: { instructorId: testInstructor.id },
    });

    await prisma.instructorAvailability.create({
      data: {
        instructorId: testInstructor.id,
        dayOfWeek: 1, // Monday
        startTime: "10:00",
        endTime: "18:00",
        slotDurationMinutes: 45,
        isActive: true,
      },
    });

    // Clean up test bookings and holds for reproducible test runs
    await prisma.consultationBooking.deleteMany({
      where: { instructorId: testInstructor.id },
    });
    await prisma.consultationHold.deleteMany({
      where: { instructorId: testInstructor.id },
    });

    await prisma.instructorAvailability.create({
      data: {
        instructorId: testInstructor.id,
        dayOfWeek: 6, // Saturday
        startTime: "10:00",
        endTime: "14:00",
        slotDurationMinutes: 45,
        isActive: true,
      },
    });

    // 2. Resolve or create test learners
    testLearnerA = await prisma.user.upsert({
      where: { email: "learner.a@nextgentestingacademy.com" },
      update: {},
      create: {
        email: "learner.a@nextgentestingacademy.com",
        fullName: "Learner Alpha",
        passwordHash: "hash",
        roles: "LEARNER",
      },
    });

    testLearnerB = await prisma.user.upsert({
      where: { email: "learner.b@nextgentestingacademy.com" },
      update: {},
      create: {
        email: "learner.b@nextgentestingacademy.com",
        fullName: "Learner Beta",
        passwordHash: "hash",
        roles: "LEARNER",
      },
    });
  });

  // Helper: Find upcoming Monday in YYYY-MM-DD
  function getNextDateForDayOfWeek(dayOfWeek: number): string {
    const d = new Date();
    d.setDate(d.getDate() + 1); // Start from tomorrow
    while (d.getDay() !== dayOfWeek) {
      d.setDate(d.getDate() + 1);
    }
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  it("1. Availability: should compute available 45-minute slots for Monday and Saturday, and 0 for Sunday", async () => {
    const nextMonday = getNextDateForDayOfWeek(1);
    const nextSunday = getNextDateForDayOfWeek(0);

    // Monday slots
    const mondayRes = await ConsultationService.getAvailableSlots({
      instructorId: testInstructor.id,
      date: nextMonday,
    });

    expect(mondayRes.slots.length).toBeGreaterThan(0);
    expect(mondayRes.slots[0].startTime).toBe("10:00");
    expect(mondayRes.slots[0].endTime).toBe("10:45");
    expect(mondayRes.slots[0].isAvailable).toBe(true);

    // Sunday (no scheduled hours)
    const sundayRes = await ConsultationService.getAvailableSlots({
      instructorId: testInstructor.id,
      date: nextSunday,
    });

    expect(sundayRes.slots.length).toBe(0);
    expect(sundayRes.message).toContain("no scheduled hours");
  });

  it("2. Availability Exceptions: should block slots when instructor has all-day or partial-day exception", async () => {
    const testMonday = getNextDateForDayOfWeek(1);

    // Add all-day exception
    const exception = await prisma.instructorAvailabilityException.create({
      data: {
        instructorId: testInstructor.id,
        date: testMonday,
        reason: "Keynote at SDET Summit",
        isBlocked: true,
      },
    });

    const resBlocked = await ConsultationService.getAvailableSlots({
      instructorId: testInstructor.id,
      date: testMonday,
    });

    expect(resBlocked.slots.length).toBe(0);
    expect(resBlocked.message).toContain("Keynote at SDET Summit");

    // Clean up exception
    await prisma.instructorAvailabilityException.delete({
      where: { id: exception.id },
    });

    // Verify slots are back
    const resRestored = await ConsultationService.getAvailableSlots({
      instructorId: testInstructor.id,
      date: testMonday,
    });
    expect(resRestored.slots.length).toBeGreaterThan(0);
  });

  it("3. Concurrency & Race-Condition Hold: Learner A holding a slot prevents Learner B from taking it", async () => {
    const testMonday = getNextDateForDayOfWeek(1);
    const scheduledTime = new Date(`${testMonday}T11:00:00+05:30`);

    // Learner A creates hold
    const holdA = await ConsultationService.createSlotHold({
      instructorId: testInstructor.id,
      learnerId: testLearnerA.id,
      scheduledTime,
    });

    expect(holdA.holdId).toBeDefined();
    expect(holdA.learnerId).toBe(testLearnerA.id);

    // Learner B attempts to hold the same slot immediately -> must throw Conflict
    await expect(
      ConsultationService.createSlotHold({
        instructorId: testInstructor.id,
        learnerId: testLearnerB.id,
        scheduledTime,
      })
    ).rejects.toThrow(/temporarily held by another learner/i);

    // Availability for Learner A shows isHeldByMe: true
    const availA = await ConsultationService.getAvailableSlots({
      instructorId: testInstructor.id,
      date: testMonday,
      requestingUserId: testLearnerA.id,
    });
    const slotA = availA.slots.find((s) => s.startTime === "11:00");
    expect(slotA?.isAvailable).toBe(true);
    expect(slotA?.isHeldByMe).toBe(true);

    // Availability for Learner B shows unavailable
    const availB = await ConsultationService.getAvailableSlots({
      instructorId: testInstructor.id,
      date: testMonday,
      requestingUserId: testLearnerB.id,
    });
    const slotB = availB.slots.find((s) => s.startTime === "11:00");
    expect(slotB?.isAvailable).toBe(false);

    // Clean up hold
    await ConsultationService.releaseSlotHold({
      holdId: holdA.holdId,
      learnerId: testLearnerA.id,
    });
  });

  it("4. Hold Ownership: Learner B cannot release Learner A's hold (IDOR check)", async () => {
    const testMonday = getNextDateForDayOfWeek(1);
    const scheduledTime = new Date(`${testMonday}T14:00:00+05:30`);

    const hold = await ConsultationService.createSlotHold({
      instructorId: testInstructor.id,
      learnerId: testLearnerA.id,
      scheduledTime,
    });

    // Learner B attempts to release Learner A's hold
    await expect(
      ConsultationService.releaseSlotHold({
        holdId: hold.holdId,
        learnerId: testLearnerB.id,
      })
    ).rejects.toThrow(/Forbidden/i);

    // Learner A releases own hold
    const releaseRes = await ConsultationService.releaseSlotHold({
      holdId: hold.holdId,
      learnerId: testLearnerA.id,
    });
    expect(releaseRes.success).toBe(true);
  });

  it("5. Server-Authoritative Price: consultation price must be ₹1,999 and not client-manipulated", async () => {
    const pricing = await PricingService.calculatePrice({
      productType: "CONSULTATION",
      productId: testInstructor.id,
    });

    expect(pricing.finalPayableAmount).toBe(1999.0);
    expect(pricing.currency).toBe("INR");
  });

  it("6. Atomic Payment & Booking Confirmation: payment completion creates confirmed ConsultationBooking and releases hold", async () => {
    const testMonday = getNextDateForDayOfWeek(1);
    const scheduledTime = new Date(`${testMonday}T15:00:00+05:30`);

    // 1. Create Hold
    const hold = await ConsultationService.createSlotHold({
      instructorId: testInstructor.id,
      learnerId: testLearnerA.id,
      scheduledTime,
    });

    // 2. Create Order
    const order = await OrderService.createOrder({
      userId: testLearnerA.id,
      productType: "CONSULTATION",
      productId: testInstructor.id,
      metadata: {
        holdId: hold.holdId,
        instructorId: testInstructor.id,
        scheduledTime: scheduledTime.toISOString(),
        durationMinutes: 45,
        notes: "Mock SDET System Design Interview",
      },
    });

    expect(order.status).toBe("INITIATED");
    expect(order.totalAmount).toBe(1999.0);

    // 3. Initiate & Verify Payment
    const paymentInitiation = await PaymentService.initiatePayment({
      orderId: order.id,
      paymentMethod: "UPI",
      provider: "MOCK_SIMULATOR",
    });

    const verification = await PaymentService.verifyAndCompletePayment({
      orderId: order.id,
      gatewayTransactionId: paymentInitiation.gatewayTransactionId,
      gatewayOrderId: paymentInitiation.gatewayOrderId || undefined,
      gatewayProvider: "MOCK_SIMULATOR",
      expectedUserId: testLearnerA.id,
    });

    expect(verification.isVerified).toBe(true);

    // 4. Assert ConsultationBooking exists in database
    const booking = await prisma.consultationBooking.findFirst({
      where: { orderId: order.id },
    });

    expect(booking).toBeDefined();
    expect(booking?.status).toBe("CONFIRMED");
    expect(booking?.isPaid).toBe(true);
    expect(booking?.feeAmount).toBe(1999.0);
    expect(booking?.durationMinutes).toBe(45);
    expect(booking?.meetingUrl).toBeNull(); // Requirement 14: no fake URLs
    expect(booking?.notes).toBe("Mock SDET System Design Interview");

    // 5. Assert hold is released
    const remainingHold = await prisma.consultationHold.findUnique({
      where: { id: hold.holdId },
    });
    expect(remainingHold).toBeNull();
  });

  it("7. Payment Idempotency: re-verifying the same settled payment returns existing booking without duplicates", async () => {
    const existingOrder = await prisma.order.findFirst({
      where: {
        productType: "CONSULTATION",
        status: "SUCCESS",
      },
      orderBy: { createdAt: "desc" },
      include: {
        transactions: true,
      },
    });

    expect(existingOrder).toBeDefined();

    const initialBookingCount = await prisma.consultationBooking.count({
      where: { orderId: existingOrder!.id },
    });
    expect(initialBookingCount).toBe(1);

    // Re-verify the same order
    const retryVerification = await PaymentService.verifyAndCompletePayment({
      orderId: existingOrder!.id,
      gatewayTransactionId: existingOrder!.transactions[0].gatewayTransactionId!,
      gatewayOrderId: existingOrder!.transactions[0].gatewayOrderId || undefined,
      gatewayProvider: "MOCK_SIMULATOR",
      expectedUserId: existingOrder!.userId,
    });

    expect(retryVerification.isVerified).toBe(true);

    // Verify exactly 1 booking still exists (zero duplicates)
    const finalBookingCount = await prisma.consultationBooking.count({
      where: { orderId: existingOrder!.id },
    });
    expect(finalBookingCount).toBe(1);
  });

  it("8. Overlap Protection: confirmed booking prevents another booking for the same slot", async () => {
    const testMonday = getNextDateForDayOfWeek(1);
    const bookedTime = new Date(`${testMonday}T15:00:00+05:30`); // Booked in test 6

    // Attempting to hold the already booked slot must fail
    await expect(
      ConsultationService.createSlotHold({
        instructorId: testInstructor.id,
        learnerId: testLearnerB.id,
        scheduledTime: bookedTime,
      })
    ).rejects.toThrow(/already been booked/i);
  });

  it("9. IDOR Protection on Bookings: Learner A can view own bookings, but Learner B is forbidden", async () => {
    const booking = await prisma.consultationBooking.findFirst({
      where: { learnerId: testLearnerA.id },
    });

    expect(booking).toBeDefined();

    // Learner A requests own booking -> succeeds
    const bookingA = await ConsultationService.getBookingById(booking!.id, testLearnerA.id, "LEARNER");
    expect(bookingA.id).toBe(booking!.id);

    // Learner B requests Learner A's booking -> Forbidden
    await expect(
      ConsultationService.getBookingById(booking!.id, testLearnerB.id, "LEARNER")
    ).rejects.toThrow(/Forbidden/i);
  });
});
