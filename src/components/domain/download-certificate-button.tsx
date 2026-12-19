"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";

export interface DownloadCertificateButtonProps {
  certificateNumber: string;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
  isPublic?: boolean;
  label?: string;
}

export const DownloadCertificateButton: React.FC<DownloadCertificateButtonProps> = ({
  certificateNumber,
  variant = "primary",
  size = "md",
  className,
  isPublic = false,
  label = "Download PDF Certificate",
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const handleDownload = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (isDownloading) return;

    try {
      setIsDownloading(true);
      const url = `/api/v1/certificates/${encodeURIComponent(certificateNumber)}/download${
        isPublic ? "?public=true" : ""
      }`;

      const res = await fetch(url);

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const errorMessage =
          errorData.message ||
          errorData.error?.message ||
          `Failed to download certificate (HTTP ${res.status})`;

        toast({
          type: "error",
          title: "Download Failed",
          message: errorMessage,
        });
        return;
      }

      // Verify content type is application/pdf
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/pdf")) {
        const text = await res.text();
        let message = "Received non-PDF response from server";
        try {
          const parsed = JSON.parse(text);
          if (parsed.message || parsed.error?.message) {
            message = parsed.message || parsed.error?.message;
          }
        } catch {}
        toast({
          type: "error",
          title: "Download Failed",
          message,
        });
        return;
      }

      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `Certificate-${certificateNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(link);

      toast({
        type: "success",
        title: "Certificate Downloaded",
        message: `Certificate ${certificateNumber} downloaded successfully.`,
      });
    } catch (err: any) {
      toast({
        type: "error",
        title: "Download Error",
        message: err?.message || "An unexpected error occurred while downloading.",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      disabled={isDownloading}
      onClick={handleDownload}
      leftIcon={
        isDownloading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Download className="w-4 h-4" />
        )
      }
    >
      {isDownloading ? "Generating PDF..." : label}
    </Button>
  );
};
