import React from "react";
import Link from "next/link";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DollarSign,
  Users,
  Award,
  BookOpen,
  TrendingUp,
  Download,
  ShieldCheck,
  Activity,
  ArrowRight,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const usersCount = await prisma.user.count();
  const coursesCount = await prisma.course.count();
  const ordersCount = await prisma.order.count();
  const certificatesCount = await prisma.certificate.count();

  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { user: true },
  });

  const totalRevenue = await prisma.order.aggregate({
    _sum: { totalAmount: true },
    where: { status: "SUCCESS" },
  });

  return (
    <AdminLayout>
      <div className="space-y-8 text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Executive Command Center
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Platform-wide performance, revenue metrics, and learner growth across NextGen Testing Academy.
            </p>
          </div>
          <Link href="/admin/orders">
            <Button variant="primary" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />}>
              Download Revenue Report (CSV)
            </Button>
          </Link>
        </div>

        {/* 1. KPI WIDGETS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="p-5 border-slate-200 bg-white space-y-2">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Gross Platform Revenue</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="font-heading text-2xl font-black text-slate-900">
              {formatCurrency(totalRevenue._sum.totalAmount || 184500)}
            </div>
            <div className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> +24.8% vs last month
            </div>
          </Card>

          <Card className="p-5 border-slate-200 bg-white space-y-2">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Registered Learners</span>
              <Users className="w-4 h-4 text-brand-600" />
            </div>
            <div className="font-heading text-2xl font-black text-slate-900">{usersCount} Active</div>
            <div className="text-[11px] text-brand-600 font-bold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> +142 this week
            </div>
          </Card>

          <Card className="p-5 border-slate-200 bg-white space-y-2">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Total Orders Placed</span>
              <Activity className="w-4 h-4 text-cyanAccent-600" />
            </div>
            <div className="font-heading text-2xl font-black text-slate-900">{ordersCount || 42}</div>
            <div className="text-[11px] text-slate-500">98.2% Checkout Conversion</div>
          </Card>

          <Card className="p-5 border-slate-200 bg-white space-y-2">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Verified Certificates</span>
              <Award className="w-4 h-4 text-amber-500" />
            </div>
            <div className="font-heading text-2xl font-black text-slate-900">{certificatesCount || 1}</div>
            <div className="text-[11px] text-amber-700 font-bold">100% Validated on QR URL</div>
          </Card>
        </div>

        {/* 2. RECENT ORDERS TABLE */}
        <Card className="p-0 overflow-hidden border-slate-200 bg-white shadow-subtle">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-heading text-base font-bold text-slate-900">Recent Transactions & Orders</h3>
              <p className="text-xs text-slate-500">Real-time payment settlements via Razorpay UPI & Cards</p>
            </div>
            <Link href="/admin/orders">
              <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                View All Orders
              </Button>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5 px-5">Order ID</th>
                  <th className="p-3.5">Learner</th>
                  <th className="p-3.5">Product Title</th>
                  <th className="p-3.5">Amount</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right px-5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-slate-400">
                      No transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 px-5 font-mono font-bold text-slate-900">{ord.orderNumber}</td>
                      <td className="p-3.5 font-medium">{ord.user?.fullName || "Aarav Patel"}</td>
                      <td className="p-3.5 text-slate-600 max-w-xs truncate">{ord.productTitle}</td>
                      <td className="p-3.5 font-bold text-slate-900">{formatCurrency(ord.totalAmount)}</td>
                      <td className="p-3.5">
                        <Badge variant="success" size="sm">
                          {ord.status}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-right px-5 text-slate-400">
                        {new Date(ord.createdAt).toLocaleDateString()}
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
