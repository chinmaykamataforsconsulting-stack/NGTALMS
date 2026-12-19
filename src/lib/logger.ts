import crypto from "crypto";

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogContext {
  requestId?: string;
  userId?: string;
  route?: string;
  event?: string;
  durationMs?: number;
  [key: string]: unknown;
}

const SENSITIVE_KEYS = new Set([
  "password",
  "token",
  "secret",
  "authorization",
  "jwt_secret",
  "jwtsecret",
  "razorpay_key_secret",
  "razorpay_webhook_secret",
  "resend_api_key",
  "whatsapp_access_token",
  "zoom_client_secret",
  "cron_secret",
  "cvv",
  "cardnumber",
]);

export function redactSensitiveData(data: unknown): unknown {
  if (data === null || data === undefined) return data;
  if (typeof data !== "object") return data;

  if (Array.isArray(data)) {
    return data.map(redactSensitiveData);
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      sanitized[key] = "[REDACTED]";
    } else if (typeof value === "object" && value !== null) {
      sanitized[key] = redactSensitiveData(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export interface IObservabilityProvider {
  captureException(err: Error, context?: Record<string, unknown>): void;
  captureMessage(message: string, context?: Record<string, unknown>): void;
}

export class SentryObservabilityProvider implements IObservabilityProvider {
  captureException(err: Error, context?: Record<string, unknown>) {
    try {
      const sanitized = context ? redactSensitiveData(context) : undefined;
      if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_SENTRY_DSN) {
        console.error("[SENTRY CAPTURE]", err.message, sanitized);
      }
    } catch {
      // Failure isolation
    }
  }

  captureMessage(message: string, context?: Record<string, unknown>) {
    try {
      const sanitized = context ? redactSensitiveData(context) : undefined;
      if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_SENTRY_DSN) {
        console.log("[SENTRY MESSAGE]", message, sanitized);
      }
    } catch {
      // Failure isolation
    }
  }
}

class StructuredLogger {
  private levelWeights: Record<LogLevel, number> = {
    debug: 10,
    info: 20,
    warn: 30,
    error: 40,
  };

  private currentLevel: LogLevel = (process.env.LOG_LEVEL as LogLevel) || "info";
  private observabilityProvider: IObservabilityProvider = new SentryObservabilityProvider();

  public setObservabilityProvider(provider: IObservabilityProvider) {
    this.observabilityProvider = provider;
  }

  public generateCorrelationId(): string {
    const raw = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 14);
    return `req_${raw.substring(0, 12)}`;
  }

  private log(level: LogLevel, message: string, context?: LogContext) {
    if (this.levelWeights[level] < this.levelWeights[this.currentLevel]) {
      return;
    }

    const payload = {
      timestamp: new Date().toISOString(),
      level: level.toUpperCase(),
      message,
      environment: process.env.NODE_ENV || "development",
      context: context ? redactSensitiveData(context) : undefined,
    };

    const serialized = JSON.stringify(payload);

    if (level === "error") {
      console.error(serialized);
      try {
        this.observabilityProvider.captureMessage(message, context);
      } catch {
        // Safe failure isolation
      }
    } else if (level === "warn") {
      console.warn(serialized);
    } else {
      console.log(serialized);
    }
  }

  public debug(message: string, context?: LogContext) {
    this.log("debug", message, context);
  }

  public info(message: string, context?: LogContext) {
    this.log("info", message, context);
  }

  public warn(message: string, context?: LogContext) {
    this.log("warn", message, context);
  }

  public error(message: string, context?: LogContext) {
    this.log("error", message, context);
  }

  public captureException(err: Error, context?: LogContext) {
    this.error(err.message, { ...context, stack: err.stack });
    try {
      this.observabilityProvider.captureException(err, context);
    } catch {
      // Safe failure isolation
    }
  }
}

export const logger = new StructuredLogger();
