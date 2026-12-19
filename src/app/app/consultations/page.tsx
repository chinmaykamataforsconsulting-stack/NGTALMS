"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  Calendar,
  Clock,
  Star,
  Video,
  CheckCircle2,
  ShieldCheck,
  Tag,
  ArrowRight,
  User,
  Sparkles,
  Lock,
  ExternalLink,
  AlertCircle,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import confetti from "canvas-confetti";

interface Instructor {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  bio: string;
  timezone: string;
  feeAmount: number;
  slotDurationMinutes: number;
  hasConfiguredAvailability: boolean;
}

interface Slot {
  startTime: string;
  endTime: string;
  displayTime: string;
  isoStart: string;
  isoEnd: string;
  isAvailable: boolean;
  isHeldByMe?: boolean;
  unavailabilityReason?: string;
}

interface Booking {
  id: string;
  instructorId: string;
  learnerId: string;
  scheduledTime: string;
  durationMinutes: number;
  isPaid: boolean;
  feeAmount: number;
  meetingUrl: string | null;
  status: string;
  notes: string | null;
  createdAt: string;
  instructor: {
    id: string;
    fullName: string;
    email: string;
    avatarUrl: string | null;
    bio: string | null;
  };
  order?: {
    orderNumber: string;
    totalAmount: number;
    currency: string;
    status: string;
  } | null;
}

