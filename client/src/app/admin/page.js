"use client";

import { useState } from "react";
import Link from "next/link";

// Static data copied from the original design.
// Replace these with your real API / auth data when you wire up the backend.
const admin = {
  name: "Daniel Tsegaye",
  role: "Operations Admin",
};

// Route map. Adjust these if your admin routes are named differently.
const ROUTES = {
  home: "/",
  dashboard: "/admin",
  kyc: "/admin/kyc",
  dispatch: "/admin/dispatch",
  operations: "/admin/operations",
  disputes: "/admin/operations#disputes",
  settlements: "/admin/operations#settlements",
  categories: "/admin/operations#categories",
  users: "/admin/operations#users",
  audit: "/admin/operations#audit",
  login: "/login",
};

const sidebarItems = [
  {
    href: ROUTES.dashboard,
    icon: "dashboard",
    label: "Dashboard",
    active: true,
  },
  {
    href: ROUTES.kyc,
    icon: "verified_user",
    label: "KYC Verification",
    badge: "7",
    badgeClass: "bg-[#FEF3C7] text-[#78350F]",
  },
  {
    href: ROUTES.dispatch,
    icon: "assignment_ind",
    label: "Booking Dispatch",
    badge: "4",
    badgeClass: "bg-[#E0F2FE] text-[#075985]",
  },
  {
    href: ROUTES.disputes,
    icon: "gavel",
    label: "Disputes",
    badge: "2",
    badgeClass: "bg-[#FEE2E2] text-[#991B1B]",
  },
  { href: ROUTES.settlements, icon: "payments", label: "Settlements" },
  { href: ROUTES.categories, icon: "category", label: "Categories" },
  { href: ROUTES.users, icon: "group", label: "Users" },
  { href: ROUTES.audit, icon: "history", label: "Audit Logs" },
];

const mobileNavItems = [
  { href: ROUTES.dashboard, label: "Dashboard", active: true },
  { href: ROUTES.kyc, label: "KYC Verification (7)" },
  { href: ROUTES.dispatch, label: "Booking Dispatch (4)" },
  { href: ROUTES.operations, label: "Operations & Logs" },
];

const urgentBookings = [
  {
    id: "HB-2051",
    title: "Plumbing • Kirkos",
    detail: "Sara Tesfaye • Dec 07, 02:00 PM",
  },
  {
    id: "HB-2058",
    title: "Electrical • Bole",
    detail: "Mulugeta Haile • Dec 07, 10:00 AM",
  },
  {
    id: "HB-2060",
    title: "HVAC • Yeka",
    detail: "Rahel Kebede • Dec 08, 11:30 AM",
  },
];

const pendingKyc = [
  {
    name: "Kassahun Worku",
    status: "Pending",
    statusClass: "bg-[#FEF3C7] text-[#78350F]",
    detail: "Plumbing • ETH-40829104 • Bole, Kirkos",
  },
  {
    name: "Bethlehem Desta",
    status: "Under Review",
    statusClass: "bg-[#E0F2FE] text-[#075985]",
    detail: "Cleaning • ETH-29103847 • Yeka, Bole",
  },
  {
    name: "Samuel Meles",
    status: "Pending",
    statusClass: "bg-[#FEF3C7] text-[#78350F]",
    detail: "Electrical • ETH-77120495 • Arada, Lideta",
  },
];

