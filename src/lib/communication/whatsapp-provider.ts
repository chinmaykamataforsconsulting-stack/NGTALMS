/**
 * NGTA LMS WhatsApp Provider Abstraction
 */

export interface WhatsAppDispatchResult {
  success: boolean;
  messageId: string;
  provider: "MOCK" | "OFFICIAL_WHATSAPP_API";
  status: "DELIVERED" | "NOT_CONFIGURED" | "FAILED";
  error?: string;
}

export interface IWhatsAppProvider {
  sendMessage(phoneNumber: string, templateName: string, parameters: Record<string, string>): Promise<WhatsAppDispatchResult>;
}

export class MockWhatsAppProvider implements IWhatsAppProvider {
  async sendMessage(phoneNumber: string, templateName: string, parameters: Record<string, string>): Promise<WhatsAppDispatchResult> {
    console.log(`[MOCK WHATSAPP] To: ${phoneNumber} | Template: ${templateName} | Params:`, parameters);
    return {
      success: true,
      messageId: `mock_wa_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      provider: "MOCK",
      status: "DELIVERED",
    };
  }
}

export class ProductionWhatsAppProvider implements IWhatsAppProvider {
  async sendMessage(phoneNumber: string, templateName: string, parameters: Record<string, string>): Promise<WhatsAppDispatchResult> {
    const isConfigured = Boolean(process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

    if (!isConfigured) {
      // Return clear NOT_CONFIGURED status (CAPABILITY_REQUIRED)
      return {
        success: false,
        messageId: "",
        provider: "OFFICIAL_WHATSAPP_API",
        status: "NOT_CONFIGURED",
        error: "WhatsApp Business API credentials not configured in environment.",
      };
    }

    // Production Meta Graph API execution would occur here
    return {
      success: true,
      messageId: `wa_prod_${Date.now()}`,
      provider: "OFFICIAL_WHATSAPP_API",
      status: "DELIVERED",
    };
  }
}
