/**
 * NGTA LMS Centralized Communication Templates
 * Provides brand-consistent HTML email structures with XSS/injection sanitization and plain-text fallbacks.
 */

export function sanitizeHtml(str: string): string {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export interface EmailTemplatePayload {
  subject: string;
  html: string;
  text?: string;
}

export class NotificationTemplates {
  private static wrapLayout(title: string, contentHtml: string): string {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://nextgentestingacademy.com";

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${sanitizeHtml(title)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #1e293b; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
    .header { background: #0f172a; padding: 24px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.5px; }
    .header span { color: #06b6d4; }
    .content { padding: 32px 24px; line-height: 1.6; font-size: 14px; }
    .btn { display: inline-block; background: #4f46e5; color: #ffffff !important; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 700; font-size: 14px; margin-top: 20px; text-align: center; }
    .info-card { background: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; margin: 20px 0; font-size: 13px; }
    .footer { background: #f1f5f9; padding: 16px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>NEXTGEN <span>TESTING ACADEMY</span></h1>
    </div>
    <div class="content">
      ${contentHtml}
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} NextGen Testing Academy. All rights reserved.</p>
      <p>Bangalore, India &bull; SDET Specialization & Automation Excellence</p>
    </div>
  </div>
</body>
</html>
    `.trim();
  }

  static welcome(recipientName: string): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const html = this.wrapLayout(
      "Welcome to NextGen Testing Academy",
      `
      <h2>Welcome aboard, ${safeName}! 🚀</h2>
      <p>Your account at NextGen Testing Academy has been created. You now have access to industry-standard test automation tracks, live sessions, and hands-on SDET labs.</p>
      <p>Explore your command center and start learning today.</p>
      <a href="/app/dashboard" class="btn">Go to Dashboard</a>
      `
    );
    return {
      subject: "Welcome to NextGen Testing Academy!",
      html,
      text: `Welcome aboard, ${recipientName}! Your account at NextGen Testing Academy is active. Visit /app/dashboard to begin.`,
    };
  }

  static passwordReset(recipientName: string, resetLink: string): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const html = this.wrapLayout(
      "Reset Your Password",
      `
      <h2>Password Reset Request 🔐</h2>
      <p>Hello ${safeName},</p>
      <p>We received a request to reset your password. Click the secure link below to choose a new password. This link will expire in 60 minutes.</p>
      <a href="${resetLink}" class="btn">Reset Password</a>
      <p style="margin-top: 24px; font-size: 12px; color: #64748b;">If you did not request this password reset, please disregard this message or notify security support immediately.</p>
      `
    );
    return {
      subject: "Reset Your Password - NextGen Testing Academy",
      html,
      text: `Hello ${recipientName}, reset your password at: ${resetLink} (Link expires in 60 minutes).`,
    };
  }

  static passwordChanged(recipientName: string): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const html = this.wrapLayout(
      "Password Changed Successfully",
      `
      <h2>Security Alert: Password Updated 🛡️</h2>
      <p>Hello ${safeName},</p>
      <p>The password for your NextGen Testing Academy account was recently changed.</p>
      <p>If you made this change, no further action is needed.</p>
      <p style="color: #dc2626; font-size: 13px; font-weight: 600;">If you did NOT make this change, please contact security support immediately.</p>
      `
    );
    return {
      subject: "Security Alert: Password Changed - NextGen Testing Academy",
      html,
      text: `Hello ${recipientName}, your password was changed. If you did not do this, contact support immediately.`,
    };
  }

  static loginSecurityAlert(recipientName: string, ipAddress: string, device: string): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const safeIp = sanitizeHtml(ipAddress);
    const safeDevice = sanitizeHtml(device);
    const html = this.wrapLayout(
      "New Login Detected",
      `
      <h2>Security Alert: New Sign-in 🔍</h2>
      <p>Hello ${safeName},</p>
      <p>We detected a new sign-in to your NextGen Testing Academy account:</p>
      <div class="info-card">
        <p style="margin: 4px 0;"><strong>IP Address:</strong> ${safeIp}</p>
        <p style="margin: 4px 0;"><strong>Device/Browser:</strong> ${safeDevice}</p>
        <p style="margin: 4px 0;"><strong>Timestamp:</strong> ${new Date().toUTCString()}</p>
      </div>
      <p>If this was you, you can ignore this email.</p>
      `
    );
    return {
      subject: "Security Alert: New Sign-in to Your Account",
      html,
      text: `New sign-in detected from IP: ${ipAddress}, Device: ${device}.`,
    };
  }

  static orderConfirmed(recipientName: string, orderNumber: string, productTitle: string, amount: number): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const safeTitle = sanitizeHtml(productTitle);
    const html = this.wrapLayout(
      `Order Confirmed #${orderNumber}`,
      `
      <h2>Payment Confirmed & Receipt 🧾</h2>
      <p>Hello ${safeName},</p>
      <p>Thank you for your purchase. Your payment of <strong>₹${amount.toLocaleString()}</strong> has been settled successfully.</p>
      <div class="info-card">
        <p style="margin: 4px 0;"><strong>Order ID:</strong> ${orderNumber}</p>
        <p style="margin: 4px 0;"><strong>Product:</strong> ${safeTitle}</p>
        <p style="margin: 4px 0;"><strong>Status:</strong> SUCCESS / PAID</p>
      </div>
      <a href="/app/learning/my-courses" class="btn">Open Classroom</a>
      `
    );
    return {
      subject: `Order Confirmed: ${safeTitle} (${orderNumber})`,
      html,
      text: `Order #${orderNumber} for ₹${amount} confirmed for ${productTitle}.`,
    };
  }

  static paymentFailed(recipientName: string, orderNumber: string, productTitle: string): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const safeTitle = sanitizeHtml(productTitle);
    const html = this.wrapLayout(
      `Payment Failed #${orderNumber}`,
      `
      <h2>Payment Could Not Be Completed ⚠️</h2>
      <p>Hello ${safeName},</p>
      <p>We were unable to process your payment for <strong>${safeTitle}</strong> (Order #${orderNumber}).</p>
      <p>No funds were charged, or pending authorizations will be reversed by your bank. You can retry checkout at your convenience.</p>
      <a href="/courses" class="btn">Retry Checkout</a>
      `
    );
    return {
      subject: `Payment Incomplete for ${safeTitle} (${orderNumber})`,
      html,
      text: `Payment failed for order #${orderNumber} (${productTitle}). Please retry checkout.`,
    };
  }

  static enrollmentConfirmed(recipientName: string, courseTitle: string, courseSlug: string): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const safeTitle = sanitizeHtml(courseTitle);
    const html = this.wrapLayout(
      `Enrollment Confirmed: ${safeTitle}`,
      `
      <h2>You're In! 🎓</h2>
      <p>Hello ${safeName},</p>
      <p>Your enrollment in <strong>${safeTitle}</strong> is active. You now have full access to interactive video lessons, automated quizzes, and source code repositories.</p>
      <a href="/app/learning/${courseSlug}" class="btn">Start Learning Now</a>
      `
    );
    return {
      subject: `Enrollment Confirmed: ${safeTitle}`,
      html,
      text: `Enrollment in ${courseTitle} is active. Access your course at /app/learning/${courseSlug}.`,
    };
  }

  static courseCompletion(recipientName: string, courseTitle: string): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const safeTitle = sanitizeHtml(courseTitle);
    const html = this.wrapLayout(
      `Course Completed: ${safeTitle}`,
      `
      <h2>100% Curriculum Completed! 🎉</h2>
      <p>Hello ${safeName},</p>
      <p>Congratulations! You have completed all lessons and requirements for <strong>${safeTitle}</strong>.</p>
      <p>Your certificate eligibility is currently being evaluated.</p>
      <a href="/app/certificates" class="btn">View Certificates Hub</a>
      `
    );
    return {
      subject: `Curriculum Completed: ${safeTitle}`,
      html,
      text: `Congratulations ${recipientName}, you have completed all lessons in ${courseTitle}!`,
    };
  }

  static certificateIssued(recipientName: string, courseTitle: string, certificateNumber: string): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const safeTitle = sanitizeHtml(courseTitle);
    const html = this.wrapLayout(
      `Certificate Issued: ${safeTitle}`,
      `
      <h2>Official Certificate Issued 🏆</h2>
      <p>Hello ${safeName},</p>
      <p>You have graduated from <strong>${safeTitle}</strong> and passed all evaluation criteria.</p>
      <p>Your official verifiable certificate serial is <strong>${certificateNumber}</strong>.</p>
      <a href="/verify-certificate/${certificateNumber}" class="btn">Verify & Share Certificate</a>
      `
    );
    return {
      subject: `Official Certificate Issued - ${safeTitle}`,
      html,
      text: `Certificate ${certificateNumber} issued for completing ${courseTitle}. Verify at /verify-certificate/${certificateNumber}.`,
    };
  }

  static liveSessionRegistration(recipientName: string, sessionTitle: string, scheduledTime: string): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const safeTitle = sanitizeHtml(sessionTitle);
    const html = this.wrapLayout(
      `Workshop Confirmed: ${safeTitle}`,
      `
      <h2>Workshop Spot Reserved! 🎟️</h2>
      <p>Hello ${safeName},</p>
      <p>Your seat for <strong>${safeTitle}</strong> is confirmed.</p>
      <div class="info-card">
        <p style="margin: 4px 0;"><strong>Scheduled Start:</strong> ${sanitizeHtml(scheduledTime)}</p>
        <p style="margin: 4px 0;"><strong>Location:</strong> NextGen Virtual Classroom</p>
      </div>
      <a href="/app/live-sessions" class="btn">Open Live Classes Hub</a>
      `
    );
    return {
      subject: `Seat Reserved: ${safeTitle}`,
      html,
      text: `Spot confirmed for ${sessionTitle} on ${scheduledTime}.`,
    };
  }

  static liveSessionReminder24h(recipientName: string, sessionTitle: string, scheduledTime: string): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const safeTitle = sanitizeHtml(sessionTitle);
    const html = this.wrapLayout(
      `24h Reminder: ${safeTitle}`,
      `
      <h2>Live Workshop Tomorrow! ⏰</h2>
      <p>Hello ${safeName},</p>
      <p>This is a reminder that <strong>${safeTitle}</strong> begins in 24 hours.</p>
      <div class="info-card">
        <p style="margin: 4px 0;"><strong>Time:</strong> ${sanitizeHtml(scheduledTime)}</p>
      </div>
      <a href="/app/live-sessions" class="btn">View Join Instructions</a>
      `
    );
    return {
      subject: `Reminder: ${safeTitle} starts in 24h`,
      html,
      text: `Workshop reminder: ${sessionTitle} starts in 24 hours at ${scheduledTime}.`,
    };
  }

  static liveSessionReminder1h(recipientName: string, sessionTitle: string): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const safeTitle = sanitizeHtml(sessionTitle);
    const html = this.wrapLayout(
      `Starting Soon: ${safeTitle}`,
      `
      <h2>Live Workshop in 1 Hour! 🚀</h2>
      <p>Hello ${safeName},</p>
      <p><strong>${safeTitle}</strong> is starting in 60 minutes. Please join the waiting room 5 minutes early.</p>
      <a href="/app/live-sessions" class="btn">Enter Virtual Classroom</a>
      `
    );
    return {
      subject: `Starting in 1h: ${safeTitle}`,
      html,
      text: `Starting in 1 hour: ${sessionTitle}. Join via /app/live-sessions.`,
    };
  }

  static liveSessionCancelled(recipientName: string, sessionTitle: string): EmailTemplatePayload {
    const safeName = sanitizeHtml(recipientName);
    const safeTitle = sanitizeHtml(sessionTitle);
    const html = this.wrapLayout(
      `Session Cancelled: ${safeTitle}`,
      `
      <h2>Live Session Update ℹ️</h2>
      <p>Hello ${safeName},</p>
      <p>The upcoming workshop <strong>${safeTitle}</strong> has been cancelled or rescheduled by the instructor.</p>
      <p>Please check your live sessions dashboard for rescheduled times or alternative cohorts.</p>
      <a href="/app/live-sessions" class="btn">Live Sessions Hub</a>
      `
    );
    return {
      subject: `Notice: ${safeTitle} Cancelled`,
      html,
      text: `The session ${sessionTitle} has been cancelled. Check /app/live-sessions for details.`,
    };
  }
}
