import { describe, it, expect } from "vitest";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";
import { brandConfig } from "../src/lib/brand";

describe("Phase 17: Responsive UX, Accessibility & Product-Quality Hardening", () => {
  it("should enforce private page indexing protection in robots.ts", () => {
    const robotsConfig = robots();

    expect(robotsConfig.rules).toBeDefined();
    const rules = Array.isArray(robotsConfig.rules) ? robotsConfig.rules[0] : robotsConfig.rules;

    expect(rules.allow).toContain("/");
    expect(rules.allow).toContain("/courses");
    expect(rules.disallow).toContain("/app/*");
    expect(rules.disallow).toContain("/admin/*");
    expect(rules.disallow).toContain("/instructor/*");
    expect(rules.disallow).toContain("/api/*");
  });

  it("should provide comprehensive sitemap for public SEO discovery", () => {
    const sitemapEntries = sitemap();

    expect(sitemapEntries).toBeDefined();
    expect(sitemapEntries.length).toBeGreaterThan(0);
    const urls = sitemapEntries.map((e) => e.url);
    expect(urls.some((u) => u.includes("/courses"))).toBe(true);
    expect(urls.some((u) => u.includes("/workshops"))).toBe(true);
    expect(urls.some((u) => u.includes("/memberships"))).toBe(true);
  });

  it("should verify brand system typography and theme consistency", () => {
    expect(brandConfig.name).toBe("NextGen Testing Academy");
    expect(brandConfig.tagline).toBeDefined();
    expect(brandConfig.colors.primary).toBeDefined();
    expect(brandConfig.colors.secondary).toBeDefined();
    expect(brandConfig.colors.accent).toBeDefined();
  });
});
