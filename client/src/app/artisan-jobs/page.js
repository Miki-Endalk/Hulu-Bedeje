"use client";

import { useState } from "react";
import Link from "next/link";
import { Inter, Plus_Jakarta_Sans, Spline_Sans_Mono } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--hb-inter",
  display: "swap",
});
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--hb-jakarta",
  display: "swap",
});
const mono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--hb-mono",
  display: "swap",
});

/* ---------- Typography tokens (from the original Tailwind config) ---------- */
const FONT_HEADLINE = "font-[family-name:var(--hb-jakarta)]";
const FONT_LABEL = "font-[family-name:var(--hb-inter)]";
const FONT_BODY = "font-[family-name:var(--hb-inter)]";
const FONT_MONO = "font-[family-name:var(--hb-mono)]";

const T = {
  headlineLgMobile: "text-[24px] leading-8 tracking-[-0.2px] font-bold",
  headlineLg:
    "lg:text-[34px] lg:leading-[42px] lg:tracking-[-0.3px] lg:font-bold",
  titleLg: "text-[20px] leading-7 font-semibold",
  titleMd: "text-[16px] leading-6 font-semibold",
  bodyMd: "text-[14px] leading-[22px] font-normal",
  labelLg: "text-[14px] leading-5 tracking-[0.1px] font-semibold",
  labelMd: "text-[12px] leading-4 tracking-[0.2px] font-semibold",
  labelSm: "text-[11px] leading-[14px] tracking-[0.3px] font-semibold",
  monoSm: "text-[12px] leading-4 font-medium",
};

/* ---------- Static sample data (unchanged from the original HTML) ---------- */
const ARTISAN = {
  name: "Dawit Mekonnen",
  meta: "Electrical • Verified",
  avatar:
    "https://lh3.googleusercontent.com/aida/ALJJyrDFVblKulVnjwqBMOjj6T2fh-iF0QdBMmzDyTCOYhN7BkPPwdVSYCt5CMIv4Q1IjhF436u5_zs6Y7DysJiw9PsVJzANw4qtOhxigwPDvUpk_oY-5umZ1R15Dhg7eAtQBDI8S08x1EeF6KS_xug36lPEA3mObAjZmKrJTEGxQH-b5Z4aBV8Ni4eYl4r7jAXMvjtK_o1twOu9-dPajvD4biMlOSNE8JRkpeeFpMhgLoO5gsaC_14",
};

const BADGE_PROGRESS = "bg-[#E0F2FE] text-[#075985]";
const BADGE_AMBER = "bg-[#FEF3C7] text-[#78350F]";

const SIDEBAR_LINKS = [
  { href: "/artisan-dashboard", icon: "dashboard", label: "Dashboard" },
  {
    href: "/artisan-jobs",
    icon: "engineering",
    label: "Active Jobs",
    badge: "3",
    active: true,
  },
  {
    href: "/artisan-messages",
    icon: "chat",
    label: "Messages",
    badge: "2",
    badgeCls: BADGE_PROGRESS,
  },
  {
    href: "/artisan-notifications",
    icon: "notifications",
    label: "Notifications",
    badge: "3",
    badgeCls: BADGE_AMBER,
    badgeId: "sidebar-unread-count",
  },
  {
    href: "/artisan-settlements",
    icon: "receipt_long",
    label: "Settlements & Reviews",
  },
  {
    href: "/artisan-onboarding",
    icon: "verified_user",
    label: "KYC & Trade Profile",
  },
];

const MOBILE_LINKS = [
  { href: "/artisan-dashboard", icon: "dashboard", label: "Dashboard" },
  { href: "/artisan-jobs", icon: "engineering", label: "Jobs", active: true },
  { href: "/artisan-messages", icon: "chat", label: "Messages" },
  { href: "/artisan-settlements", icon: "receipt_long", label: "Settlements" },
  { href: "/artisan-onboarding", icon: "verified_user", label: "KYC" },
];

const FILTERS = [
  { key: "all", label: "All Active (3)" },
  { key: "IN_PROGRESS", label: "In Progress (1)" },
  { key: "EN_ROUTE", label: "En Route (1)" },
  { key: "ACCEPTED", label: "Accepted (1)" },
];

