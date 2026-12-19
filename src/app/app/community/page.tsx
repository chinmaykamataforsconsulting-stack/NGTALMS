"use client";

import React, { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, ThumbsUp, Send, Pin, ShieldCheck, Filter, Search, Plus } from "lucide-react";
import { useToast } from "@/components/ui/toast";

interface Channel {
  id: string;
  slug: string;
  name: string;
  description: string;
}

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  author: { fullName: string; roles: string };
}

interface Post {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  upvotesCount: number;
  createdAt: string;
  author: { fullName: string; roles: string };
  channel: { name: string; slug: string };
  comments: Comment[];
}

export default function CommunityPage() {
  const { toast } = useToast();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannel, setActiveChannel] = useState<string>("selenium-automation");
  const [posts, setPosts] = useState<Post[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // New Post Form
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active Comment inputs: { [postId]: string }
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  const fetchChannels = async () => {
    try {
      const res = await fetch("/api/v1/community/channels");
      const data = await res.json();
      if (data.success && data.data.length > 0) {
        setChannels(data.data);
      }
    } catch {
      console.error("Failed to load channels");
    }
  };

  const fetchPosts = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (activeChannel) params.set("channel", activeChannel);
      if (search) params.set("search", search);

      const res = await fetch(`/api/v1/community/posts?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setPosts(data.data.posts);
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to load community discussions" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChannels();
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [activeChannel]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/v1/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channelSlug: activeChannel,
          title: newTitle.trim() || "Technical Question",
          content: newContent.trim(),
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast({
          type: "success",
          title: "Post Published! 🎉",
          message: "Earned +15 XP for contributing to the community!",
        });
        setNewTitle("");
        setNewContent("");
        fetchPosts();
      } else {
        toast({ type: "error", title: "Action Failed", message: data.error?.message });
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to create discussion" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddComment = async (postId: string) => {
    const text = commentInputs[postId];
    if (!text || !text.trim()) return;

    try {
      const res = await fetch(`/api/v1/community/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text.trim() }),
      });

      const data = await res.json();
      if (data.success) {
        toast({
          type: "success",
          title: "Comment Added! 💬",
          message: "Earned +10 XP for helping a peer!",
        });
        setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
        fetchPosts();
      } else {
        toast({ type: "error", title: "Action Failed", message: data.error?.message });
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to submit comment" });
    }
  };

  const handleUpvote = async (postId: string) => {
    try {
      const res = await fetch(`/api/v1/community/posts/${postId}/react`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reaction: "UPVOTE" }),
      });

      const data = await res.json();
      if (data.success) {
        setPosts((prev) =>
          prev.map((p) => (p.id === postId ? { ...p, upvotesCount: data.data.upvotesCount } : p))
        );
      }
    } catch {
      console.error("Failed to react to post");
    }
  };

  return (
    <div className="space-y-6 text-left max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Community Channels & Mastermind
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Collaborate on SDET frameworks, debug automation failures, and gain community peer insights.
            </p>
          </div>
        </div>

        {/* Channel Selector Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {channels.map((ch) => (
            <button
              key={ch.id}
              onClick={() => setActiveChannel(ch.slug)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeChannel === ch.slug
                  ? "bg-brand-600 text-white shadow-subtle"
                  : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              #{ch.name}
            </button>
          ))}
        </div>

        {/* Create Post Form */}
        <Card className="p-5 border-slate-200 bg-white space-y-3 shadow-subtle">
          <h3 className="font-heading text-sm font-bold text-slate-900">
            Ask a Technical Question or Share an Architecture Tip
          </h3>
          <form onSubmit={handleCreatePost} className="space-y-3">
            <input
              type="text"
              placeholder="Discussion Title (e.g. Handling Dynamic Shadow DOM in Playwright)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-brand-500"
            />
            <textarea
              rows={3}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Provide context, stack traces, code snippets, or framework design questions..."
              className="w-full rounded-xl border border-slate-200 p-3.5 text-xs text-slate-800 focus:outline-none focus:border-brand-500"
              required
            />
            <div className="flex justify-end">
              <Button
                type="submit"
                variant="glow"
                size="sm"
                isLoading={isSubmitting}
                rightIcon={<Send className="w-3.5 h-3.5" />}
              >
                Post Discussion (+15 XP)
              </Button>
            </div>
          </form>
        </Card>

        {/* Posts Feed */}
        <div className="space-y-4">
          {isLoading ? (
            <Card className="p-8 text-center text-slate-400 text-xs">Loading channel discussions...</Card>
          ) : posts.length === 0 ? (
            <Card className="p-12 text-center text-slate-400 space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-slate-700 text-sm">No discussions in this channel yet.</p>
              <p className="text-xs text-slate-400">Be the first engineer to start a thread!</p>
            </Card>
          ) : (
            posts.map((p) => {
              const isInstructor = p.author?.roles?.includes("INSTRUCTOR") || p.author?.roles?.includes("ADMIN");

              return (
                <Card key={p.id} className="p-6 border-slate-200 bg-white space-y-4 shadow-subtle">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-xs">
                        {p.author?.fullName?.charAt(0) || "A"}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">{p.author?.fullName || "Learner"}</span>
                          {isInstructor && (
                            <Badge variant="brand" size="sm">
                              INSTRUCTOR
                            </Badge>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 font-medium">#{p.channel?.name}</span>
                      </div>
                    </div>

                    {p.isPinned && (
                      <Badge variant="warning" size="sm" className="flex items-center gap-1">
                        <Pin className="w-3 h-3" /> Pinned
                      </Badge>
                    )}
                  </div>

                  <div>
                    <h4 className="font-heading text-sm font-bold text-slate-900 mb-1">{p.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">{p.content}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <button
                      onClick={() => handleUpvote(p.id)}
                      className="flex items-center gap-1.5 font-bold hover:text-brand-600 transition-colors"
                    >
                      <ThumbsUp className="w-4 h-4" />
                      <span>{p.upvotesCount} Upvotes</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <MessageSquare className="w-4 h-4" />
                      <span>{p.comments.length} Comments</span>
                    </div>
                  </div>

                  {/* Comments Thread */}
                  {p.comments.length > 0 && (
                    <div className="bg-slate-50 rounded-xl p-3.5 space-y-2.5 border border-slate-100">
                      {p.comments.map((c) => {
                        const commentIsInstructor =
                          c.author?.roles?.includes("INSTRUCTOR") || c.author?.roles?.includes("ADMIN");

                        return (
                          <div key={c.id} className="text-xs space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-800">{c.author?.fullName}</span>
                              {commentIsInstructor && (
                                <Badge variant="brand" size="sm">
                                  INSTRUCTOR
                                </Badge>
                              )}
                              <span className="text-[10px] text-slate-400">
                                {new Date(c.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-slate-600 leading-relaxed pl-2 border-l-2 border-slate-200">
                              {c.content}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Add Comment Input */}
                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Write a helpful technical answer..."
                      value={commentInputs[p.id] || ""}
                      onChange={(e) =>
                        setCommentInputs((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      onKeyDown={(e) => e.key === "Enter" && handleAddComment(p.id)}
                      className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-brand-500"
                    />
                    <Button onClick={() => handleAddComment(p.id)} variant="primary" size="sm">
                      Reply (+10 XP)
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
  );
}
