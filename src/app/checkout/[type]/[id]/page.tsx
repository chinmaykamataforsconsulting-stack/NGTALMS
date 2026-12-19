"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { ShieldCheck, Lock, Tag, CheckCircle2, QrCode, CreditCard, ArrowRight } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface CheckoutPageProps {
  params: {
    type: string;
    id: string;
  };
}

export default function CheckoutPage({ params }: CheckoutPageProps) {
  const router = useRouter();
  const { toast } = useToast();

  const productType = params.type.toUpperCase();
  const productId = params.id;

  const [couponInput, setCouponInput] = useState("NEXTGEN50");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CREDIT_CARD" | "NETBANKING">("UPI");
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // Default product details (will be adjusted by coupon)
  const basePrice = productType === "MEMBERSHIP" ? 1499 : productType === "WORKSHOP" ? 3499 : productType === "CONSULTATION" ? 1999 : 2499;
  const finalPrice = Math.max(0, basePrice - discountAmount);

  const handleApplyCoupon = async () => {
    if (!couponInput) return;
    setIsValidatingCoupon(true);

    try {
      const res = await fetch("/api/v1/commerce/coupon/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput, originalAmount: basePrice }),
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
      toast({
        type: "error",
        title: "Validation Error",
        message: "Failed to validate coupon",
      });
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleCompletePayment = async () => {
    setIsCheckingOut(true);

    try {
      // Step 1: Initiate Order Checkout (Creates INITIATED Order without Enrollment)
      const checkoutRes = await fetch("/api/v1/commerce/order/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType,
          productId,
          couponCode: appliedCoupon,
          paymentMethod,
        }),
      });

      const checkoutData = await checkoutRes.json();

      if (!checkoutData.success) {
        toast({
          type: "error",
          title: "Checkout Error",
          message: checkoutData.error?.message || "Failed to initiate order",
        });
        return;
      }

      // Step 2: Authoritative Payment Verification (Settles Order and Grants Course Enrollment)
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
        toast({
          type: "success",
          title: "Payment Confirmed! 🎉",
          message: "Enrolled in course! Your access is now live.",
        });
        router.push(verifyData.data.redirectUrl);
      } else {
        toast({
          type: "error",
          title: "Payment Verification Failed",
          message: verifyData.error?.message || "Verification failed.",
        });
      }
    } catch {
      toast({
        type: "error",
        title: "Network Error",
        message: "Failed to communicate with payment processor",
      });
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />

      <div className="bg-white border-b border-surface-border py-8 text-left">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-semibold text-emerald-700">256-Bit SSL Encrypted Secure Checkout</span>
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
            Complete Your Enrollment
          </h1>
        </div>
      </div>

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full text-left">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Left Column: Payment Method Selection */}
          <div className="md:col-span-2 space-y-6">
            {/* Payment Method Selector */}
            <Card className="p-6 border-slate-200">
              <h3 className="font-heading text-base font-bold text-slate-900 mb-4">
                Select Payment Method
              </h3>

              <div className="space-y-3">
                <label
                  onClick={() => setPaymentMethod("UPI")}
                  className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all cursor-pointer ${
                    paymentMethod === "UPI"
                      ? "border-brand-600 bg-brand-50/40"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
                      UPI
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">UPI Instant Pay</div>
                      <div className="text-xs text-slate-500">Google Pay, PhonePe, Paytm, BHIM</div>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "UPI"}
                    onChange={() => setPaymentMethod("UPI")}
                    className="w-4 h-4 text-brand-600"
                  />
                </label>

                <label
                  onClick={() => setPaymentMethod("CREDIT_CARD")}
                  className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all cursor-pointer ${
                    paymentMethod === "CREDIT_CARD"
                      ? "border-brand-600 bg-brand-50/40"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">Credit / Debit Card</div>
                      <div className="text-xs text-slate-500">Visa, MasterCard, RuPay, Amex</div>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "CREDIT_CARD"}
                    onChange={() => setPaymentMethod("CREDIT_CARD")}
                    className="w-4 h-4 text-brand-600"
                  />
                </label>
              </div>

              <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-500 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Simulated instant checkout enabled. No actual credit card charge.</span>
              </div>
            </Card>

            {/* Coupon Code Studio */}
            <Card className="p-6 border-slate-200">
              <h3 className="font-heading text-base font-bold text-slate-900 mb-2">
                Promotional Coupon
              </h3>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter discount code e.g. NEXTGEN50"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  leftElement={<Tag className="w-4 h-4" />}
                />
                <Button
                  onClick={handleApplyCoupon}
                  variant="outline"
                  size="md"
                  isLoading={isValidatingCoupon}
                >
                  Apply
                </Button>
              </div>
              {appliedCoupon && (
                <div className="mt-3 flex items-center justify-between text-xs p-2.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <span className="font-semibold">Coupon {appliedCoupon} active!</span>
                  <span className="font-bold">-{formatCurrency(discountAmount)}</span>
                </div>
              )}
            </Card>
          </div>

          {/* Right Column: Order Summary */}
          <div className="md:col-span-1">
            <Card className="p-6 border-slate-200 bg-white shadow-card space-y-5">
              <h3 className="font-heading text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
                Order Summary
              </h3>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Product Subtotal</span>
                  <span>{formatCurrency(basePrice)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Coupon Discount</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Taxes (GST Included)</span>
                  <span>₹0.00</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-between items-baseline">
                <span className="text-sm font-bold text-slate-900">Total Amount</span>
                <span className="font-heading text-2xl font-extrabold text-brand-600">
                  {formatCurrency(finalPrice)}
                </span>
              </div>

              <Button
                onClick={handleCompletePayment}
                variant="glow"
                size="lg"
                isLoading={isCheckingOut}
                className="w-full font-bold"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Pay {formatCurrency(finalPrice)} & Enroll
              </Button>

              <div className="text-[11px] text-slate-400 text-center space-y-1">
                <p>Instant access unlocked immediately upon payment.</p>
                <p>7-Day Money-Back Guarantee included.</p>
              </div>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
