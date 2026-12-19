"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { Tag, Plus, CheckCircle2, Clock, IndianRupee, Percent } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface AdminCoupon {
  id: string;
  code: string;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  minOrderAmount: number;
  maxDiscountCap: number | null;
  currentUsageCount: number;
  validUntil: string;
  isActive: boolean;
}

export default function AdminCouponsPage() {
  const { toast } = useToast();
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // New Coupon Form
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED">("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState(20);
  const [minOrderAmount, setMinOrderAmount] = useState(0);
  const [validDays, setValidDays] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchCoupons = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/v1/admin/coupons");
      const data = await res.json();
      if (data.success) {
        setCoupons(data.data);
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to fetch coupons" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/v1/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          discountType,
          discountValue,
          minOrderAmount,
          validDays,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast({
          type: "success",
          title: "Coupon Created! 🎟️",
          message: `Promo code ${code.toUpperCase()} is now live.`,
        });
        setShowCreateModal(false);
        setCode("");
        fetchCoupons();
      } else {
        toast({ type: "error", title: "Error", message: data.error?.message });
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to create coupon" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Promotional Coupons & Campaigns
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Configure seasonal discounts, corporate partner promo codes, and usage caps.
            </p>
          </div>

          <Button
            onClick={() => setShowCreateModal(true)}
            variant="glow"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Promo Coupon
          </Button>
        </div>

        {/* Create Modal */}
        {showCreateModal && (
          <Card className="p-6 border-brand-300 bg-brand-50/30 space-y-4 animate-in fade-in-50">
            <h3 className="font-heading text-sm font-bold text-slate-900">New Promotional Campaign</h3>
            <form onSubmit={handleCreateCoupon} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Coupon Code *</label>
                <input
                  type="text"
                  placeholder="e.g. FLASH50"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold uppercase bg-white"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Discount Type</label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="PERCENTAGE">Percentage (%)</option>
                  <option value="FIXED">Fixed Amount (₹)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Discount Value *</label>
                <input
                  type="number"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-bold"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Validity (Days)</label>
                <input
                  type="number"
                  value={validDays}
                  onChange={(e) => setValidDays(parseInt(e.target.value) || 30)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div className="sm:col-span-2 md:col-span-4 flex justify-end gap-2 pt-2">
                <Button onClick={() => setShowCreateModal(false)} type="button" variant="outline" size="sm">
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
                  Activate Coupon
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Coupons Table */}
        <Card className="p-0 overflow-hidden border-slate-200 bg-white shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5 px-5">Code</th>
                  <th className="p-3.5">Benefit</th>
                  <th className="p-3.5">Min Spend</th>
                  <th className="p-3.5">Redemptions</th>
                  <th className="p-3.5">Valid Until</th>
                  <th className="p-3.5 text-right px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Loading coupon registry...
                    </td>
                  </tr>
                ) : coupons.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      No active coupons configured.
                    </td>
                  </tr>
                ) : (
                  coupons.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 px-5 font-mono font-bold text-brand-700 text-sm">{c.code}</td>
                      <td className="p-3.5 font-bold text-slate-900">
                        {c.discountType === "PERCENTAGE" ? `${c.discountValue}% OFF` : `₹${c.discountValue} FLAT OFF`}
                      </td>
                      <td className="p-3.5 text-slate-600">{formatCurrency(c.minOrderAmount)}</td>
                      <td className="p-3.5 font-semibold text-slate-800">{c.currentUsageCount} Used</td>
                      <td className="p-3.5 text-slate-500">{new Date(c.validUntil).toLocaleDateString()}</td>
                      <td className="p-3.5 text-right px-5">
                        <Badge variant={c.isActive ? "success" : "neutral"} size="sm">
                          {c.isActive ? "ACTIVE" : "INACTIVE"}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
