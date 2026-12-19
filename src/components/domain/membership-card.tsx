import React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Zap } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export interface MembershipCardProps {
  id: string;
  name: string;
  tier: string;
  monthlyPrice: number;
  annualPrice: number;
  features: string[];
  isPopular?: boolean;
  isAnnual?: boolean;
}

export const MembershipCard: React.FC<MembershipCardProps> = ({
  id,
  name,
  tier,
  monthlyPrice,
  annualPrice,
  features,
  isPopular = false,
  isAnnual = false,
}) => {
  const displayPrice = isAnnual ? annualPrice / 12 : monthlyPrice;

  return (
    <Card
      className={`p-8 text-left relative flex flex-col justify-between space-y-6 ${
        isPopular
          ? "border-2 border-brand-600 shadow-glow bg-white ring-1 ring-brand-500/20"
          : "border-surface-border bg-white shadow-card"
      }`}
    >
      {isPopular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <Badge variant="brand" size="md" className="font-bold shadow-subtle">
            MOST POPULAR • BEST VALUE
          </Badge>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 block mb-1">
            {tier} TIER
          </span>
          <h3 className="font-heading text-xl font-bold text-slate-900">{name}</h3>
        </div>

        <div className="flex items-baseline gap-1">
          <span className="font-heading text-3xl font-black text-slate-900">
            {formatCurrency(displayPrice)}
          </span>
          <span className="text-xs text-slate-500 font-semibold">/month</span>
          {isAnnual && <span className="text-[10px] text-emerald-600 font-bold block ml-2">Billed annually</span>}
        </div>

        <ul className="space-y-3 pt-4 border-t border-slate-100 text-xs text-slate-700">
          {features.map((feature, i) => (
            <li key={i} className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="pt-4 border-t border-slate-100">
        <Link href={`/checkout/membership/${id}`}>
          <Button
            variant={isPopular ? "glow" : "primary"}
            size="lg"
            className="w-full font-bold"
            leftIcon={isPopular ? <Zap className="w-4 h-4" /> : undefined}
          >
            {monthlyPrice === 0 ? "Get Started Free" : "Join VIP All-Access"}
          </Button>
        </Link>
      </div>
    </Card>
  );
};
