"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { Bell, CheckCheck, Check, Sparkles, Award, Video, AlertCircle, ArrowRight } from "lucide-react";

interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  actionUrl?: string;
  createdAt: string;
}

export default function NotificationsPage() {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<"ALL" | "UNREAD">("ALL");
  const [isLoading, setIsLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/v1/notifications${filter === "UNREAD" ? "?unread=true" : ""}`);
      const data = await res.json();
      if (data.success) {
        setNotifications(data.data.notifications);
        setUnreadCount(data.data.unreadCount);
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to load notifications" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [filter]);

  const handleMarkAsRead = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/notifications/${id}`, { method: "PATCH" });
      const data = await res.json();
      if (data.success) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to update notification" });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch("/api/v1/notifications/mark-all-read", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
        toast({ type: "success", title: "All Read", message: "All notifications marked as read." });
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to mark all as read" });
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "CERTIFICATE":
        return <Award className="w-5 h-5 text-amber-500" />;
      case "LIVE_CLASS":
        return <Video className="w-5 h-5 text-purple-500" />;
      case "SUCCESS":
        return <Sparkles className="w-5 h-5 text-emerald-500" />;
      case "WARNING":
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Bell className="w-5 h-5 text-brand-500" />;
    }
  };

  return (
    <div className="space-y-6 text-left max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Notification Center
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Stay informed with learning milestones, certificate alerts, and live SDET cohort updates.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-semibold">
              <button
                onClick={() => setFilter("ALL")}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  filter === "ALL" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilter("UNREAD")}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  filter === "UNREAD" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {unreadCount > 0 && (
              <Button
                onClick={handleMarkAllRead}
                variant="outline"
                size="sm"
                leftIcon={<CheckCheck className="w-3.5 h-3.5" />}
              >
                Mark All Read
              </Button>
            )}
          </div>
        </div>

        {/* Notification List */}
        <div className="space-y-3">
          {isLoading ? (
            <Card className="p-8 text-center text-slate-400 text-xs">Loading notifications...</Card>
          ) : notifications.length === 0 ? (
            <Card className="p-12 text-center text-slate-400 space-y-2">
              <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-slate-700 text-sm">You are all caught up!</p>
              <p className="text-xs text-slate-400">No new notifications in your inbox.</p>
            </Card>
          ) : (
            notifications.map((notif) => (
              <Card
                key={notif.id}
                className={`p-4 transition-all border ${
                  notif.isRead ? "bg-white border-slate-200" : "bg-brand-50/20 border-brand-200 shadow-sm"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 shrink-0 mt-0.5">
                    {getNotificationIcon(notif.type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h4 className="font-heading text-sm font-bold text-slate-900">{notif.title}</h4>
                        {!notif.isRead && (
                          <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0" />
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {new Date(notif.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{notif.message}</p>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      {notif.actionUrl ? (
                        <Link href={notif.actionUrl}>
                          <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                            View Details
                          </Button>
                        </Link>
                      ) : (
                        <div />
                      )}

                      {!notif.isRead && (
                        <button
                          onClick={() => handleMarkAsRead(notif.id)}
                          className="text-[11px] font-semibold text-slate-400 hover:text-brand-600 flex items-center gap-1 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" /> Mark read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
  );
}
