/**
 * NextGen Testing Academy (NGTA) Centralized Brand System
 * Governs platform identity, typography, colors, and dynamic theme parameters.
 */

export interface BrandConfig {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  logo: {
    icon: string;
    text: string;
    darkIcon: string;
  };
  contact: {
    email: string;
    phone: string;
    address: string;
  };
  accreditation: {
    directorName: string;
    directorTitle: string;
    organization: string;
    credentialPrefix: string;
  };
  colors: {
    primary: string; // Electric Indigo
    secondary: string; // Cyan
    accent: string; // Orange
    success: string; // Emerald
    background: string; // Slate 50
    textPrimary: string; // Slate 900
    textMuted: string; // Slate 600
  };
}

export const brandConfig: BrandConfig = {
  name: "NextGen Testing Academy",
  shortName: "NGTA LMS",
  tagline: "The Premier SDET & Quality Engineering Learning Platform",
  description:
    "Master enterprise test automation, Selenium, Playwright, Cypress, JMeter, and Generative AI for QA with production-grade framework architectures.",
  logo: {
    icon: "GraduationCap",
    text: "NGTA LMS",
    darkIcon: "GraduationCap",
  },
  contact: {
    email: "support@nextgentestingacademy.com",
    phone: "+91 98765 43210",
    address: "Bangalore, Karnataka, India",
  },
  accreditation: {
    directorName: "Vikram Sharma",
    directorTitle: "Academy Director & Principal SDET Architect",
    organization: "NextGen Testing Academy",
    credentialPrefix: "NGTA",
  },
  colors: {
    primary: "#4F46E5",
    secondary: "#06B6D4",
    accent: "#F97316",
    success: "#10B981",
    background: "#F8FAFC",
    textPrimary: "#0F172A",
    textMuted: "#64748B",
  },
};

export default brandConfig;