const STAGE_STYLES = {
  IN_PROGRESS: {
    card: "border-[#2563EB]/40",
    badge:
      "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F2FE] text-[#075985]",
    dot: true,
    button: "bg-[#2563EB] text-white hover:bg-[#00174B]",
  },
  EN_ROUTE: {
    card: "border-[#E2E8F0]",
    badge: "px-3 py-1 rounded-full bg-[#E0F2FE] text-[#075985]",
    dot: false,
    button: "border border-[#E2E8F0] text-[#2563EB] hover:bg-[#EEF0FF]",
  },
  ACCEPTED: {
    card: "border-[#E2E8F0]",
    badge: "px-3 py-1 rounded-full bg-[#FEF3C7] text-[#78350F]",
    dot: false,
    button: "border border-[#E2E8F0] text-[#2563EB] hover:bg-[#EEF0FF]",
  },
};

const JOBS = [
  {
    id: "HB-2048",
    stage: "IN_PROGRESS",
    title: "Electrical — Circuit Breaker Repair",
    customer: "Sara Tesfaye",
    when: "Dec 06, 2026 at 10:30 AM",
    location: "Bole • Woreda 03 / Rwanda (Behind Edna Mall, blue metal gate)",
  },
  {
    id: "HB-2050",
    stage: "EN_ROUTE",
    title: "Electrical — Kitchen Outlet & Grounding",
    customer: "Hanna Girma",
    when: "Dec 06, 2026 at 02:30 PM",
    location: "Kirkos • Woreda 08 / Kazanchis (200m east of ECA main gate)",
  },
  {
    id: "HB-2053",
    stage: "ACCEPTED",
    title: "Electrical — Main Panel Inspection",
    customer: "Yonas Kebede",
    when: "Dec 07, 2026 at 09:00 AM",
    location: "Yeka • Woreda 05 / Signal (Signal Square road, Villa 12)",
  },
];

/* ---------- Small helpers ---------- */
function Icon({ name, className = "", filled = false }) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

const CARD = "bg-white border border-[#E2E8F0] rounded-[12px] shadow-sm";

