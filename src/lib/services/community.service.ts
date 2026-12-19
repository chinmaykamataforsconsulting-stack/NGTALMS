import { prisma } from "@/lib/prisma";
import { NotificationService } from "./notification.service";
import { GamificationService } from "./gamification.service";

function sanitizeCommunityContent(str: string): string {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export class CommunityService {
  /**
   * Retrieves all available community channels or creates default channels if none exist.
   */
  static async getChannels() {
    let channels = await prisma.communityChannel.findMany({
      orderBy: { name: "asc" },
    });

    if (channels.length === 0) {
      // Seed foundational channels
      const defaultChannels = [
        { slug: "announcements", name: "Official Announcements", description: "Official updates, cohort dates, and masterclass webinars.", channelType: "TOPIC" },
        { slug: "selenium-automation", name: "Selenium & Java Automation", description: "Framework design, parallel execution, and flaky test resolution.", channelType: "COURSE" },
        { slug: "playwright-typescript", name: "Playwright & TypeScript", description: "Modern end-to-end testing, shadow DOM, and CI/CD pipelines.", channelType: "COURSE" },
        { slug: "career-and-interviews", name: "SDET Career & Interview Prep", description: "Resume feedback, coding interview questions, and salary negotiation.", channelType: "TOPIC" },
      ];

      for (const ch of defaultChannels) {
        await prisma.communityChannel.create({ data: ch });
      }

      channels = await prisma.communityChannel.findMany({
        orderBy: { name: "asc" },
      });
    }

    return channels;
  }

  /**
   * Retrieves paginated community discussions with search support.
   */
  static async getPosts(params: {
    channelSlug?: string;
    page?: number;
    limit?: number;
    search?: string;
  }) {
    const { channelSlug, page = 1, limit = 20, search } = params;
    const skip = (page - 1) * limit;

    let channelId: string | undefined = undefined;
    if (channelSlug) {
      const channel = await prisma.communityChannel.findUnique({
        where: { slug: channelSlug },
      });
      if (channel) channelId = channel.id;
    }

    const whereClause: any = {
      AND: [
        channelId ? { channelId } : {},
        search
          ? {
              OR: [
                { title: { contains: search } },
                { content: { contains: search } },
              ],
            }
          : {},
      ],
    };

    const totalCount = await prisma.communityPost.count({ where: whereClause });
    const posts = await prisma.communityPost.findMany({
      where: whereClause,
      include: {
        author: {
          select: { id: true, fullName: true, email: true, roles: true },
        },
        channel: true,
        comments: {
          include: {
            author: { select: { id: true, fullName: true, roles: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        reactions: true,
      },
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      skip,
      take: limit,
    });

    return {
      posts,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    };
  }

  /**
   * Retrieves a single discussion with all comments and author details.
   */
  static async getPostById(postId: string) {
    const post = await prisma.communityPost.findUnique({
      where: { id: postId },
      include: {
        author: {
          select: { id: true, fullName: true, email: true, roles: true },
        },
        channel: true,
        comments: {
          include: {
            author: { select: { id: true, fullName: true, roles: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        reactions: true,
      },
    });

    if (!post) {
      throw new Error("Discussion post not found.");
    }

    return post;
  }

  /**
   * Creates a new discussion post with HTML sanitization and downstream gamification XP.
   */
  static async createPost(params: {
    authorId: string;
    channelSlug: string;
    title: string;
    content: string;
  }) {
    const { authorId, channelSlug, title, content } = params;

    const channel = await prisma.communityChannel.findUnique({
      where: { slug: channelSlug },
    });

    if (!channel) {
      throw new Error("Target channel not found.");
    }

    const safeTitle = sanitizeCommunityContent(title.trim());
    const safeContent = sanitizeCommunityContent(content.trim());

    if (!safeContent) {
      throw new Error("Discussion content cannot be empty.");
    }

    const post = await prisma.communityPost.create({
      data: {
        channelId: channel.id,
        authorId,
        title: safeTitle,
        content: safeContent,
      },
      include: {
        author: { select: { id: true, fullName: true, roles: true } },
        channel: true,
      },
    });

    // Downstream Gamification Effect (+15 XP for creating discussion)
    try {
      await GamificationService.awardXP({
        userId: authorId,
        activityType: "COMMUNITY_HELP",
        points: 15,
        description: `Posted discussion: ${safeTitle}`,
        entityId: post.id,
      });
    } catch (err) {
      console.error("[COMMUNITY GAMIFICATION ERROR]", err);
    }

    return post;
  }

  /**
   * Updates an existing discussion with author-only authorization (IDOR protection).
   */
  static async updatePost(params: {
    actorUserId: string;
    postId: string;
    title?: string;
    content?: string;
  }) {
    const { actorUserId, postId, title, content } = params;

    const post = await prisma.communityPost.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new Error("Discussion post not found.");
    }

    if (post.authorId !== actorUserId) {
      throw new Error("Unauthorized: You may only edit your own discussion posts.");
    }

    const dataToUpdate: any = {};
    if (title !== undefined) dataToUpdate.title = sanitizeCommunityContent(title.trim());
    if (content !== undefined) dataToUpdate.content = sanitizeCommunityContent(content.trim());

    return await prisma.communityPost.update({
      where: { id: postId },
      data: dataToUpdate,
    });
  }

  /**
   * Deletes a discussion with author or moderator authorization.
   */
  static async deletePost(params: {
    actorUserId: string;
    postId: string;
  }) {
    const { actorUserId, postId } = params;

    const post = await prisma.communityPost.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new Error("Discussion post not found.");
    }

    const actor = await prisma.user.findUnique({
      where: { id: actorUserId },
      select: { id: true, roles: true },
    });

    const isAuthor = post.authorId === actorUserId;
    const isModerator =
      actor?.roles.includes("ADMIN") ||
      actor?.roles.includes("SUPER_ADMIN") ||
      actor?.roles.includes("CONTENT_MANAGER");

    if (!isAuthor && !isModerator) {
      throw new Error("Unauthorized: You do not have permission to delete this discussion.");
    }

    return await prisma.communityPost.delete({
      where: { id: postId },
    });
  }

  /**
   * Adds a reply/comment to a discussion with downstream notifications.
   */
  static async addComment(params: {
    authorId: string;
    postId: string;
    content: string;
    parentCommentId?: string;
  }) {
    const { authorId, postId, content, parentCommentId } = params;

    const post = await prisma.communityPost.findUnique({
      where: { id: postId },
      include: { author: true },
    });

    if (!post) {
      throw new Error("Target discussion post not found.");
    }

    const safeContent = sanitizeCommunityContent(content.trim());

    const comment = await prisma.communityComment.create({
      data: {
        postId,
        authorId,
        content: safeContent,
        parentCommentId: parentCommentId || null,
      },
      include: {
        author: { select: { id: true, fullName: true, roles: true } },
      },
    });

    // Downstream Notification to Post Author (if commenter != author)
    if (post.authorId !== authorId) {
      try {
        await NotificationService.dispatch({
          userId: post.authorId,
          category: "COMMUNITY",
          title: "New Response to your Discussion",
          message: `Someone replied to "${post.title || "your post"}": ${safeContent.slice(0, 80)}...`,
          actionUrl: `/app/community`,
        });
      } catch (notifErr) {
        console.error("[COMMUNITY NOTIFICATION ERROR]", notifErr);
      }
    }

    // Downstream Gamification Effect (+10 XP for helpful response)
    try {
      await GamificationService.awardXP({
        userId: authorId,
        activityType: "COMMUNITY_HELP",
        points: 10,
        description: `Commented on discussion: ${post.title || postId}`,
        entityId: comment.id,
      });
    } catch (gamifyErr) {
      console.error("[COMMUNITY GAMIFICATION ERROR]", gamifyErr);
    }

    return comment;
  }

  /**
   * Reacts to or upvotes a discussion.
   */
  static async reactToPost(params: {
    userId: string;
    postId: string;
    reaction?: string;
  }) {
    const { userId, postId, reaction = "UPVOTE" } = params;

    const existingReaction = await prisma.postReaction.findUnique({
      where: {
        postId_userId_reaction: {
          postId,
          userId,
          reaction,
        },
      },
    });

    if (existingReaction) {
      // Toggle off reaction
      await prisma.postReaction.delete({
        where: { id: existingReaction.id },
      });

      const updatedPost = await prisma.communityPost.update({
        where: { id: postId },
        data: { upvotesCount: { decrement: 1 } },
      });

      return { upvoted: false, upvotesCount: updatedPost.upvotesCount };
    } else {
      // Add reaction
      await prisma.postReaction.create({
        data: {
          postId,
          userId,
          reaction,
        },
      });

      const updatedPost = await prisma.communityPost.update({
        where: { id: postId },
        data: { upvotesCount: { increment: 1 } },
      });

      return { upvoted: true, upvotesCount: updatedPost.upvotesCount };
    }
  }
}
