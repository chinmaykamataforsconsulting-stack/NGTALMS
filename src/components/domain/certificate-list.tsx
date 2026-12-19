"use client";
import { CertificateCard, type CertificateCardProps } from "@/components/domain/certificate-card";

export const CertificateList: React.FC<{ certificates: CertificateCardProps[] }> = ({ certificates }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
    {certificates.map((c) => (
      <CertificateCard key={c.certificateNumber} {...c} />
    ))}
  </div>
);
