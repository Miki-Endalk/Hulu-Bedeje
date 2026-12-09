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
  headlineMd: "text-[24px] leading-8 tracking-[-0.15px] font-semibold",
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

const STAGE_ORDER = ["ACCEPTED", "ARRIVED", "IN_PROGRESS", "COMPLETED"];

const STAGE_CONFIG = {
  ACCEPTED: {
    heading: "Accepted — Ready to Travel",
    subtext: 'Tap "Mark En Route" when you leave for Bole, Woreda 03.',
    btn: "Mark En Route",
    next: "EN_ROUTE",
    showTimer: false,
    showSettlement: false,
  },
  EN_ROUTE: {
    heading: "En Route to Customer Address",
    subtext: 'Tap "Mark Arrived" when you reach the landmark.',
    btn: "Mark Arrived",
    next: "ARRIVED",
    showTimer: false,
    showSettlement: false,
  },
  ARRIVED: {
    heading: "Arrived at Location",
    subtext: "Starting work begins the billable hourly timer.",
    btn: "Start Work",
    next: "IN_PROGRESS",
    showTimer: false,
    showSettlement: false,
  },
  IN_PROGRESS: {
    heading: "Work in Progress — Billable Timer Running",
    subtext:
      'Tap "Complete Job" once the repair is tested and ready for offline settlement.',
    btn: "Complete Job",
    next: "COMPLETED",
    showTimer: true,
    showSettlement: false,
  },
  COMPLETED: {
    heading: "Job Completed — Ready for Offline Settlement",
    subtext:
      "Collect 660.00 ETB via Cash, Telebirr, or CBE transfer and confirm receipt below.",
    btn: "Completed",
    next: "COMPLETED",
    showTimer: true,
    showSettlement: true,
  },
};

const PAY_METHODS = ["Cash", "Telebirr Transfer", "CBE Transfer"];

const SETTLE_MSG_DEFAULT =
  "Confirming marks this booking SETTLED and records 60.00 ETB in your ledger.";
const SETTLE_MSG_DONE =
  "Payment confirmed! Booking is now SETTLED and 60.00 ETB was added to your platform dues.";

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

