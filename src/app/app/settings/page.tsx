"use client";

import React, { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Alert } from "@/components/ui/alert";
import { useToast } from "@/components/ui/toast";
import { User, Shield, Bell, Lock, KeyRound, CheckCircle2 } from "lucide-react";

export default function AccountSettingsPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"profile" | "security" | "notifications">("profile");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [bio, setBio] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [isProfileLoading, setIsProfileLoading] = useState(true);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [emailAlerts, setEmailAlerts] = useState(true);
  const [whatsappAlerts, setWhatsappAlerts] = useState(true);
  const [communityDigest, setCommunityDigest] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "danger"; message: string } | null>(null);

  useEffect(() => {
    let isMounted = true;
    fetch("/api/v1/auth/profile")
      .then((res) => {
        if (!res.ok) throw new Error("Unauthorized");
        return res.json();
      })
      .then((data) => {
        if (isMounted && data.success && data.data?.user) {
          const u = data.data.user;
          setFullName(u.fullName || "");
          setEmail(u.email || "");
          setPhoneNumber(u.phoneNumber || "");
          setBio(u.bio || "");
          setTimezone(u.timezone || "Asia/Kolkata");
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsProfileLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const trimmedPhone = phoneNumber.trim();
    if (!trimmedPhone) {
      setFeedback({ type: "danger", message: "Phone number is required." });
      return;
    }

    const digitCount = (trimmedPhone.match(/\d/g) || []).length;
    const isValidFormat =
      trimmedPhone.length >= 8 &&
      trimmedPhone.length <= 20 &&
      /^[+]?[\d\s\-()]{8,20}$/.test(trimmedPhone) &&
      digitCount >= 7;

    if (!isValidFormat) {
      setFeedback({ type: "danger", message: "Please enter a valid phone number." });
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phoneNumber: trimmedPhone, bio, timezone }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast({ type: "success", title: "Profile Updated", message: "Your changes have been saved." });
        setFeedback({ type: "success", message: "Profile details updated successfully." });
      } else {
        setFeedback({ type: "danger", message: data.error?.message || "Failed to update profile." });
      }
    } catch {
      setFeedback({ type: "danger", message: "An unexpected error occurred." });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setFeedback({ type: "danger", message: "New password must be at least 8 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: "danger", message: "New passwords do not match." });
      return;
    }

    setIsLoading(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/v1/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast({ type: "success", title: "Password Changed", message: "Security credentials updated." });
        setFeedback({ type: "success", message: "Password updated successfully." });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setFeedback({ type: "danger", message: data.error?.message || "Failed to change password." });
      }
    } catch {
      setFeedback({ type: "danger", message: "An unexpected error occurred." });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 text-left max-w-4xl mx-auto">
        <div>
          <Badge variant="brand" size="md" className="mb-2">
            ACCOUNT SETTINGS
          </Badge>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Personal Profile & Security Settings
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage your personal contact details, password credentials, and notification preferences.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-surface-border gap-6 text-xs font-bold">
          <button
            onClick={() => { setActiveTab("profile"); setFeedback(null); }}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === "profile"
                ? "border-brand-600 text-brand-600"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <User className="w-4 h-4" /> Personal Profile
          </button>
          <button
            onClick={() => { setActiveTab("security"); setFeedback(null); }}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === "security"
                ? "border-brand-600 text-brand-600"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <Shield className="w-4 h-4" /> Password & Security
          </button>
          <button
            onClick={() => { setActiveTab("notifications"); setFeedback(null); }}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === "notifications"
                ? "border-brand-600 text-brand-600"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <Bell className="w-4 h-4" /> Notifications
          </button>
        </div>

        {feedback && (
          <Alert variant={feedback.type === "success" ? "success" : "danger"}>
            {feedback.message}
          </Alert>
        )}

        {/* Tab 1: Profile Details */}
        {activeTab === "profile" && (
          <Card className="p-6 border-surface-border bg-white shadow-card space-y-6">
            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
                <Input
                  label="Email Address"
                  value={email}
                  disabled
                  helperText="Contact support to update your registered email."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      Phone Number <span className="text-red-500 font-bold">*</span>
                    </label>
                    <span className="text-[10px] font-bold text-red-600 uppercase tracking-wider bg-red-50 px-1.5 py-0.5 rounded border border-red-200">
                      Required
                    </span>
                  </div>
                  <Input
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    required
                  />
                  <p className="text-[10px] text-slate-500">
                    Compulsory for course communication, WhatsApp alerts, and accreditation records.
                  </p>
                </div>
                <Input
                  label="Time Zone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                />
              </div>

              <Textarea
                label="Professional Bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                helperText="Brief summary displayed on your certificates and mastermind profile."
              />

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <Button type="submit" variant="primary" size="md" isLoading={isLoading}>
                  Save Changes
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Tab 2: Security & Password Change */}
        {activeTab === "security" && (
          <Card className="p-6 border-surface-border bg-white shadow-card space-y-6">
            <div>
              <h3 className="font-heading text-base font-bold text-slate-900">Change Password</h3>
              <p className="text-xs text-slate-500">Ensure your new password contains at least 8 characters.</p>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <Input
                label="Current Password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="New Password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  required
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  required
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <Button type="submit" variant="primary" size="md" isLoading={isLoading}>
                  Update Password
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Tab 3: Notifications */}
        {activeTab === "notifications" && (
          <Card className="p-6 border-surface-border bg-white shadow-card space-y-6">
            <div>
              <h3 className="font-heading text-base font-bold text-slate-900">Notification Channels</h3>
              <p className="text-xs text-slate-500">Configure how and when NGTA LMS sends you updates.</p>
            </div>

            <div className="space-y-4 divide-y divide-slate-100">
              <Switch
                checked={emailAlerts}
                onChange={setEmailAlerts}
                label="Transactional Email Alerts"
                description="Receive purchase invoices, course milestone notices, and certificate receipts via email."
              />
              <div className="pt-4">
                <Switch
                  checked={whatsappAlerts}
                  onChange={setWhatsappAlerts}
                  label="WhatsApp Live Class Reminders"
                  description="Receive instant WhatsApp reminders 15 minutes before your scheduled live bootcamp begins."
                />
              </div>
              <div className="pt-4">
                <Switch
                  checked={communityDigest}
                  onChange={setCommunityDigest}
                  label="Weekly Community Digest"
                  description="Receive a weekly summary of trending SDET discussions and top forum solutions."
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <Button
                onClick={() => toast({ type: "success", title: "Saved", message: "Preferences updated." })}
                variant="primary"
                size="md"
              >
                Save Preferences
              </Button>
            </div>
          </Card>
        )}
      </div>
  );
}
