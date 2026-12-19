"use client";
import React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Award, ExternalLink, Download, ShieldCheck } from "lucide-react";

import { DownloadCertificateButton } from "@/components/domain/download-certificate-button";

export interface CertificateCardProps {
  certificateNumber: string;
  courseTitle: string;
  issuedAt: string | Date;
  qrVerificationUrl: string;
  recipientName: string;
  isRevoked?: boolean;
}

export const CertificateCard: React.FC<CertificateCardProps> = ({
  certificateNumber,
  courseTitle,
  issuedAt,
  qrVerificationUrl,
  recipientName,
  isRevoked = false,
}) => {
  const formattedDate = new Date(issuedAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <Card hoverable className="p-6 border-surface-border bg-white text-left flex flex-col justify-between space-y-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div className="p-3 rounded-xl bg-brand-50 text-brand-600 border border-brand-100 shadow-subtle">
            <Award className="w-6 h-6" />
          </div>
          <Badge variant={isRevoked ? "danger" : "success"} size="sm">
            {isRevoked ? "Revoked" : "Officially Verified"}
          </Badge>
        </div>

        <div className="space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 font-bold">
            {certificateNumber}
          </span>
          <h3 className="font-heading text-base font-bold text-slate-900 line-clamp-2">
            {courseTitle}
          </h3>
          <p className="text-xs text-slate-500">
            Conferred to <span className="font-bold text-slate-700">{recipientName}</span> on {formattedDate}
          </p>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
        <Link href={`/app/certificates/${certificateNumber}`} className="flex-1">
          <Button variant="outline" size="sm" className="w-full" rightIcon={<ExternalLink className="w-3.5 h-3.5" />}>
            Verify
          </Button>
        </Link>
        <div className="flex-1">
          <DownloadCertificateButton
            certificateNumber={certificateNumber}
            variant="primary"
            size="sm"
            className="w-full"
            label="PDF"
          />
        </div>
      </div>
    </Card>
  );
};
