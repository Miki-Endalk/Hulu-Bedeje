"use client";

import { useState } from "react";
import Link from "next/link";

// Static data copied from the original design.
// Replace these with your real API / auth data when you wire up the backend.
const artisan = {
  name: "Dawit Mekonnen",
  subtitle: "Electrical • Verified",
  avatar:
    "https://lh3.googleusercontent.com/aida/ALJJyrDFVblKulVnjwqBMOjj6T2fh-iF0QdBMmzDyTCOYhN7BkPPwdVSYCt5CMIv4Q1IjhF436u5_zs6Y7DysJiw9PsVJzANw4qtOhxigwPDvUpk_oY-5umZ1R15Dhg7eAtQBDI8S08x1EeF6KS_xug36lPEA3mObAjZmKrJTEGxQH-b5Z4aBV8Ni4eYl4r7jAXMvjtK_o1twOu9-dPajvD4biMlOSNE8JRkpeeFpMhgLoO5gsaC_14",
};

const mobileNavItems = [
  { href: "/artisan-dashboard", icon: "dashboard", label: "Dashboard" },
  { href: "/artisan-jobs", icon: "engineering", label: "Jobs" },
  { href: "/artisan-messages", icon: "chat", label: "Messages" },
  { href: "/artisan-settlements", icon: "receipt_long", label: "Settlements" },
  { href: "/artisan-onboarding", icon: "verified_user", label: "KYC" },
];

const initialNotifications = [
  {
    id: 1,
    unread: true,
    title: "New Job Assigned — HB-2053",
    body: "Yonas Kebede requested Electrical panel inspection in Yeka, Woreda 05 / Signal.",
    time: "15 mins ago",
  },
  {
    id: 2,
    unread: true,
    title: "Customer Message — HB-2048",
    body: "Sara Tesfaye sent landmark directions for Bole, Woreda 03 / Rwanda.",
    time: "1 hr ago",
  },
  {
    id: 3,
    unread: true,
    title: "Settlement Reminder — HB-2039",
    body: "Collect 660.00 ETB offline (Cash or Telebirr) and confirm receipt once completed.",
    time: "3 hrs ago",
  },
  {
    id: 4,
    unread: false,
    title: "Platform Fee Recorded — HB-1992",
    body: "60.00 ETB (10% commission) added to your ledger after CBE transfer confirmation.",
    time: "Nov 28, 2026",
  },
  {
    id: 5,
    unread: false,
    title: "New 5-Star Review — HB-1940",
    body: "Yohannes G. left a 5★ review on your Electrical service in Kirkos.",
    time: "Nov 04, 2026",
  },
];

