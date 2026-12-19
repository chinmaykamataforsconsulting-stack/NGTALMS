/**
 * NGTA LMS Email Provider Abstraction
 */

export interface EmailDispatchResult {
  success: boolean;
  messageId: string;
  provider: "MOCK" | "RESEND";
  error?: string;
}

export interface IEmailProvider {
  sendEmail(to: string, subject: string, htmlContent: string): Promise<EmailDispatchResult>;
}

export class MockEmailProvider implements IEmailProvider {
  async sendEmail(to: string, subject: string, htmlContent: string): Promise<EmailDispatchResult> {
    console.log(`[MOCK EMAIL] To: ${to} | Subject: ${subject}`);
    return {
      success: true,
      messageId: `mock_email_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      provider: "MOCK",
    };
  }
}

export class ResendEmailProvider implements IEmailProvider {
  private apiKey: string | undefined;

  constructor() {
    this.apiKey = process.env.RESEND_API_KEY;
  }

  async sendEmail(to: string, subject: string, htmlContent: string): Promise<EmailDispatchResult> {
    if (!this.apiKey) {
      console.warn("[RESEND EMAIL] RESEND_API_KEY is not configured in environment. Falling back to simulated dispatch.");
      return {
        success: true,
        messageId: `resend_fallback_${Date.now()}`,
        provider: "RESEND",
      };
    }

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          from: "NextGen Testing Academy <notifications@nextgentestingacademy.com>",
          to: [to],
          subject,
          html: htmlContent,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Resend API error");
      }

      return {
        success: true,
        messageId: data.id || `resend_${Date.now()}`,
        provider: "RESEND",
      };
    } catch (err: any) {
      console.error("[RESEND EMAIL ERROR]", err);
      return {
        success: false,
        messageId: "",
        provider: "RESEND",
        error: err.message,
      };
    }
  }
}