export default function LearnerConsultationsPage() {
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<"book" | "my-bookings">("book");
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [isLoadingInstructors, setIsLoadingInstructors] = useState(true);

  // Booking Flow State
  const [selectedInstructor, setSelectedInstructor] = useState<Instructor | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [notes, setNotes] = useState<string>("");

  // Checkout & Coupon State
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CREDIT_CARD" | "NETBANKING">("UPI");
  const [isProcessingBooking, setIsProcessingBooking] = useState(false);

  // Success Modal State
  const [confirmedBooking, setConfirmedBooking] = useState<{
    orderNumber: string;
    instructorName: string;
    scheduledTime: string;
  } | null>(null);

  // My Bookings State
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(false);

  // 1. Load Instructors
  useEffect(() => {
    async function loadInstructors() {
      setIsLoadingInstructors(true);
      try {
        const res = await fetch("/api/v1/consultations/instructors");
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          // Filter to instructors that offer mentorship (have configured availability or active)
          const available = json.data.filter((i: Instructor) => i.hasConfiguredAvailability);
          const list = available.length > 0 ? available : json.data;
          setInstructors(list);
          if (list.length > 0 && !selectedInstructor) {
            setSelectedInstructor(list[0]);
          }
        }
      } catch (err) {
        console.error("Failed to load instructors", err);
        toast({ type: "error", title: "Error", message: "Failed to load mentors" });
      } finally {
        setIsLoadingInstructors(false);
      }
    }
    loadInstructors();
  }, []);

  // Generate selectable dates (next 14 days in Asia/Kolkata)
  const availableDates = React.useMemo(() => {
    const dates = [];
    const now = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const dateStr = `${year}-${month}-${day}`;
      const dayName = d.toLocaleDateString("en-US", { weekday: "short" });
      const monthName = d.toLocaleDateString("en-US", { month: "short" });
      const dayNum = d.getDate();
      dates.push({ dateStr, dayName, monthName, dayNum, isToday: i === 0 });
    }
    return dates;
  }, []);

  // Initialize selected date to today or tomorrow
  useEffect(() => {
    if (availableDates.length > 0 && !selectedDate) {
      setSelectedDate(availableDates[0].dateStr);
    }
  }, [availableDates, selectedDate]);

  // 2. Fetch slots when instructor or date changes
  useEffect(() => {
    if (!selectedInstructor || !selectedDate) return;

    let isMounted = true;
    async function fetchSlots() {
      setIsLoadingSlots(true);
      setSelectedSlot(null);
      try {
        const res = await fetch(
          `/api/v1/consultations/availability?instructorId=${selectedInstructor?.id}&date=${selectedDate}`
        );
        const json = await res.json();
        if (isMounted) {
          if (json.success && Array.isArray(json.data)) {
            setSlots(json.data);
          } else {
            setSlots([]);
          }
        }
      } catch (err) {
        console.error("Failed to fetch slots", err);
        if (isMounted) setSlots([]);
      } finally {
        if (isMounted) setIsLoadingSlots(false);
      }
    }

    fetchSlots();
    return () => {
      isMounted = false;
    };
  }, [selectedInstructor, selectedDate]);

  // 3. Load My Bookings
  const loadMyBookings = async () => {
    setIsLoadingBookings(true);
    try {
      const res = await fetch("/api/v1/consultations/my-bookings");
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setMyBookings(json.data);
      }
    } catch (err) {
      console.error("Failed to load bookings", err);
    } finally {
      setIsLoadingBookings(false);
    }
  };

  useEffect(() => {
    if (activeTab === "my-bookings") {
      loadMyBookings();
    }
  }, [activeTab]);

  // Apply Coupon
  const basePrice = selectedInstructor?.feeAmount || 1999;
  const finalPrice = Math.max(0, basePrice - discountAmount);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setIsValidatingCoupon(true);
    try {
      const res = await fetch("/api/v1/commerce/coupon/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput.trim(), originalAmount: basePrice }),
      });
      const data = await res.json();
      if (data.success) {
        setAppliedCoupon(data.data.code);
        setDiscountAmount(data.data.discountAmount);
        toast({
          type: "success",
          title: "Coupon Applied!",
          message: `Saved ${formatCurrency(data.data.discountAmount)} with code ${data.data.code}`,
        });
      } else {
        toast({
          type: "error",
          title: "Invalid Coupon",
          message: data.error?.message || "Coupon cannot be applied",
        });
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to validate coupon" });
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  // Complete Booking & Payment Flow
  const handleConfirmAndPay = async () => {
    if (!selectedInstructor || !selectedSlot) {
      toast({ type: "error", title: "Incomplete Selection", message: "Please select an instructor and a time slot." });
      return;
    }

    setIsProcessingBooking(true);

    try {
      // Step 1: Place Server-Authoritative 10-Minute Hold
      const holdRes = await fetch("/api/v1/consultations/hold", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instructorId: selectedInstructor.id,
          scheduledTime: selectedSlot.isoStart,
          timezone: selectedInstructor.timezone || "Asia/Kolkata",
        }),
      });

      const holdData = await holdRes.json();
      if (!holdData.success) {
        toast({
          type: "error",
          title: "Slot Unavailable",
          message: holdData.error?.message || "Could not reserve this slot. Please select another.",
        });
        setIsProcessingBooking(false);
        // Refresh slots
        const reloadRes = await fetch(
          `/api/v1/consultations/availability?instructorId=${selectedInstructor.id}&date=${selectedDate}`
        );
        const reloadJson = await reloadRes.json();
        if (reloadJson.success) setSlots(reloadJson.data);
        return;
      }

      const holdId = holdData.data.holdId;

      // Step 2: Create Checkout Order with Server-Authoritative Product and Metadata
      const checkoutRes = await fetch("/api/v1/commerce/order/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "CONSULTATION",
          productId: selectedInstructor.id,
          couponCode: appliedCoupon,
          paymentMethod,
          metadata: {
            holdId,
            notes: notes.trim(),
          },
        }),
      });

      const checkoutData = await checkoutRes.json();
      if (!checkoutData.success) {
        toast({
          type: "error",
          title: "Order Failed",
          message: checkoutData.error?.message || "Failed to create consultation order",
        });
        setIsProcessingBooking(false);
        return;
      }

      // Step 3: Authoritative Payment Verification
      const verifyRes = await fetch("/api/v1/commerce/order/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: checkoutData.data.orderId,
          gatewayTransactionId: checkoutData.data.gatewayTransactionId,
          gatewayOrderId: checkoutData.data.gatewayOrderId,
          gatewayProvider: "MOCK_SIMULATOR",
        }),
      });

      const verifyData = await verifyRes.json();
      if (verifyData.success) {
        confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
        setConfirmedBooking({
          orderNumber: verifyData.data.orderNumber,
          instructorName: selectedInstructor.fullName,
          scheduledTime: selectedSlot.isoStart,
        });
        toast({
          type: "success",
          title: "Session Booked! 🎉",
          message: "Your 1-on-1 mentorship session is confirmed.",
        });
        // Reset selections
        setSelectedSlot(null);
        setNotes("");
        setAppliedCoupon(null);
        setDiscountAmount(0);
        setCouponInput("");
      } else {
        toast({
          type: "error",
          title: "Payment Failed",
          message: verifyData.error?.message || "Verification failed.",
        });
      }
    } catch (err: any) {
      console.error("Booking error:", err);
      toast({
        type: "error",
        title: "Booking Error",
        message: "An unexpected error occurred during booking.",
      });
    } finally {
      setIsProcessingBooking(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16">
      {/* Header Banner */}
      <div className="bg-white border border-surface-border rounded-2xl p-6 sm:p-8 shadow-subtle relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <Badge variant="cyan" size="md">
                1-on-1 Mentorship
              </Badge>
              <span className="text-xs text-slate-400 font-medium">Asia/Kolkata (IST)</span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Personalized SDET Technical & Career Guidance
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              Book private 45-minute architectural consultations, live framework code reviews, and mock interview
              sessions directly with Principal SDETs.
            </p>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl self-start md:self-auto shrink-0">
            <button
              onClick={() => setActiveTab("book")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === "book" ? "bg-white text-brand-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Book a Session
            </button>
            <button
              onClick={() => setActiveTab("my-bookings")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === "my-bookings"
                  ? "bg-white text-brand-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              My Bookings
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: BOOK A SESSION */}
      {activeTab === "book" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left 2 Columns: Mentor Selection, Date Picker, Slot Grid */}
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: Mentor Selection */}
            <Card className="p-6 border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center">
                    1
                  </span>
                  <h3 className="font-heading text-sm font-bold text-slate-900 uppercase tracking-wide">
                    Choose Your Mentor
                  </h3>
                </div>
                <span className="text-xs text-slate-400">Fixed 45-Minute Sessions</span>
              </div>

              {isLoadingInstructors ? (
                <div className="py-8 text-center text-xs text-slate-400">Loading mentors...</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {instructors.map((inst) => {
                    const isSelected = selectedInstructor?.id === inst.id;
                    return (
                      <div
                        key={inst.id}
                        onClick={() => setSelectedInstructor(inst)}
                        className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                          isSelected
                            ? "border-brand-600 bg-brand-50/40 shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white"
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={inst.avatarUrl}
                              name={inst.fullName}
                              size="md"
                              border={isSelected}
                              className="w-12 h-12"
                            />
                            <div>
                              <h4 className="font-heading text-sm font-bold text-slate-900">{inst.fullName}</h4>
                              <p className="text-[11px] text-brand-600 font-semibold">Principal SDET & Mentor</p>
                              <div className="flex items-center gap-1 text-[10px] text-amber-500 font-bold mt-0.5">
                                <Star className="w-3 h-3 fill-current" />
                                <span>5.0 (100+ sessions)</span>
                              </div>
                            </div>
                          </div>
                          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{inst.bio}</p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 mt-3 flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{formatCurrency(inst.feeAmount)}</span>
                          <span
                            className={`text-xs font-bold ${isSelected ? "text-brand-700" : "text-slate-400"}`}
                          >
                            {isSelected ? "Selected ✓" : "Select Mentor"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Step 2: Date Picker (Next 14 Days) */}
            <Card className="p-6 border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center">
                    2
                  </span>
                  <h3 className="font-heading text-sm font-bold text-slate-900 uppercase tracking-wide">
                    Select Consultation Date
                  </h3>
                </div>
                <span className="text-xs text-slate-400">Next 14 Days</span>
              </div>

              {/* Horizontal Scrollable Calendar Strip */}
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                {availableDates.map((item) => {
                  const isSelected = selectedDate === item.dateStr;
                  return (
                    <button
                      key={item.dateStr}
                      onClick={() => setSelectedDate(item.dateStr)}
                      className={`flex flex-col items-center justify-center min-w-[4.5rem] py-3 px-2 rounded-xl border-2 transition-all ${
                        isSelected
                          ? "border-brand-600 bg-brand-600 text-white shadow-subtle"
                          : "border-slate-200 bg-white hover:border-slate-300 text-slate-700"
                      }`}
                    >
                      <span className={`text-[10px] font-bold uppercase ${isSelected ? "text-brand-100" : "text-slate-400"}`}>
                        {item.dayName}
                      </span>
                      <span className="font-heading text-lg font-extrabold my-0.5">{item.dayNum}</span>
                      <span className={`text-[10px] ${isSelected ? "text-brand-100" : "text-slate-400"}`}>
                        {item.monthName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Step 3: Dynamic Slots Grid */}
            <Card className="p-6 border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center">
                    3
                  </span>
                  <h3 className="font-heading text-sm font-bold text-slate-900 uppercase tracking-wide">
                    Available 45-Minute Slots
                  </h3>
                </div>
                <div className="flex items-center gap-1 text-xs text-slate-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Timezone: Asia/Kolkata</span>
                </div>
              </div>

              {isLoadingSlots ? (
                <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-brand-600" />
                  <span>Checking live mentor availability...</span>
                </div>
              ) : slots.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  No slots scheduled for this date. Please select another date.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {slots.map((slot) => {
                    const isSelected = selectedSlot?.startTime === slot.startTime;
                    return (
                      <button
                        key={slot.startTime}
                        disabled={!slot.isAvailable}
                        onClick={() => setSelectedSlot(slot)}
                        className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                          !slot.isAvailable
                            ? "bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed opacity-60"
                            : isSelected
                            ? "bg-brand-600 border-brand-600 text-white shadow-subtle font-bold"
                            : "bg-white border-slate-200 text-slate-700 hover:border-brand-500 hover:bg-brand-50/50"
                        }`}
                      >
                        <span className="font-heading text-xs font-bold">
                          {slot.startTime} - {slot.endTime}
                        </span>
                        <span
                          className={`text-[9px] font-medium ${
                            !slot.isAvailable
                              ? "text-slate-400"
                              : isSelected
                              ? "text-brand-100"
                              : "text-emerald-600"
                          }`}
                        >
                          {!slot.isAvailable ? slot.unavailabilityReason || "Unavailable" : "Available"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Step 4: Discussion Topics / Notes */}
            <Card className="p-6 border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center">
                    4
                  </span>
                  <h3 className="font-heading text-sm font-bold text-slate-900 uppercase tracking-wide">
                    Discussion Goals & Topics (Optional)
                  </h3>
                </div>
                <span className="text-[10px] text-slate-400">{notes.length}/500</span>
              </div>
              <p className="text-xs text-slate-500 mb-3">
                Let your mentor know what you would like to focus on (e.g. Resume Review, Framework Design, Mock
                Interview).
              </p>

              {/* Topic quick chips */}
              <div className="flex flex-wrap gap-2 mb-3">
                {["Resume & Profile Review", "Framework Code Review", "Mock SDET Interview", "Career Transition"].map(
                  (topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setNotes((prev) => (prev ? `${prev}, ${topic}` : topic))}
                      className="px-2.5 py-1 rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                    >
                      + {topic}
                    </button>
                  )
                )}
              </div>

              <textarea
                value={notes}
                maxLength={500}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Briefly describe what you would like guidance on..."
                className="w-full text-xs rounded-xl border border-slate-200 p-3 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 resize-none text-slate-800"
              />
            </Card>
          </div>

          {/* Right Column: Booking Summary & Checkout */}
          <div className="space-y-6">
            <Card className="p-6 border-slate-200 sticky top-24 shadow-card space-y-6">
              <h3 className="font-heading text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
                Booking Summary
              </h3>

              {/* Selected Mentor Details */}
              <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                <Avatar
                  src={selectedInstructor?.avatarUrl}
                  name={selectedInstructor?.fullName}
                  size="md"
                  className="w-10 h-10"
                />
                <div>
                  <h4 className="font-heading text-xs font-bold text-slate-900">
                    {selectedInstructor?.fullName || "Select a mentor"}
                  </h4>
                  <p className="text-[11px] text-brand-600 font-semibold">1-on-1 Consultation</p>
                </div>
              </div>

              {/* Time & Date Breakdown */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-400">Date</span>
                  <span className="font-semibold text-slate-800">
                    {selectedDate ? formatDate(selectedDate) : "Select date"}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-400">Time Slot</span>
                  <span className="font-semibold text-slate-800">
                    {selectedSlot ? `${selectedSlot.startTime} - ${selectedSlot.endTime}` : "Select slot"}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-400">Timezone</span>
                  <span className="font-semibold text-slate-800">Asia/Kolkata (IST)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-400">Duration</span>
                  <span className="font-semibold text-slate-800">45 Minutes</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-400">Mode</span>
                  <span className="font-semibold text-slate-800">Private 1-on-1 Video</span>
                </div>
              </div>

              {/* Coupon Box */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700">Coupon Discount</span>
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g. NEXTGEN50"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="h-9 text-xs uppercase"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleApplyCoupon}
                    disabled={isValidatingCoupon || !couponInput.trim()}
                  >
                    {isValidatingCoupon ? "..." : "Apply"}
                  </Button>
                </div>
                {appliedCoupon && (
                  <p className="text-[11px] text-emerald-600 font-semibold">
                    ✓ Code {appliedCoupon} applied (-{formatCurrency(discountAmount)})
                  </p>
                )}
              </div>

              {/* Payment Method */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700">Payment Method</span>
                <div className="grid grid-cols-3 gap-2">
                  {(["UPI", "CREDIT_CARD", "NETBANKING"] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`p-2 rounded-lg border text-center text-[10px] font-bold transition-all ${
                        paymentMethod === method
                          ? "border-brand-600 bg-brand-50 text-brand-700"
                          : "border-slate-200 hover:border-slate-300 text-slate-600"
                      }`}
                    >
                      {method === "CREDIT_CARD" ? "Card" : method}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Calculation */}
              <div className="bg-slate-50 p-4 rounded-xl space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span>{formatCurrency(basePrice)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Discount</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-heading text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total Payable</span>
                  <span>{formatCurrency(finalPrice)}</span>
                </div>
              </div>

              {/* Confirm CTA */}
              <Button
                variant="glow"
                size="lg"
                className="w-full font-bold"
                disabled={!selectedSlot || isProcessingBooking}
                onClick={handleConfirmAndPay}
              >
                {isProcessingBooking ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Holding Slot & Processing...
                  </span>
                ) : (
                  `Confirm & Pay ${formatCurrency(finalPrice)}`
                )}
              </Button>

              <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400 text-center">
                <Lock className="w-3 h-3 text-emerald-600" />
                <span>Slot reserved with 10-minute hold concurrency protection</span>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: MY BOOKINGS */}
      {activeTab === "my-bookings" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-slate-900">Your Scheduled Mentorship Sessions</h2>
            <Button variant="outline" size="sm" onClick={loadMyBookings} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
              Refresh
            </Button>
          </div>

          {isLoadingBookings ? (
            <div className="py-16 text-center text-xs text-slate-400">Loading your scheduled sessions...</div>
          ) : myBookings.length === 0 ? (
            <Card className="p-12 text-center space-y-4 border-slate-200">
              <div className="w-12 h-12 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center mx-auto">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="font-heading text-base font-bold text-slate-900">No Scheduled Sessions Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                You haven&apos;t booked any 1-on-1 mentorship sessions yet. Book a session to get architecture reviews and career guidance.
              </p>
              <Button variant="primary" size="md" onClick={() => setActiveTab("book")}>
                Schedule Your First Session
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {myBookings.map((b) => (
                <Card key={b.id} className="p-6 border-slate-200 shadow-subtle hover:shadow-card flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Badge variant={b.status === "CONFIRMED" ? "success" : "brand"} size="sm">
                        {b.status}
                      </Badge>
                      <span className="text-xs text-slate-400 font-mono">
                        {b.order?.orderNumber || "CONFIRMED"}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <Avatar src={b.instructor.avatarUrl} name={b.instructor.fullName} size="md" className="w-12 h-12" />
                      <div>
                        <h4 className="font-heading text-base font-bold text-slate-900">{b.instructor.fullName}</h4>
                        <p className="text-xs text-brand-600 font-semibold">Principal SDET Mentor</p>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-bold text-slate-800">
                          {new Date(b.scheduledTime).toLocaleDateString("en-IN", {
                            weekday: "short",
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {new Date(b.scheduledTime).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: "Asia/Kolkata",
                          })}{" "}
                          (Asia/Kolkata) • {b.durationMinutes} Mins
                        </span>
                      </div>
                    </div>

                    {b.notes && (
                      <p className="text-xs text-slate-500 italic bg-amber-50/40 p-2.5 rounded-lg border border-amber-100">
                        Topic: &quot;{b.notes}&quot;
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    {b.meetingUrl ? (
                      <a href={b.meetingUrl} target="_blank" rel="noopener noreferrer" className="w-full">
                        <Button variant="glow" size="sm" className="w-full" leftIcon={<Video className="w-4 h-4" />}>
                          Join Video Call
                        </Button>
                      </a>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-100 px-3 py-2 rounded-lg w-full justify-center">
                        <Video className="w-4 h-4 text-slate-400" />
                        <span>Meeting link will be available before your session.</span>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <Card className="max-w-md w-full p-6 text-center space-y-4 bg-white shadow-2xl border-slate-200">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <h3 className="font-heading text-xl font-extrabold text-slate-900">
              Booking Confirmed! 🎉
            </h3>

            <p className="text-xs text-slate-500">
              Your 1-on-1 mentorship session with{" "}
              <strong className="text-slate-800">{confirmedBooking.instructorName}</strong> has been confirmed.
            </p>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs text-left space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">Order Reference</span>
                <span className="font-mono font-bold text-slate-800">{confirmedBooking.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Scheduled Date & Time</span>
                <span className="font-bold text-slate-800">
                  {new Date(confirmedBooking.scheduledTime).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Timezone</span>
                <span className="font-semibold text-slate-800">Asia/Kolkata (IST)</span>
              </div>
            </div>

            <div className="p-3 bg-brand-50 rounded-xl text-xs text-brand-800 flex items-center gap-2 text-left">
              <ShieldCheck className="w-4 h-4 shrink-0 text-brand-600" />
              <span>Meeting link will be available before your session in your LMS dashboard.</span>
            </div>

            <div className="pt-2 flex gap-3">
              <Button
                variant="primary"
                size="md"
                className="w-full font-bold"
                onClick={() => {
                  setConfirmedBooking(null);
                  setActiveTab("my-bookings");
                }}
              >
                View My Sessions
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
