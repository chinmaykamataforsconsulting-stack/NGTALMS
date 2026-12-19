import React from "react";
import Link from "next/link";
import { GraduationCap, ShieldCheck, Award, HeartHandshake } from "lucide-react";

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-surface-border bg-white text-slate-600">
      {/* Top Value Strip */}
      <div className="border-b border-surface-border bg-slate-50/70 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-left">
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-brand-600 shrink-0" />
            <div>
              <h5 className="text-xs font-bold text-slate-900">Industry-Accredited</h5>
              <p className="text-[11px] text-slate-500">Verified SDET Credentials</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
            <div>
              <h5 className="text-xs font-bold text-slate-900">7-Day Guarantee</h5>
              <p className="text-[11px] text-slate-500">100% Risk-Free Enrollment</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <HeartHandshake className="w-6 h-6 text-cyanAccent-600 shrink-0" />
            <div>
              <h5 className="text-xs font-bold text-slate-900">1-on-1 Mentorship</h5>
              <p className="text-[11px] text-slate-500">Live Code Reviews & Guidance</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <GraduationCap className="w-6 h-6 text-amber-600 shrink-0" />
            <div>
              <h5 className="text-xs font-bold text-slate-900">10,000+ Alumni</h5>
              <p className="text-[11px] text-slate-500">Placed in Top Tech Enterprises</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main 5-Column Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-5 gap-8 text-left">
        {/* Col 1: Brand */}
        <div className="md:col-span-2 space-y-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-brand-700 to-cyanAccent-500 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="font-heading text-lg font-extrabold text-slate-900">
              NextGen <span className="text-brand-600">Testing Academy</span>
            </span>
          </Link>
          <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
            The premier learning platform and career accelerator for software test automation engineers, SDETs, and QA leaders. Master Selenium, Playwright, Cypress, JMeter, and Generative AI for Quality Engineering.
          </p>
          <p className="text-[11px] text-slate-400">
            © {new Date().getFullYear()} NextGen Testing Academy LMS. All rights reserved.
          </p>
        </div>

        {/* Col 2: Courses */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Masterclasses</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/courses" className="hover:text-brand-600">Selenium with Java (AI)</Link>
            </li>
            <li>
              <Link href="/courses" className="hover:text-brand-600">Playwright with TypeScript</Link>
            </li>
            <li>
              <Link href="/courses" className="hover:text-brand-600">Cypress with JavaScript</Link>
            </li>
            <li>
              <Link href="/courses" className="hover:text-brand-600">API Testing & RestAssured</Link>
            </li>
            <li>
              <Link href="/courses" className="hover:text-brand-600">Performance with JMeter</Link>
            </li>
            <li>
              <Link href="/courses" className="hover:text-brand-600">GenAI for QA Automation</Link>
            </li>
          </ul>
        </div>

        {/* Col 3: Programs */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Programs</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/workshops" className="hover:text-brand-600">Live SDET Workshops</Link>
            </li>
            <li>
              <Link href="/memberships" className="hover:text-brand-600">VIP Pro All-Access</Link>
            </li>
            <li>
              <Link href="/consultations" className="hover:text-brand-600">1-on-1 Mentorship</Link>
            </li>
            <li>
              <Link href="/auth/register" className="hover:text-brand-600">30-Day Testing Challenge</Link>
            </li>
          </ul>
        </div>

        {/* Col 4: Trust & Verification */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Accreditation</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/verify-certificate/demo" className="hover:text-brand-600">Verify Certificate</Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-brand-600">About NextGen</Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-brand-600">Student FAQs</Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-brand-600">Help & Support</Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
};
