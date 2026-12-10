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
  {
    href: "/artisan-jobs",
    icon: "engineering",
    label: "Active Jobs",
    badge: "3",
    badgeCls: BADGE_PROGRESS,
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
  {
    href: "/artisan-dashboard",
    icon: "dashboard",
    label: "Dashboard",
    active: true,
  },
  { href: "/artisan-jobs", icon: "engineering", label: "Jobs" },
  { href: "/artisan-messages", icon: "chat", label: "Messages" },
  { href: "/artisan-settlements", icon: "receipt_long", label: "Settlements" },
  { href: "/artisan-onboarding", icon: "verified_user", label: "KYC" },
];

const AVAILABILITY = [
  {
    key: "available",
    label: "Available",
    dot: "bg-[#16A34A]",
    active: "bg-[#DCFCE7] text-[#14532D] border-[#16A34A]/40",
  },
  {
    key: "busy",
    label: "Busy",
    dot: "bg-[#D97706]",
    active: "bg-[#FEF3C7] text-[#78350F] border-[#D97706]/40",
  },
  {
    key: "offline",
    label: "Offline",
    dot: "bg-[#64748B]",
    active: "bg-[#F1F5F9] text-[#334155] border-[#64748B]/40",
  },
];

const INITIAL_REQUESTS = [
  {
    id: "HB-2054",
    trade: "Electrical",
    customer: "Abebe Kebede",
    area: "Bole • Woreda 03 / Atlas",
    address:
      "Near Atlas Hotel traffic light, white 2-story compound, gate #14.",
    when: "Dec 07, 2026 • 09:30 AM",
  },
  {
    id: "HB-2056",
    trade: "Electrical",
    customer: "Hanna Solomon",
    area: "Kirkos • Woreda 08 / Kazanchis",
    address: "Behind Intercontinental Hotel, Apt 5A, intercom #501.",
    when: "Dec 08, 2026 • 02:00 PM",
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
const KPI = `h-full ${CARD} p-4 flex flex-col justify-between gap-2`;

export default function ArtisanDashboardPage() {
  const [availability, setAvailability] = useState("available");
  const [requests, setRequests] = useState(INITIAL_REQUESTS);

  const declineRequest = (id) =>
    setRequests((prev) => prev.filter((r) => r.id !== id));

  const sideLinkBase = `flex items-center px-3 py-2.5 rounded-[8px] text-white/90 hover:bg-white/10 hover:text-white transition-colors duration-150 ${FONT_LABEL} ${T.labelLg}`;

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
                <Link
                  href="/artisan-dashboard"
                  aria-current="page"
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-[8px] bg-[#2563EB] text-white ${FONT_LABEL} ${T.labelLg}`}
                >
                  <Icon name="dashboard" className="text-[16px]" />
                  <span>Dashboard</span>
                </Link>

                {SIDEBAR_LINKS.map((item) =>
                  item.badge ? (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`${sideLinkBase} justify-between`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon name={item.icon} className="text-[16px]" />
                        <span>{item.label}</span>
                      </span>
                      <span
                        id={item.badgeId}
                        className={`px-2 py-0.5 rounded-full tabular-nums ${item.badgeCls} ${FONT_LABEL} ${T.labelMd}`}
                      >
                        {item.badge}
                      </span>
                    </Link>
                  ) : (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`${sideLinkBase} gap-2`}
                    >
                      <Icon name={item.icon} className="text-[16px]" />
                      <span>{item.label}</span>
                    </Link>
                  ),
                )}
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
                  Artisan Portal
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/artisan-notifications"
                  aria-label="Notifications"
                  className="relative p-2 rounded-[8px] text-white hover:bg-white/10"
                >
                  <Icon name="notifications" className="text-[20px]" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#D97706]" />
                </Link>
                <Link
                  href="/login"
                  className={`${FONT_LABEL} ${T.labelMd} text-white`}
                >
                  Sign Out
                </Link>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
            <div className="max-w-5xl mx-auto flex flex-col gap-6">
              {/* Header with Availability Toggle */}
              <section
                className={`${CARD} p-6 flex flex-col md:flex-row md:items-center justify-between gap-4`}
              >
                <div>
                  <h1
                    className={`${FONT_HEADLINE} ${T.headlineLgMobile} lg:font-semibold lg:tracking-[-0.15px] text-[#0F172A]`}
                  >
                    Selam, {ARTISAN.name}
                  </h1>
                  <p className={`${FONT_BODY} ${T.bodyMd} text-[#475569]`}>
                    Manage your availability, incoming Addis Ababa jobs, and
                    platform dues.
                  </p>
                </div>

                <div
                  className="flex flex-wrap items-center gap-1"
                  role="group"
                  aria-label="Availability Status"
                >
                  <span
                    className={`${FONT_LABEL} ${T.labelMd} text-[#475569] mr-1`}
                  >
                    Status:
                  </span>
                  {AVAILABILITY.map((opt) => {
                    const isActive = availability === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setAvailability(opt.key)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border ${FONT_LABEL} ${T.labelMd} ${
                          isActive
                            ? opt.active
                            : "bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]"
                        }`}
                      >
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${opt.dot}`}
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* KPI Cards */}
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
                <article className={KPI}>
                  <div className="flex items-center justify-between">
                    <span
                      className={`${FONT_LABEL} ${T.labelMd} text-[#475569]`}
                    >
                      Active Jobs
                    </span>
                    <Icon
                      name="engineering"
                      className="text-[20px] text-[#0284C7]"
                    />
                  </div>
                  <p
                    className={`${FONT_HEADLINE} ${T.headlineMd} text-[#0F172A] tabular-nums`}
                  >
                    1
                  </p>
                </article>

                <article className={KPI}>
                  <div className="flex items-center justify-between">
                    <span
                      className={`${FONT_LABEL} ${T.labelMd} text-[#475569]`}
                    >
                      Pending Requests
                    </span>
                    <Icon name="inbox" className="text-[20px] text-[#D97706]" />
                  </div>
                  <p
                    id="pending-count"
                    className={`${FONT_HEADLINE} ${T.headlineMd} text-[#0F172A] tabular-nums`}
                  >
                    {requests.length}
                  </p>
                </article>

                <article className={KPI}>
                  <div className="flex items-center justify-between">
                    <span
                      className={`${FONT_LABEL} ${T.labelMd} text-[#475569]`}
                    >
                      Rating & Reviews
                    </span>
                    <Icon
                      name="star"
                      filled
                      className="text-[20px] text-[#D97706]"
                    />
                  </div>
                  <p
                    className={`${FONT_HEADLINE} ${T.titleLg} text-[#0F172A] tabular-nums`}
                  >
                    4.8 ★ (18 reviews)
                  </p>
                </article>

                <article className="h-full bg-white border border-[#FEF3C7] rounded-[12px] p-4 shadow-sm flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={`${FONT_LABEL} ${T.labelMd} text-[#78350F]`}
                    >
                      Accumulated Platform Dues
                    </span>
                    <Icon
                      name="account_balance_wallet"
                      className="text-[20px] text-[#D97706]"
                    />
                  </div>
                  <div>
                    <p
                      className={`${FONT_HEADLINE} ${T.titleLg} text-[#0F172A] tabular-nums`}
                    >
                      420.00 ETB
                    </p>
                    <p className={`${FONT_BODY} ${T.labelMd} text-[#475569]`}>
                      10% commission owed
                    </p>
                  </div>
                </article>
              </section>

              {/* Incoming Assigned Requests */}
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2
                    className={`${FONT_HEADLINE} ${T.titleLg} text-[#0F172A]`}
                  >
                    Incoming Assigned Requests
                  </h2>
                  <Link
                    href="/artisan-active-job"
                    className={`${FONT_LABEL} ${T.labelLg} text-[#2563EB] hover:underline`}
                  >
                    View Active Job (HB-2048)
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                  {requests.map((req) => (
                    <article
                      key={req.id}
                      className={`h-full ${CARD} p-6 flex flex-col justify-between gap-4`}
                    >
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`${FONT_MONO} ${T.monoSm} px-2 py-0.5 rounded-[4px] bg-[#F1F5F9] text-[#0F172A] tabular-nums`}
                          >
                            {req.id}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full bg-[#EEF0FF] text-[#00174B] ${FONT_LABEL} ${T.labelMd}`}
                          >
                            {req.trade}
                          </span>
                        </div>
                        <h3
                          className={`${FONT_HEADLINE} ${T.titleLg} text-[#0F172A]`}
                        >
                          {req.customer}
                        </h3>
                        <p
                          className={`${FONT_BODY} ${T.bodyMd} text-[#475569]`}
                        >
                          <strong
                            className={`${FONT_LABEL} font-semibold text-[#0F172A]`}
                          >
                            {req.area}
                          </strong>
                          <br />
                          {req.address}
                        </p>
                        <div
                          className={`flex items-center gap-1.5 ${FONT_LABEL} ${T.labelMd} text-[#0F172A] pt-1`}
                        >
                          <Icon
                            name="schedule"
                            className="text-[16px] text-[#2563EB]"
                          />
                          <span>{req.when}</span>
                        </div>
                      </div>

                      <footer className="flex items-center gap-2 pt-2 border-t border-[#E2E8F0]">
                        <Link
                          href="/artisan-active-job"
                          className={`flex-1 text-center px-4 py-2.5 rounded-[8px] bg-[#2563EB] text-white hover:bg-[#00174B] transition-colors duration-150 ${FONT_LABEL} ${T.labelLg}`}
                        >
                          Accept Job
                        </Link>
                        <button
                          type="button"
                          onClick={() => declineRequest(req.id)}
                          className={`flex-1 px-4 py-2.5 rounded-[8px] border border-[#DC2626]/40 bg-white text-[#DC2626] hover:bg-[#FEE2E2] transition-colors duration-150 ${FONT_LABEL} ${T.labelLg}`}
                        >
                          Decline Job
                        </button>
                      </footer>
                    </article>
                  ))}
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
