import React from "react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Search, Filter } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: true,
      transactions: true,
    },
  });

  return (
    <AdminLayout>
      <div className="space-y-6 text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Orders & Transaction Ledger
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Audit all customer purchases, discount redemptions, and payment gateway settlement statuses.
            </p>
          </div>
          <Button variant="outline" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />}>
            Export to CSV
          </Button>
        </div>

        <Card className="p-0 overflow-hidden border-slate-200 bg-white shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5 px-5">Order #</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Product</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Coupon</th>
                  <th className="p-3.5">Total Paid</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right px-5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-slate-400">
                      No order records found.
                    </td>
                  </tr>
                ) : (
                  orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 px-5 font-mono font-bold text-slate-900">{ord.orderNumber}</td>
                      <td className="p-3.5">
                        <div className="font-medium text-slate-900">{ord.user?.fullName}</div>
                        <div className="text-[11px] text-slate-400">{ord.user?.email}</div>
                      </td>
                      <td className="p-3.5 text-slate-700 max-w-xs truncate">{ord.productTitle}</td>
                      <td className="p-3.5">
                        <Badge variant="neutral" size="sm">
                          {ord.productType}
                        </Badge>
                      </td>
                      <td className="p-3.5">
                        {ord.couponCode ? (
                          <Badge variant="brand" size="sm">
                            {ord.couponCode}
                          </Badge>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="p-3.5 font-bold text-slate-900">{formatCurrency(ord.totalAmount)}</td>
                      <td className="p-3.5">
                        <Badge variant="success" size="sm">
                          {ord.status}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-right px-5">
                        <Button variant="ghost" size="sm" className="text-xs text-slate-500">
                          View Receipt
                        </Button>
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