export default function ArtisanNotificationsPage() {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [filter, setFilter] = useState("all");

  const unreadCount = notifications.filter((n) => n.unread).length;
  const visibleNotifications =
    filter === "all" ? notifications : notifications.filter((n) => n.unread);

  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n)),
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  // Sidebar items (the Notifications badge follows the live unread count)
  const sidebarItems = [
    { href: "/artisan-dashboard", icon: "dashboard", label: "Dashboard" },
    {
      href: "/artisan-jobs",
      icon: "engineering",
      label: "Active Jobs",
      badge: "3",
      badgeClass: "bg-[#E0F2FE] text-[#075985]",
    },
    {
      href: "/artisan-messages",
      icon: "chat",
      label: "Messages",
      badge: "2",
      badgeClass: "bg-[#E0F2FE] text-[#075985]",
    },
    {
      href: "/artisan-notifications",
      icon: "notifications",
      label: "Notifications",
      badge: String(unreadCount),
      badgeClass: "bg-white text-[#2563EB]",
      active: true,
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
        .hb-notifications { font-family: "Inter", sans-serif; }
        .hb-notifications .hb-headline { font-family: "Plus Jakarta Sans", sans-serif; }
        .hb-notifications .hb-mono { font-family: "Spline Sans Mono", monospace; }
        .hb-notifications .material-symbols-outlined {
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
      <div className="hb-notifications fixed inset-0 z-[9999] overflow-y-auto bg-[#F8FAFC] text-[#0F172A] antialiased">
        <div className="flex min-h-full flex-col lg:flex-row">
          {/* Artisan Desktop Sidebar */}
          <aside className="hidden justify-between overflow-y-auto border-r border-[#94A3B8]/20 bg-[#0F172A] text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:self-start">
            <div className="flex flex-col gap-6 p-5">
              <Link href="/" className="flex items-center gap-2">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                  <span
                    className="material-symbols-outlined text-[20px]"
                    aria-hidden="true"
                  >
                    home_repair_service
                  </span>
                </span>
                <div>
                  <span className="hb-headline block text-[20px] font-semibold leading-tight text-white">
                    Hulu-Bedeje
                  </span>
                  <span className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-white/80">
                    Artisan Portal
                  </span>
                </div>
              </Link>

              <nav
                className="flex flex-col gap-1"
                aria-label="Artisan Navigation"
              >
                {sidebarItems.map((item) =>
                  item.active ? (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current="page"
                      className="flex items-center justify-between rounded-lg bg-[#2563EB] px-3 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white"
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
                        id="sidebar-unread-count"
                        className={`rounded-full px-2 py-0.5 text-[12px] font-semibold leading-4 tracking-[0.2px] tabular-nums ${item.badgeClass}`}
                      >
                        {item.badge}
                      </span>
                    </Link>
                  ) : item.badge ? (
                    <Link
                      key={item.href}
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
                      key={item.href}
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
              <div className="flex min-w-0 items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={artisan.avatar}
                  alt={artisan.name}
                  className="h-9 w-9 shrink-0 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold leading-5 tracking-[0.1px] text-white">
                    {artisan.name}
                  </p>
                  <p className="truncate text-[12px] leading-4 tracking-[0.2px] text-white/80">
                    {artisan.subtitle}
                  </p>
                </div>
              </div>
              <Link
                href="/login"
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

          {/* Mobile Top Header */}
          <header className="sticky top-0 z-30 border-b border-[#94A3B8]/20 bg-[#0F172A] text-white lg:hidden">
            <div className="flex h-14 items-center justify-between px-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                  <span
                    className="material-symbols-outlined text-[16px]"
                    aria-hidden="true"
                  >
                    home_repair_service
                  </span>
                </span>
                <span className="hb-headline text-[16px] font-semibold leading-6 text-white">
                  Notifications
                </span>
              </div>
              <Link
                href="/artisan-dashboard"
                className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-white"
              >
                Dashboard
              </Link>
            </div>
          </header>

          {/* Main Content */}
          <main className="min-w-0 flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
            <div className="mx-auto flex max-w-4xl flex-col gap-6">
              {/* Page heading + mark all */}
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="hb-headline text-[24px] font-bold leading-8 tracking-[-0.2px] text-[#0F172A] lg:text-[34px] lg:leading-[42px] lg:tracking-[-0.3px]">
                    Notifications
                  </h1>
                  <p className="text-[14px] leading-[22px] text-[#475569]">
                    Stay updated on new job assignments, customer messages,
                    offline settlements, and reviews.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="self-start rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-[14px] font-semibold leading-5 tracking-[0.1px] text-[#2563EB] transition-colors duration-150 ease-out hover:bg-[#EEF0FF] sm:self-auto"
                >
                  Mark All as Read
                </button>
              </div>

              {/* Notifications Center */}
              <section className="flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
                  <div
                    className="flex items-center gap-1"
                    role="tablist"
                    aria-label="Filter notifications"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={filter === "all"}
                      onClick={() => setFilter("all")}
                      className={`rounded-lg px-3.5 py-1.5 text-[12px] font-semibold leading-4 tracking-[0.2px] ${
                        filter === "all"
                          ? "bg-[#2563EB] text-white"
                          : "bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]"
                      }`}
                    >
                      All ({notifications.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={filter === "unread"}
                      onClick={() => setFilter("unread")}
                      className={`rounded-lg px-3.5 py-1.5 text-[12px] font-semibold leading-4 tracking-[0.2px] ${
                        filter === "unread"
                          ? "bg-[#2563EB] text-white"
                          : "bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]"
                      }`}
                    >
                      Unread
                    </button>
                  </div>
                  <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#78350F] tabular-nums">
                    {unreadCount} unread
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {visibleNotifications.map((item) => (
                    <article
                      key={item.id}
                      className={`flex items-start justify-between gap-4 rounded-lg border p-4 ${
                        item.unread
                          ? "border-[#2563EB]/30 bg-[#EEF0FF]/25"
                          : "border-[#E2E8F0] bg-[#F8FAFC]"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {item.unread ? (
                          <span
                            className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#2563EB]"
                            aria-label="Unread"
                          ></span>
                        ) : (
                          <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-transparent"></span>
                        )}
                        <div>
                          <p className="hb-headline text-[16px] font-semibold leading-6 text-[#0F172A]">
                            {item.title}
                          </p>
                          <p className="text-[14px] leading-[22px] text-[#475569]">
                            {item.body}
                          </p>
                          <span className="mt-1 block text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]">
                            {item.time}
                          </span>
                        </div>
                      </div>
                      {item.unread ? (
                        <button
                          type="button"
                          onClick={() => markAsRead(item.id)}
                          className="shrink-0 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#2563EB] hover:underline"
                        >
                          Mark as Read
                        </button>
                      ) : (
                        <span className="shrink-0 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]">
                          Read
                        </span>
                      )}
                    </article>
                  ))}

                  {visibleNotifications.length === 0 && (
                    <p className="p-4 text-[14px] leading-[22px] text-[#475569]">
                      You&apos;re all caught up. No unread notifications.
                    </p>
                  )}
                </div>
              </section>
            </div>
          </main>

          {/* Mobile Bottom Navigation */}
          <nav
            className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#E2E8F0] bg-white py-1.5 lg:hidden"
            aria-label="Mobile Navigation"
          >
            {mobileNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center gap-0.5 text-[#475569]"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span className="text-[11px] font-semibold leading-[14px] tracking-[0.3px]">
                  {item.label}
                </span>
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}