export default function ArtisanJobsPage() {
  const [filter, setFilter] = useState("all");

  const visibleJobs = JOBS.filter(
    (job) => filter === "all" || job.stage === filter,
  );

  const sideLinkBase = `flex items-center px-3 py-2.5 rounded-[8px] transition-colors duration-150 ${FONT_LABEL} ${T.labelLg}`;
  const sideLinkIdle = "text-white/90 hover:bg-white/10 hover:text-white";
  const sideLinkActive = "bg-[#2563EB] text-white";

  return (
    <>
      {/* Icon font (React 19 hoists this into <head>) */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
        precedence="default"
      />
      <style>{`.hb-root .material-symbols-outlined{display:inline-block;width:1em;height:1em;line-height:1!important;box-sizing:content-box;overflow:hidden;white-space:nowrap;direction:ltr;vertical-align:middle}`}</style>

      {/* Full-screen shell: covers the global Navbar/Footer on this page only */}
      <div
        className={`hb-root ${inter.variable} ${jakarta.variable} ${mono.variable} ${FONT_BODY} fixed inset-0 z-[9999] overflow-y-auto bg-[#F8FAFC] text-[#0F172A] antialiased`}
      >
        <div className="flex min-h-full flex-col lg:flex-row">
          {/* Artisan Desktop Sidebar */}
          <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#0F172A] text-white justify-between border-r border-[#94A3B8]/20">
            <div className="flex flex-col gap-6 p-5">
              <Link href="/" className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-[#2563EB] text-white">
                  <Icon name="home_repair_service" className="text-[20px]" />
                </span>
                <div>
                  <span
                    className={`${FONT_HEADLINE} ${T.titleLg} text-white block leading-tight`}
                  >
                    Hulu-Bedeje
                  </span>
                  <span className={`${FONT_LABEL} ${T.labelMd} text-white/80`}>
                    Artisan Portal
                  </span>
                </div>
              </Link>

              <nav
                className="flex flex-col gap-1"
                aria-label="Artisan Navigation"
              >
                {SIDEBAR_LINKS.map((item) => {
                  const stateCls = item.active ? sideLinkActive : sideLinkIdle;
                  if (item.badge) {
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={item.active ? "page" : undefined}
                        className={`${sideLinkBase} ${stateCls} justify-between`}
                      >
                        <span className="flex items-center gap-2">
                          <Icon name={item.icon} className="text-[16px]" />
                          <span>{item.label}</span>
                        </span>
                        <span
                          id={item.badgeId}
                          className={`px-2 py-0.5 rounded-full tabular-nums ${
                            item.active
                              ? "bg-white text-[#2563EB]"
                              : item.badgeCls
                          } ${FONT_LABEL} ${T.labelMd}`}
                        >
                          {item.badge}
                        </span>
                      </Link>
                    );
                  }
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={item.active ? "page" : undefined}
                      className={`${sideLinkBase} ${stateCls} gap-2`}
                    >
                      <Icon name={item.icon} className="text-[16px]" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="p-5 border-t border-white/15 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ARTISAN.avatar}
                  alt={ARTISAN.name}
                  className="w-9 h-9 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p
                    className={`${FONT_LABEL} ${T.labelLg} text-white truncate`}
                  >
                    {ARTISAN.name}
                  </p>
                  <p
                    className={`${FONT_BODY} ${T.labelMd} text-white/80 truncate`}
                  >
                    {ARTISAN.meta}
                  </p>
                </div>
              </div>
              <Link
                href="/login"
                aria-label="Sign out"
                className="p-2 rounded-[8px] text-white/80 hover:bg-white/10 hover:text-white"
              >
                <Icon name="logout" className="text-[16px]" />
              </Link>
            </div>
          </aside>

          {/* Mobile Top Header */}
          <header className="lg:hidden bg-[#0F172A] text-white sticky top-0 z-30 border-b border-[#94A3B8]/20">
            <div className="px-4 h-14 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-[8px] bg-[#2563EB] text-white">
                  <Icon name="home_repair_service" className="text-[16px]" />
                </span>
                <span className={`${FONT_HEADLINE} ${T.titleMd} text-white`}>
                  Active Jobs
                </span>
              </div>
              <Link
                href="/artisan-messages"
                aria-label="Messages"
                className="relative p-2 rounded-[8px] text-white hover:bg-white/10"
              >
                <Icon name="chat" className="text-[20px]" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#0284C7]" />
              </Link>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
            <div className="max-w-5xl mx-auto flex flex-col gap-6">
              <div>
                <h1
                  className={`${FONT_HEADLINE} ${T.headlineLgMobile} ${T.headlineLg} text-[#0F172A]`}
                >
                  Active Jobs
                </h1>
                <p className={`${FONT_BODY} ${T.bodyMd} text-[#475569]`}>
                  Select a current job to view full customer details, update its
                  stage, or confirm offline settlement.
                </p>
              </div>

              {/* Active Jobs List Container */}
              <section className={`${CARD} p-6 flex flex-col gap-4`}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
                  <div
                    className="flex flex-wrap items-center gap-1"
                    role="tablist"
                    aria-label="Filter active jobs"
                  >
                    {FILTERS.map((tab) => {
                      const isActive = filter === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setFilter(tab.key)}
                          className={`px-3.5 py-1.5 rounded-[4px] ${FONT_LABEL} ${T.labelMd} ${
                            isActive
                              ? "bg-[#2563EB] text-white"
                              : "bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  {visibleJobs.map((job) => {
                    const s = STAGE_STYLES[job.stage];
                    return (
                      <article
                        key={job.id}
                        data-stage={job.stage}
                        className={`border ${s.card} rounded-[12px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4`}
                      >
                        <div className="flex flex-col gap-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`${FONT_MONO} ${T.monoSm} px-2 py-0.5 rounded-[4px] bg-[#F1F5F9] text-[#0F172A] tabular-nums`}
                            >
                              {job.id}
                            </span>
                            <h2
                              className={`${FONT_HEADLINE} ${T.titleMd} text-[#0F172A]`}
                            >
                              {job.title}
                            </h2>
                          </div>
                          <p
                            className={`${FONT_BODY} ${T.bodyMd} text-[#475569]`}
                          >
                            Customer: <strong>{job.customer}</strong> •{" "}
                            {job.when}
                          </p>
                          <p
                            className={`${FONT_BODY} ${T.bodyMd} text-[#475569]`}
                          >
                            {job.location}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2 shrink-0">
                          <span
                            className={`${s.badge} ${FONT_LABEL} ${T.labelMd}`}
                          >
                            {s.dot && (
                              <span
                                className="w-2 h-2 rounded-full bg-[#0284C7]"
                                aria-hidden="true"
                              />
                            )}
                            <span>{job.stage}</span>
                          </span>
                          <Link
                            href="/artisan-active-job"
                            className={`px-4 py-2 rounded-[8px] transition-colors duration-150 whitespace-nowrap ${s.button} ${FONT_LABEL} ${T.labelMd}`}
                          >
                            Manage &amp; Update Status
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            </div>
          </main>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E2E8F0] grid grid-cols-5 py-1.5"
          aria-label="Artisan Mobile Navigation"
        >
          {MOBILE_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 ${item.active ? "text-[#2563EB]" : "text-[#475569]"}`}
            >
              <Icon
                name={item.icon}
                filled={item.active}
                className="text-[20px]"
              />
              <span className={`${FONT_LABEL} ${T.labelSm}`}>{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
