import crypto from "crypto";

export interface MeetingRoomInfo {
  provider: "MOCK" | "ZOOM" | "GOOGLE_MEET";
  meetingId: string;
  joinUrl: string;
  hostUrl?: string;
  passcode?: string;
}

export interface MeetingProvider {
  createMeeting(params: {
    title: string;
    startTime: Date;
    durationMinutes: number;
  }): Promise<MeetingRoomInfo>;
  updateMeeting(
    meetingId: string,
    params: {
      title?: string;
      startTime?: Date;
      durationMinutes?: number;
    }
  ): Promise<boolean>;
  cancelMeeting(meetingId: string): Promise<boolean>;
  verifyWebhookSignature(params: {
    timestamp: string;
    signature: string;
    rawBody: string;
    secret: string;
  }): boolean;
}

export class MockMeetingProvider implements MeetingProvider {
  async createMeeting(params: {
    title: string;
    startTime: Date;
    durationMinutes: number;
  }): Promise<MeetingRoomInfo> {
    const meetingId = `ngta-meet-${Date.now()}`;
    return {
      provider: "MOCK",
      meetingId,
      joinUrl: `https://meet.nextgentestingacademy.com/live/${meetingId}`,
      hostUrl: `https://meet.nextgentestingacademy.com/host/${meetingId}`,
      passcode: "NGTA2026",
    };
  }

  async updateMeeting(
    meetingId: string,
    params: {
      title?: string;
      startTime?: Date;
      durationMinutes?: number;
    }
  ): Promise<boolean> {
    return true;
  }

  async cancelMeeting(meetingId: string): Promise<boolean> {
    return true;
  }

  verifyWebhookSignature(params: {
    timestamp: string;
    signature: string;
    rawBody: string;
    secret: string;
  }): boolean {
    return true;
  }
}

export class ZoomMeetingProvider implements MeetingProvider {
  private static cachedToken: { token: string; expiresAt: number } | null = null;

  /**
   * Acquires or returns cached Server-to-Server OAuth access token for Zoom API.
   */
  private async getAccessToken(): Promise<string> {
    const accountId = process.env.ZOOM_ACCOUNT_ID;
    const clientId = process.env.ZOOM_CLIENT_ID;
    const clientSecret = process.env.ZOOM_CLIENT_SECRET;

    if (!accountId || !clientId || !clientSecret) {
      throw new Error("Zoom credentials (ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET) not configured.");
    }

    if (
      ZoomMeetingProvider.cachedToken &&
      Date.now() < ZoomMeetingProvider.cachedToken.expiresAt - 60000
    ) {
      return ZoomMeetingProvider.cachedToken.token;
    }

    const authHeader = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const response = await fetch(
      `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${accountId}`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Zoom OAuth token acquisition failed: ${errorData}`);
    }

    const data = await response.json();
    ZoomMeetingProvider.cachedToken = {
      token: data.access_token,
      expiresAt: Date.now() + data.expires_in * 1000,
    };

    return data.access_token;
  }

  async createMeeting(params: {
    title: string;
    startTime: Date;
    durationMinutes: number;
  }): Promise<MeetingRoomInfo> {
    const isConfigured = Boolean(
      process.env.ZOOM_ACCOUNT_ID &&
      process.env.ZOOM_CLIENT_ID &&
      process.env.ZOOM_CLIENT_SECRET
    );

    if (!isConfigured) {
      // In development/test mode or if credentials missing, fallback to virtual academy classroom
      const mock = new MockMeetingProvider();
      return await mock.createMeeting(params);
    }

    const token = await this.getAccessToken();
    const response = await fetch("https://api.zoom.us/v2/users/me/meetings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        topic: params.title,
        type: 2, // Scheduled Meeting
        start_time: params.startTime.toISOString(),
        duration: params.durationMinutes,
        timezone: "UTC",
        settings: {
          host_video: true,
          participant_video: true,
          join_before_host: false,
          mute_upon_entry: true,
          waiting_room: true,
        },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Zoom meeting creation failed: ${err}`);
    }

    const data = await response.json();
    return {
      provider: "ZOOM",
      meetingId: String(data.id),
      joinUrl: data.join_url,
      hostUrl: data.start_url,
      passcode: data.password,
    };
  }

  async updateMeeting(
    meetingId: string,
    params: {
      title?: string;
      startTime?: Date;
      durationMinutes?: number;
    }
  ): Promise<boolean> {
    const isConfigured = Boolean(
      process.env.ZOOM_ACCOUNT_ID &&
      process.env.ZOOM_CLIENT_ID &&
      process.env.ZOOM_CLIENT_SECRET
    );

    if (!isConfigured) {
      return true;
    }

    const token = await this.getAccessToken();
    const response = await fetch(`https://api.zoom.us/v2/meetings/${meetingId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        topic: params.title,
        start_time: params.startTime ? params.startTime.toISOString() : undefined,
        duration: params.durationMinutes,
      }),
    });

    return response.ok;
  }

  async cancelMeeting(meetingId: string): Promise<boolean> {
    const isConfigured = Boolean(
      process.env.ZOOM_ACCOUNT_ID &&
      process.env.ZOOM_CLIENT_ID &&
      process.env.ZOOM_CLIENT_SECRET
    );

    if (!isConfigured) {
      return true;
    }

    const token = await this.getAccessToken();
    const response = await fetch(`https://api.zoom.us/v2/meetings/${meetingId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.ok;
  }

  /**
   * Verifies Zoom Webhook signature according to Zoom's v0 HMAC-SHA256 specification.
   */
  verifyWebhookSignature(params: {
    timestamp: string;
    signature: string;
    rawBody: string;
    secret: string;
  }): boolean {
    const { timestamp, signature, rawBody, secret } = params;
    if (!timestamp || !signature || !secret) {
      return false;
    }

    try {
      const message = `v0:${timestamp}:${rawBody}`;
      const hash = crypto.createHmac("sha256", secret).update(message).digest("hex");
      const expectedSignature = `v0=${hash}`;

      return crypto.timingSafeEqual(
        Buffer.from(signature, "utf-8"),
        Buffer.from(expectedSignature, "utf-8")
      );
    } catch {
      return false;
    }
  }
}
