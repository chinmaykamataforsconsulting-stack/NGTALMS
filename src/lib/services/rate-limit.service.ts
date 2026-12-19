import { logger } from "@/lib/logger";

export type RateLimitCategory =
  | "AUTHENTICATION"
  | "PAYMENT"
  | "PUBLIC_API"
  | "COMMUNITY"
  | "ADMIN"
  | "WEBHOOK";

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetTime: Date;
}

export interface RateLimitRule {
  limit: number;
  windowSeconds: number;
}

export const RATE_LIMIT_POLICIES: Record<RateLimitCategory, RateLimitRule> = {
  AUTHENTICATION: { limit: 5, windowSeconds: 60 },
  PAYMENT: { limit: 10, windowSeconds: 60 },
  PUBLIC_API: { limit: 60, windowSeconds: 60 },
  COMMUNITY: { limit: 20, windowSeconds: 60 },
  ADMIN: { limit: 40, windowSeconds: 60 },
  WEBHOOK: { limit: 120, windowSeconds: 60 },
};

export interface IRateLimitProvider {
  checkLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult>;
}

export class InMemoryRateLimitProvider implements IRateLimitProvider {
  private hits: Map<string, { count: number; resetAt: number }> = new Map();

  public async checkLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
    const now = Date.now();
    const entry = this.hits.get(key);

    if (!entry || now > entry.resetAt) {
      const resetAt = now + windowSeconds * 1000;
      this.hits.set(key, { count: 1, resetAt });
      return {
        success: true,
        limit,
        remaining: limit - 1,
        resetTime: new Date(resetAt),
      };
    }

    if (entry.count >= limit) {
      return {
        success: false,
        limit,
        remaining: 0,
        resetTime: new Date(entry.resetAt),
      };
    }

    entry.count += 1;
    this.hits.set(key, entry);

    return {
      success: true,
      limit,
      remaining: limit - entry.count,
      resetTime: new Date(entry.resetAt),
    };
  }

  public reset(key?: string) {
    if (key) {
      this.hits.delete(key);
    } else {
      this.hits.clear();
    }
  }
}

export class UpstashRedisRateLimitProvider implements IRateLimitProvider {
  private url: string;
  private token: string;

  constructor(url?: string, token?: string) {
    this.url = url || process.env.UPSTASH_REDIS_REST_URL || "";
    this.token = token || process.env.UPSTASH_REDIS_REST_TOKEN || "";
  }

  public async checkLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
    if (!this.url || !this.token) {
      throw new Error("Upstash Redis credentials not configured.");
    }

    // Upstash REST API command execution
    const response = await fetch(`${this.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, windowSeconds, "NX"],
        ["TTL", key],
      ]),
    });

    if (!response.ok) {
      throw new Error(`Upstash Redis HTTP error: ${response.statusText}`);
    }

    const data = await response.json();
    const currentCount = Number(data[0]?.result || 1);
    const ttlSeconds = Number(data[2]?.result || windowSeconds);
    const resetTime = new Date(Date.now() + ttlSeconds * 1000);

    return {
      success: currentCount <= limit,
      limit,
      remaining: Math.max(0, limit - currentCount),
      resetTime,
    };
  }
}

export class RateLimitService {
  private static instance: RateLimitService;
  private provider: IRateLimitProvider;

  private constructor(provider?: IRateLimitProvider) {
    if (provider) {
      this.provider = provider;
    } else if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
      this.provider = new UpstashRedisRateLimitProvider();
    } else {
      this.provider = new InMemoryRateLimitProvider();
    }
  }

  public static getInstance(customProvider?: IRateLimitProvider): RateLimitService {
    if (!RateLimitService.instance) {
      RateLimitService.instance = new RateLimitService(customProvider);
    }
    return RateLimitService.instance;
  }

  public setProvider(provider: IRateLimitProvider) {
    this.provider = provider;
  }

  public async check(
    category: RateLimitCategory,
    identifier: string
  ): Promise<RateLimitResult> {
    const policy = RATE_LIMIT_POLICIES[category];
    const key = `ratelimit:${category.toLowerCase()}:${identifier}`;

    try {
      const result = await this.provider.checkLimit(key, policy.limit, policy.windowSeconds);
      if (!result.success) {
        logger.warn(`Rate limit exceeded for category ${category}`, {
          event: "RATE_LIMIT_EXCEEDED",
          category,
          identifier,
          limit: policy.limit,
        });
      }
      return result;
    } catch (err: unknown) {
      logger.error("Rate limit provider error - failing open with warning", {
        event: "RATE_LIMIT_PROVIDER_ERROR",
        category,
        identifier,
        error: String(err),
      });

      // Fail safe policy: permit request during upstream provider outage with fallback warning
      return {
        success: true,
        limit: policy.limit,
        remaining: 1,
        resetTime: new Date(Date.now() + policy.windowSeconds * 1000),
      };
    }
  }
}

export const rateLimitService = RateLimitService.getInstance();
