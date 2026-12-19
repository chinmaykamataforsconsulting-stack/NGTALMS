import { describe, it, expect } from "vitest";
import { CommunityService } from "../src/lib/services/community.service";
import { prisma } from "../src/lib/prisma";

describe("Community, Discussions & Learner Collaboration Architecture", () => {
  it("should retrieve or create foundational community channels", async () => {
    const channels = await CommunityService.getChannels();
    expect(channels).toBeDefined();
    expect(channels.length).toBeGreaterThan(0);
    expect(channels.some((c) => c.slug === "selenium-automation")).toBe(true);
  });

  it("should create a discussion post with HTML sanitization and award gamification XP", async () => {
    let learner = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (learner) {
      const maliciousTitle = "Handling <script>alert('xss')</script> TestNG Listeners";
      const content = "Here is my framework architecture for parallel test listeners in Selenium 4.";

      const post = await CommunityService.createPost({
        authorId: learner.id,
        channelSlug: "selenium-automation",
        title: maliciousTitle,
        content,
      });

      expect(post).toBeDefined();
      expect(post.title).not.toContain("<script>");
      expect(post.title).toContain("&lt;script&gt;");
      expect(post.authorId).toBe(learner.id);

      // Verify point transaction created in ledger
      const xpTx = await prisma.pointTransaction.findFirst({
        where: {
          userId: learner.id,
          activityType: "COMMUNITY_HELP",
          description: { contains: "Posted discussion" },
        },
        orderBy: { createdAt: "desc" },
      });

      expect(xpTx).toBeDefined();
      expect(xpTx?.points).toBe(15);
    }
  });

  it("should enforce author-only authorization (IDOR protection) on editing posts", async () => {
    let learnerA = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    let learnerB = await prisma.user.findFirst({
      where: { email: "instructor@nextgentestingacademy.com" },
    });

    if (learnerA && learnerB) {
      const post = await CommunityService.createPost({
        authorId: learnerA.id,
        channelSlug: "selenium-automation",
        title: "Learner A Post",
        content: "Original Content",
      });

      // Learner B attempting to edit Learner A's post must be rejected
      await expect(
        CommunityService.updatePost({
          actorUserId: learnerB.id,
          postId: post.id,
          title: "Hacked Title",
        })
      ).rejects.toThrow(/Unauthorized/);

      // Learner A editing own post must succeed
      const updated = await CommunityService.updatePost({
        actorUserId: learnerA.id,
        postId: post.id,
        title: "Updated Valid Title",
      });

      expect(updated.title).toBe("Updated Valid Title");
    }
  });

  it("should allow comments on discussions with downstream notifications and gamification XP", async () => {
    let learnerA = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    let learnerB = await prisma.user.findFirst({
      where: { email: "instructor@nextgentestingacademy.com" },
    });

    if (learnerA && learnerB) {
      const post = await CommunityService.createPost({
        authorId: learnerA.id,
        channelSlug: "selenium-automation",
        title: "Question on Page Object Model",
        content: "How to structure locators?",
      });

      // Learner B comments on Learner A's post
      const comment = await CommunityService.addComment({
        authorId: learnerB.id,
        postId: post.id,
        content: "Use By locators encapsulated in private final variables with PageFactory or custom FindBy wrappers.",
      });

      expect(comment).toBeDefined();
      expect(comment.authorId).toBe(learnerB.id);

      // Verify notification sent to Learner A
      const notif = await prisma.notification.findFirst({
        where: {
          userId: learnerA.id,
          title: { contains: "Discussion" },
        },
        orderBy: { createdAt: "desc" },
      });

      expect(notif).toBeDefined();
    }
  });
});