export default function ArtisanActiveJobPage() {
  const [stage, setStage] = useState("IN_PROGRESS");
  const [settled, setSettled] = useState(false);
  const [payMethod, setPayMethod] = useState("Cash");

  const cfg = STAGE_CONFIG[stage];

  const changeStage = (next) => {
    setStage(next);
    setSettled(false);
  };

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
              <Link
                href="/artisan-jobs"
                className={`flex items-center gap-1.5 text-white ${FONT_LABEL} ${T.labelLg}`}
              >
                <Icon name="arrow_back" className="text-[16px]" />
                <span>Active Jobs</span>
              </Link>
              <span className={`${FONT_MONO} ${T.monoSm} text-white`}>
                HB-2048
              </span>
              <Link
                href="/artisan-messages?customer=sara"
                aria-label="Message customer"
                className="p-2 rounded-[8px] text-white"
              >
                <Icon name="chat" className="text-[20px]" />
              </Link>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
            <div className="max-w-5xl mx-auto flex flex-col gap-6">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`${FONT_MONO} ${T.monoSm} px-2.5 py-1 rounded-[8px] bg-[#F1F5F9] text-[#0F172A] tabular-nums`}
                  >
                    HB-2048
                  </span>
                  <h1
                    className={`${FONT_HEADLINE} ${T.headlineLgMobile} lg:font-semibold lg:tracking-[-0.15px] text-[#0F172A]`}
                  >
                    Electrical — Circuit Breaker Repair
                  </h1>
                  <span
                    id="job-status-pill"
                    className={`px-3 py-1 rounded-full ${FONT_LABEL} ${T.labelMd} ${
                      settled
                        ? "bg-[#DCFCE7] text-[#14532D]"
                        : "bg-[#E0F2FE] text-[#075985]"
                    }`}
                  >
                    {settled ? "SETTLED" : stage}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`${FONT_LABEL} ${T.labelMd} text-[#475569]`}>
                    Stage Preview:
                  </span>
                  {STAGE_ORDER.map((s) => {
                    const isActive = stage === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => changeStage(s)}
                        className={`px-2 py-1 rounded-[8px] ${FONT_LABEL} ${T.labelMd} ${
                          isActive
                            ? "bg-[#2563EB] text-white"
                            : "border border-[#E2E8F0] bg-white text-[#475569]"
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sequential Status Action Card */}
              <section
                className={`bg-white border border-[#2563EB]/40 rounded-[12px] p-6 shadow-sm flex flex-col gap-4`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className={`${FONT_LABEL} ${T.labelMd} text-[#475569]`}>
                      Current Job Stage
                    </p>
                    <h2
                      id="stage-heading"
                      className={`${FONT_HEADLINE} ${T.titleLg} text-[#0F172A]`}
                    >
                      {cfg.heading}
                    </h2>
                    <p
                      id="stage-subtext"
                      className={`${FONT_BODY} ${T.bodyMd} text-[#475569] mt-0.5`}
                    >
                      {cfg.subtext}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    {cfg.showTimer && (
                      <div
                        id="timer-box"
                        className="px-4 py-2 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0] text-center"
                      >
                        <span
                          className={`${FONT_LABEL} ${T.labelSm} text-[#475569] block`}
                        >
                          Elapsed Time
                        </span>
                        <span
                          id="work-timer"
                          className={`${FONT_MONO} ${T.titleLg} text-[#0F172A] tabular-nums`}
                        >
                          01:30:00
                        </span>
                      </div>
                    )}
                    {stage !== "COMPLETED" && (
                      <button
                        type="button"
                        id="primary-stage-btn"
                        onClick={() => changeStage(cfg.next)}
                        className={`px-6 py-3 rounded-[8px] bg-[#2563EB] text-white hover:bg-[#00174B] transition-colors duration-150 ${FONT_LABEL} ${T.labelLg}`}
                      >
                        {cfg.btn}
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* Settlement Confirmation Card (Shown when COMPLETED) */}
              {cfg.showSettlement && (
                <section
                  id="artisan-settlement-card"
                  className="bg-white border border-[#16A34A]/40 rounded-[12px] p-6 shadow-sm flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
                    <h2
                      className={`${FONT_HEADLINE} ${T.titleLg} text-[#0F172A]`}
                    >
                      Confirm Offline Settlement
                    </h2>
                    <span
                      className={`px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#78350F] ${FONT_LABEL} ${T.labelMd}`}
                    >
                      Awaiting Receipt
                    </span>
                  </div>

                  <dl
                    className={`flex flex-col gap-2 ${FONT_BODY} ${T.bodyMd}`}
                  >
                    <div className="flex items-center justify-between">
                      <dt className="text-[#475569]">
                        1.50 hrs × 400.00 ETB/hr (Labor Amount)
                      </dt>
                      <dd
                        className={`${FONT_LABEL} ${T.labelLg} text-[#0F172A] tabular-nums`}
                      >
                        600.00 ETB
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#475569]">
                        10% Platform Fee (Added to Platform Dues)
                      </dt>
                      <dd
                        className={`${FONT_LABEL} ${T.labelLg} text-[#0F172A] tabular-nums`}
                      >
                        60.00 ETB
                      </dd>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
                      <dt
                        className={`${FONT_HEADLINE} ${T.titleLg} text-[#0F172A]`}
                      >
                        Total Amount to Collect
                      </dt>
                      <dd
                        className={`${FONT_HEADLINE} ${T.headlineMd} text-[#2563EB] tabular-nums`}
                      >
                        660.00 ETB
                      </dd>
                    </div>
                  </dl>

                  <fieldset className="flex flex-col gap-1">
                    <legend
                      className={`${FONT_LABEL} ${T.labelLg} text-[#0F172A] mb-1`}
                    >
                      Select Offline Payment Method Received
                    </legend>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {PAY_METHODS.map((method) => {
                        const isSelected = payMethod === method;
                        return (
                          <label
                            key={method}
                            className={`rounded-[8px] p-3 flex items-center gap-2 cursor-pointer border ${
                              isSelected
                                ? "border-[#2563EB] bg-[#EEF0FF]/40"
                                : "border-[#E2E8F0] bg-white"
                            }`}
                          >
                            <input
                              type="radio"
                              name="pay_method"
                              value={method}
                              checked={isSelected}
                              onChange={() => setPayMethod(method)}
                              className="accent-[#2563EB]"
                            />
                            <span
                              className={`${FONT_LABEL} ${T.labelLg} text-[#0F172A]`}
                            >
                              {method}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                    <span
                      id="settled-msg"
                      className={`${FONT_BODY} ${T.bodyMd} text-[#475569]`}
                    >
                      {settled ? SETTLE_MSG_DONE : SETTLE_MSG_DEFAULT}
                    </span>
                    <button
                      type="button"
                      id="confirm-payment-btn"
                      onClick={() => setSettled(true)}
                      className={`px-6 py-3 rounded-[8px] bg-[#14532D] text-white hover:bg-[#0F172A] transition-colors duration-150 ${FONT_LABEL} ${T.labelLg}`}
                    >
                      Confirm Payment Received
                    </button>
                  </div>
                </section>
              )}

              {/* Customer & Location Card */}
              <section className={`${CARD} p-6 flex flex-col gap-4`}>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                  <div>
                    <h2
                      className={`${FONT_HEADLINE} ${T.titleLg} text-[#0F172A]`}
                    >
                      Customer &amp; Location
                    </h2>
                    <span
                      className={`${FONT_LABEL} ${T.labelMd} text-[#475569]`}
                    >
                      Dec 06, 2026 • 10:30 AM
                    </span>
                  </div>
                  <Link
                    href="/artisan-messages?customer=sara"
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#2563EB] text-white hover:bg-[#00174B] transition-colors duration-150 ${FONT_LABEL} ${T.labelLg}`}
                  >
                    <Icon name="chat" className="text-[16px]" />
                    <span>Message Customer</span>
                  </Link>
                </div>

                <div className="flex flex-col gap-2">
                  <div>
                    <p className={`${FONT_LABEL} ${T.labelMd} text-[#475569]`}>
                      Customer
                    </p>
                    <p
                      className={`${FONT_HEADLINE} ${T.titleMd} text-[#0F172A]`}
                    >
                      Sara Tesfaye
                    </p>
                  </div>
                  <div>
                    <p className={`${FONT_LABEL} ${T.labelMd} text-[#475569]`}>
                      Service Address (Addis Ababa)
                    </p>
                    <p
                      className={`${FONT_BODY} ${T.bodyMd} text-[#0F172A] font-medium`}
                    >
                      Bole • Woreda 03 / Rwanda
                    </p>
                    <p className={`${FONT_BODY} ${T.bodyMd} text-[#475569]`}>
                      House 412, behind Edna Mall, opposite the clinic, blue
                      metal gate.
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#E2E8F0]">
                    <p className={`${FONT_LABEL} ${T.labelMd} text-[#475569]`}>
                      Issue Description
                    </p>
                    <p className={`${FONT_BODY} ${T.bodyMd} text-[#475569]`}>
                      Main kitchen circuit breaker trips whenever the electric
                      stove is turned on.
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] border border-[#DC2626]/40 text-[#DC2626] hover:bg-[#FEE2E2] ${FONT_LABEL} ${T.labelMd}`}
                  >
                    <Icon name="report_problem" className="text-[14px]" />
                    <span>Open Dispute</span>
                  </button>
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
