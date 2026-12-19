/**
 * NGTA LMS Mock / Capability Adapter Suite
 * Provides local simulations for WhatsApp Business API, Razorpay UPI/Cards, and Email dispatch.
 */
import { logger } from "@/lib/logger";

export interface PaymentInitiationResult {
  orderId: string;
  gatewayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
  isMock: boolean;
}

export async function initiatePayment(
  orderId: string,
  amount: number,
  currency: string = "INR"
): Promise<PaymentInitiationResult> {
  const isMock = process.env.ENABLE_MOCK_PAYMENTS !== "false";

  if (isMock) {
    return {
      orderId,
      gatewayOrderId: `mock_order_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      amount,
      currency,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_mock12345",
      isMock: true,
    };
  }

  // Production safety verification
  if (!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    logger.error("Missing production Razorpay credentials during payment initiation", { orderId, amount });
    throw new Error("Production Razorpay credentials are not configured. Cannot process live transaction.");
  }

  // Real Razorpay client initiation placeholder
  return {
    orderId,
    gatewayOrderId: `rzp_order_${Date.now()}`,
    amount,
    currency,
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    isMock: false,
  };
}

export async function sendWhatsAppNotification(
  phoneNumber: string,
  templateName: string,
  parameters: Record<string, string>
): Promise<{ success: boolean; messageId: string }> {
  const isMock = process.env.ENABLE_MOCK_WHATSAPP !== "false";

  if (isMock) {
    console.log(`[WHATSAPP DISPATCH] To: ${phoneNumber} | Template: ${templateName} | Params:`, parameters);
    return {
      success: true,
      messageId: `wa_msg_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    };
  }

  if (!process.env.WHATSAPP_ACCESS_TOKEN || !process.env.WHATSAPP_PHONE_NUMBER_ID) {
    logger.warn("Missing production WhatsApp Meta credentials", { phoneNumber, templateName });
    throw new Error("Production WhatsApp Business API credentials not configured.");
  }

  return {
    success: true,
    messageId: `wa_live_${Date.now()}`,
  };
}

export async function sendTransactionalEmail(
  toEmail: string,
  subject: string,
  htmlContent: string
): Promise<{ success: boolean; messageId: string }> {
  const isMock = process.env.ENABLE_MOCK_EMAILS !== "false";

  if (isMock) {
    console.log(`[EMAIL DISPATCH] To: ${toEmail} | Subject: ${subject}`);
    return {
      success: true,
      messageId: `email_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    };
  }

  if (!process.env.RESEND_API_KEY) {
    logger.warn("Missing production Resend API Key", { toEmail, subject });
    throw new Error("Production Resend API Key is not configured.");
  }

  return {
    success: true,
    messageId: `resend_${Date.now()}`,
  };
}