export default function AdminDashboardPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      {/* Fonts (React 19 hoists these <link> tags into <head>) */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700&family=Spline+Sans+Mono:wght@500&display=swap"
        precedence="default"
      />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
        precedence="default"
      />

      {/* Page-scoped helpers: font families + Material Symbols icon styling */}
      <style>{`
        .hb-admin-dashboard { font-family: "Inter", sans-serif; }
        .hb-admin-dashboard .hb-headline { font-family: "Plus Jakarta Sans", sans-serif; }
        .hb-admin-dashboard .hb-mono { font-family: "Spline Sans Mono", monospace; }
        .hb-admin-dashboard .material-symbols-outlined {
          font-family: "Material Symbols Outlined";
          font-weight: normal;
          font-style: normal;
          font-feature-settings: "liga";
          -webkit-font-smoothing: antialiased;
          text-transform: none;
          letter-spacing: normal;
          word-wrap: normal;
          display: inline-block;
          width: 1em;
          height: 1em;
          line-height: 1 !important;
          box-sizing: content-box;
          overflow: hidden;
          white-space: nowrap;
          direction: ltr;
          vertical-align: middle;
          font-variation-settings: "FILL" 0, "wght" 400, "GRAD" 0, "opsz" 24;
        }
      `}</style>

      {/* Full-screen wrapper that covers the global Navbar and Footer */}
      <div className="hb-admin-dashboard fixed inset-0 z-[9999] overflow-y-auto bg-[#F8FAFC] text-[#0F172A] antialiased">
        <div className="flex min-h-full flex-col lg:flex-row">
          {/* Persistent Admin Left Sidebar */}
          <aside className="hidden justify-between overflow-y-auto border-r border-[#94A3B8]/20 bg-[#0F172A] text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:self-start">
            <div className="flex flex-col gap-6 p-5">
              <Link href={ROUTES.home} className="flex items-center gap-2">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                  <span
                    className="material-symbols-outlined text-[20px]"
                    aria-hidden="true"
                  >
                    admin_panel_settings
                  </span>
                </span>
                <div>
                  <span className="hb-headline block text-[20px] font-semibold leading-tight text-white">
                    Hulu-Bedeje
                  </span>
                  <span className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-white/80">
                    Admin Console
                  </span>
                </div>
              </Link>

              <nav
                className="flex flex-col gap-1"
                aria-label="Admin Navigation"
              >
                {sidebarItems.map((item) =>
                  item.active ? (
                    <Link
                      key={item.label}
                      href={item.href}
                      aria-current="page"
                      className="flex items-center gap-2 rounded-lg bg-[#2563EB] px-3 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white"
                    >
                      <span
                        className="material-symbols-outlined text-[16px]"
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </Link>
                  ) : item.badge ? (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="flex items-center justify-between rounded-lg px-3 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white/90 transition-colors duration-150 ease-out hover:bg-white/10 hover:text-white"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="material-symbols-outlined text-[16px]"
                          aria-hidden="true"
                        >
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[12px] font-semibold leading-4 tracking-[0.2px] tabular-nums ${item.badgeClass}`}
                      >
                        {item.badge}
                      </span>
                    </Link>
                  ) : (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white/90 transition-colors duration-150 ease-out hover:bg-white/10 hover:text-white"
                    >
                      <span
                        className="material-symbols-outlined text-[16px]"
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </Link>
                  ),
                )}
              </nav>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-white/15 p-5">
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold leading-5 tracking-[0.1px] text-white">
                  {admin.name}
                </p>
                <p className="truncate text-[12px] leading-4 tracking-[0.2px] text-white/80">
                  {admin.role}
                </p>
              </div>
              <Link
                href={ROUTES.login}
                aria-label="Sign out"
                className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  logout
                </span>
              </Link>
            </div>
          </aside>

          {/* Mobile/Tablet Top Header */}
          <header className="sticky top-0 z-30 border-b border-[#94A3B8]/20 bg-[#0F172A] text-white lg:hidden">
            <div className="flex h-14 items-center justify-between px-4">
              <span className="hb-headline text-[16px] font-semibold leading-6 text-white">
                Hulu-Bedeje Admin
              </span>
              <button
                type="button"
                aria-label="Toggle admin menu"
                aria-expanded={menuOpen}
                aria-controls="admin-mobile-nav"
                onClick={() => setMenuOpen((open) => !open)}
                className="rounded-lg p-2 text-white hover:bg-white/10"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  menu
                </span>
              </button>
            </div>
            {menuOpen && (
              <nav
                id="admin-mobile-nav"
                className="grid grid-cols-2 gap-2 border-t border-white/15 px-4 pb-4 pt-2"
              >
                {mobileNavItems.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={`rounded-lg px-3 py-2 text-[12px] font-semibold leading-4 tracking-[0.2px] ${
                      item.active ? "bg-[#2563EB] text-white" : "text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            )}
          </header>

          {/* Main Content */}
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto flex max-w-6xl flex-col gap-6">
              {/* Page heading + quick actions */}
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="hb-headline text-[24px] font-bold leading-8 tracking-[-0.2px] text-[#0F172A] lg:text-[34px] lg:leading-[42px] lg:tracking-[-0.3px]">
                    Addis Ababa Operations Overview
                  </h1>
                  <p className="text-[14px] leading-[22px] text-[#475569]">
                    Real-time KYC queue, unassigned booking dispatch, disputes,
                    and ETB settlement volume.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={ROUTES.kyc}
                    className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-[14px] font-semibold leading-5 tracking-[0.1px] text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    Review KYC (7)
                  </Link>
                  <Link
                    href={ROUTES.dispatch}
                    className="rounded-lg bg-[#2563EB] px-4 py-2 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white hover:bg-[#00174B]"
                  >
                    Open Dispatch
                  </Link>
                </div>
              </div>

              {/* Top KPI Metric Cards */}
              <section className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <article className="flex h-full flex-col justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                  <span className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]">
                    Customers &amp; Artisans
                  </span>
                  <div>
                    <p className="hb-headline text-[24px] font-semibold leading-8 tracking-[-0.15px] text-[#0F172A] tabular-nums">
                      1,240{" "}
                      <span className="text-[14px] font-normal leading-[22px] tracking-normal text-[#475569]">
                        / 211
                      </span>
                    </p>
                    <p className="mt-1 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#14532D] tabular-nums">
                      186 KYC-Verified Artisans
                    </p>
                  </div>
                </article>

                <article className="flex h-full flex-col justify-between gap-2 rounded-xl border border-[#D97706]/40 bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]">
                      Pending KYC
                    </span>
                    <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold leading-[14px] tracking-[0.3px] text-[#78350F]">
                      Action Needed
                    </span>
                  </div>
                  <div>
                    <p className="hb-headline text-[24px] font-semibold leading-8 tracking-[-0.15px] text-[#0F172A] tabular-nums">
                      7
                    </p>
                    <p className="mt-1 text-[12px] leading-4 tracking-[0.2px] text-[#475569]">
                      4 Pending • 3 Under Review
                    </p>
                  </div>
                </article>

                <article className="flex h-full flex-col justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                  <span className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]">
                    Active vs. Completed
                  </span>
                  <div>
                    <p className="hb-headline text-[24px] font-semibold leading-8 tracking-[-0.15px] text-[#0F172A] tabular-nums">
                      34{" "}
                      <span className="text-[14px] font-normal leading-[22px] tracking-normal text-[#475569]">
                        / 482
                      </span>
                    </p>
                    <p className="mt-1 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#075985] tabular-nums">
                      4 awaiting dispatch
                    </p>
                  </div>
                </article>

                <article className="flex h-full flex-col justify-between gap-2 rounded-xl border border-[#DC2626]/40 bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]">
                      Disputed Bookings
                    </span>
                    <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-semibold leading-[14px] tracking-[0.3px] text-[#991B1B]">
                      Open
                    </span>
                  </div>
                  <div>
                    <p className="hb-headline text-[24px] font-semibold leading-8 tracking-[-0.15px] text-[#0F172A] tabular-nums">
                      2
                    </p>
                    <p className="mt-1 text-[12px] leading-4 tracking-[0.2px] text-[#475569]">
                      Requires admin resolution
                    </p>
                  </div>
                </article>

                <article className="flex h-full flex-col justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                  <span className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]">
                    Settled Volume &amp; Revenue
                  </span>
                  <div>
                    <p className="hb-headline text-[20px] font-semibold leading-7 text-[#0F172A] tabular-nums">
                      318,400.00 ETB
                    </p>
                    <p className="mt-1 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#2563EB] tabular-nums">
                      31,840.00 ETB (10% Fee)
                    </p>
                  </div>
                </article>
              </section>

              {/* Two Side-by-Side Operational Preview Panels */}
              <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
                {/* Urgent Unassigned Bookings */}
                <section className="flex h-full flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                      <h2 className="hb-headline text-[20px] font-semibold leading-7 text-[#0F172A]">
                        Urgent Unassigned Bookings (REQUESTED)
                      </h2>
                      <Link
                        href={ROUTES.dispatch}
                        className="shrink-0 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#2563EB] hover:underline"
                      >
                        View All
                      </Link>
                    </div>

                    <div className="flex flex-col gap-2">
                      {urgentBookings.map((booking) => (
                        <article
                          key={booking.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] p-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="hb-mono text-[12px] font-medium leading-4 text-[#0F172A] tabular-nums">
                                {booking.id}
                              </span>
                              <span className="hb-headline text-[16px] font-semibold leading-6 text-[#0F172A]">
                                {booking.title}
                              </span>
                            </div>
                            <p className="text-[14px] leading-[22px] text-[#475569]">
                              {booking.detail}
                            </p>
                          </div>
                          <Link
                            href={ROUTES.dispatch}
                            className="shrink-0 rounded-lg bg-[#2563EB] px-3 py-1.5 text-[12px] font-semibold leading-4 tracking-[0.2px] text-white"
                          >
                            Assign
                          </Link>
                        </article>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Latest Pending KYC Applications */}
                <section className="flex h-full flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                      <h2 className="hb-headline text-[20px] font-semibold leading-7 text-[#0F172A]">
                        Latest Pending KYC Applications
                      </h2>
                      <Link
                        href={ROUTES.kyc}
                        className="shrink-0 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#2563EB] hover:underline"
                      >
                        View Queue
                      </Link>
                    </div>

                    <div className="flex flex-col gap-2">
                      {pendingKyc.map((applicant) => (
                        <article
                          key={applicant.name}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] p-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="hb-headline text-[16px] font-semibold leading-6 text-[#0F172A]">
                                {applicant.name}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold leading-[14px] tracking-[0.3px] ${applicant.statusClass}`}
                              >
                                {applicant.status}
                              </span>
                            </div>
                            <p className="text-[14px] leading-[22px] text-[#475569]">
                              {applicant.detail}
                            </p>
                          </div>
                          <Link
                            href={ROUTES.kyc}
                            className="shrink-0 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#0F172A] hover:bg-[#F1F5F9]"
                          >
                            Inspect Dossier
                          </Link>
                        </article>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
