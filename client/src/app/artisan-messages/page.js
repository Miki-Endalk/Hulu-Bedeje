"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// Static data copied from the original design.
// Replace these with your real API / auth data when you wire up the backend.
const artisan = {
  name: "Dawit Mekonnen",
  subtitle: "Electrical • Verified",
  avatar:
    "https://lh3.googleusercontent.com/aida/ALJJyrDFVblKulVnjwqBMOjj6T2fh-iF0QdBMmzDyTCOYhN7BkPPwdVSYCt5CMIv4Q1IjhF436u5_zs6Y7DysJiw9PsVJzANw4qtOhxigwPDvUpk_oY-5umZ1R15Dhg7eAtQBDI8S08x1EeF6KS_xug36lPEA3mObAjZmKrJTEGxQH-b5Z4aBV8Ni4eYl4r7jAXMvjtK_o1twOu9-dPajvD4biMlOSNE8JRkpeeFpMhgLoO5gsaC_14",
};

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
    badgeClass: "bg-white text-[#2563EB]",
    active: true,
  },
  {
    href: "/artisan-notifications",
    icon: "notifications",
    label: "Notifications",
    badge: "3",
    badgeClass: "bg-[#FEF3C7] text-[#78350F]",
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

const mobileNavItems = [
  { href: "/artisan-dashboard", icon: "dashboard", label: "Dashboard" },
  { href: "/artisan-jobs", icon: "engineering", label: "Jobs" },
  { href: "/artisan-messages", icon: "chat", label: "Messages", active: true },
  { href: "/artisan-settlements", icon: "receipt_long", label: "Settlements" },
  { href: "/artisan-onboarding", icon: "verified_user", label: "KYC" },
];

// Conversation list (left column)
const conversationList = [
  {
    key: "sara",
    name: "Sara Tesfaye",
    time: "10:18 AM",
    jobId: "HB-2048",
    status: "IN_PROGRESS",
    statusClass: "bg-[#E0F2FE] text-[#075985]",
    preview: "Thank you Dawit! The blue metal gate is...",
  },
  {
    key: "hanna",
    name: "Hanna Girma",
    time: "09:40 AM",
    jobId: "HB-2050",
    status: "EN_ROUTE",
    statusClass: "bg-[#E0F2FE] text-[#075985]",
    preview: "Please call when you reach ECA main gate.",
  },
  {
    key: "yonas",
    name: "Yonas Kebede",
    time: "Yesterday",
    jobId: "HB-2053",
    status: "ACCEPTED",
    statusClass: "bg-[#FEF3C7] text-[#78350F]",
    preview: "See you tomorrow morning at 9:00 AM.",
  },
  {
    key: "abebe",
    name: "Abebe Tessema",
    time: "Nov 28",
    jobId: "HB-1992",
    status: "SETTLED",
    statusClass: "bg-[#DCFCE7] text-[#14532D]",
    preview: "CBE transfer confirmed, thank you!",
  },
];

// Initial thread data (right column)
const initialConversations = {
  sara: {
    name: "Sara Tesfaye",
    meta: "HB-2048 • Electrical — Circuit Breaker Repair",
    messages: [
      {
        id: "sara-1",
        from: "artisan",
        text: "Selam Sara, I am heading to Bole Woreda 03 now with replacement 20A breakers.",
        time: "10:15 AM",
      },
      {
        id: "sara-2",
        from: "customer",
        text: "Thank you Dawit! The blue metal gate is right opposite the clinic behind Edna Mall.",
        time: "10:18 AM",
      },
    ],
  },
  hanna: {
    name: "Hanna Girma",
    meta: "HB-2050 • Electrical — Kitchen Outlet & Grounding",
    messages: [
      {
        id: "hanna-1",
        from: "artisan",
        text: "Selam Hanna, I will be at Kazanchis around 2:30 PM.",
        time: "09:30 AM",
      },
      {
        id: "hanna-2",
        from: "customer",
        text: "Please call when you reach ECA main gate.",
        time: "09:40 AM",
      },
    ],
  },
  yonas: {
    name: "Yonas Kebede",
    meta: "HB-2053 • Electrical — Main Panel Inspection",
    messages: [
      {
        id: "yonas-1",
        from: "customer",
        text: "See you tomorrow morning at 9:00 AM.",
        time: "Yesterday",
      },
    ],
  },
  abebe: {
    name: "Abebe Tessema",
    meta: "HB-1992 • Electrical — Lighting Fixture Install",
    messages: [
      {
        id: "abebe-1",
        from: "customer",
        text: "CBE transfer confirmed, thank you!",
        time: "Nov 28",
      },
    ],
  },
};

export default function ArtisanMessagesPage() {
  const [conversations, setConversations] = useState(initialConversations);
  const [activeCustomer, setActiveCustomer] = useState("sara");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");

  // Supports deep links like /artisan-messages?customer=hanna
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initial = params.get("customer");
    if (initial && initialConversations[initial]) {
      setActiveCustomer(initial);
    }
  }, []);

  const activeConversation =
    conversations[activeCustomer] || conversations.sara;

  const query = search.trim().toLowerCase();
  const visibleConversations = conversationList.filter((item) => {
    if (!query) return true;
    const haystack =
      `${item.name} ${item.time} ${item.jobId} ${item.status} ${item.preview}`.toLowerCase();
    return haystack.includes(query);
  });

  const handleSend = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;

    setConversations((prev) => {
      const current = prev[activeCustomer];
      return {
        ...prev,
        [activeCustomer]: {
          ...current,
          messages: [
            ...current.messages,
            {
              id: `${activeCustomer}-${Date.now()}`,
              from: "artisan",
              text,
              time: "Just now",
            },
          ],
        },
      };
    });
    setDraft("");
  };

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
        .hb-messages { font-family: "Inter", sans-serif; }
        .hb-messages .hb-headline { font-family: "Plus Jakarta Sans", sans-serif; }
        .hb-messages .hb-mono { font-family: "Spline Sans Mono", monospace; }
        .hb-messages .material-symbols-outlined {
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
        .hb-messages input[type="search"]::-webkit-search-cancel-button {
          cursor: pointer;
        }
      `}</style>

      {/* Full-screen wrapper that covers the global Navbar and Footer */}
      <div className="hb-messages fixed inset-0 z-[9999] overflow-y-auto bg-[#F8FAFC] text-[#0F172A] antialiased">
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
                      {item.badge && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[12px] font-semibold leading-4 tracking-[0.2px] tabular-nums ${item.badgeClass}`}
                        >
                          {item.badge}
                        </span>
                      )}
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
                  Messages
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
            <div className="mx-auto flex max-w-5xl flex-col gap-6">
              <div>
                <h1 className="hb-headline text-[24px] font-bold leading-8 tracking-[-0.2px] text-[#0F172A] lg:text-[34px] lg:leading-[42px] lg:tracking-[-0.3px]">
                  Customer Messages
                </h1>
                <p className="text-[14px] leading-[22px] text-[#475569]">
                  Conversations with customers from your active and completed
                  jobs.
                </p>
              </div>

              {/* Split Inbox & Thread */}
              <section className="grid grid-cols-1 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm lg:grid-cols-12">
                {/* Left Column: Job Conversations List */}
                <div className="flex flex-col border-b border-[#E2E8F0] lg:col-span-4 lg:border-b-0 lg:border-r">
                  <div className="border-b border-[#E2E8F0] p-4">
                    <label className="relative block">
                      <span className="sr-only">
                        Search customer conversations
                      </span>
                      <span
                        className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[16px] text-[#475569]"
                        aria-hidden="true"
                      >
                        search
                      </span>
                      <input
                        id="conv-search"
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search customer or job ID..."
                        className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-[14px] leading-[22px] text-[#0F172A] outline-none placeholder:text-[#475569] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
                      />
                    </label>
                  </div>

                  <div
                    className="divide-y divide-[#E2E8F0]"
                    role="listbox"
                    aria-label="Customer conversations"
                  >
                    {visibleConversations.map((item) => {
                      const selected = item.key === activeCustomer;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => setActiveCustomer(item.key)}
                          className={`flex w-full flex-col gap-1 p-4 text-left transition-colors duration-150 ease-out ${
                            selected
                              ? "border-l-4 border-[#2563EB] bg-[#EEF0FF]/50"
                              : "hover:bg-[#F1F5F9]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="hb-headline truncate text-[16px] font-semibold leading-6 text-[#0F172A]">
                              {item.name}
                            </span>
                            <span className="shrink-0 text-[11px] font-semibold leading-[14px] tracking-[0.3px] text-[#475569] tabular-nums">
                              {item.time}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`hb-mono text-[12px] font-medium leading-4 tabular-nums ${
                                selected ? "text-[#2563EB]" : "text-[#475569]"
                              }`}
                            >
                              {item.jobId}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold leading-[14px] tracking-[0.3px] ${item.statusClass}`}
                            >
                              {item.status}
                            </span>
                          </div>
                          <p className="truncate text-[14px] leading-[22px] text-[#475569]">
                            {item.preview}
                          </p>
                        </button>
                      );
                    })}

                    {visibleConversations.length === 0 && (
                      <p className="p-4 text-[14px] leading-[22px] text-[#475569]">
                        No conversations match your search.
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Column: Active Thread */}
                <div className="flex min-h-[480px] flex-col justify-between lg:col-span-8">
                  <header className="flex flex-wrap items-center justify-between gap-2 bg-[#0F172A] px-6 py-3.5 text-white">
                    <div>
                      <h2 className="hb-headline text-[16px] font-semibold leading-6 text-white">
                        {activeConversation.name}
                      </h2>
                      <p className="text-[12px] leading-4 tracking-[0.2px] text-white/80 tabular-nums">
                        {activeConversation.meta}
                      </p>
                    </div>
                    <Link
                      href="/artisan-active-job"
                      className="rounded-lg border border-white/30 px-3 py-1.5 text-[12px] font-semibold leading-4 tracking-[0.2px] text-white transition-colors duration-150 ease-out hover:bg-white/10"
                    >
                      View Job Details
                    </Link>
                  </header>

                  <div className="flex flex-1 flex-col gap-4 bg-[#F8FAFC] p-6">
                    {activeConversation.messages.map((msg) =>
                      msg.from === "artisan" ? (
                        <div
                          key={msg.id}
                          className="max-w-[85%] self-end rounded-xl bg-[#2563EB] p-3 text-white"
                        >
                          <p className="break-words text-[14px] leading-[22px]">
                            {msg.text}
                          </p>
                          <span className="mt-1 block text-right text-[11px] font-semibold leading-[14px] tracking-[0.3px] text-white tabular-nums">
                            {msg.time}
                          </span>
                        </div>
                      ) : (
                        <div
                          key={msg.id}
                          className="max-w-[85%] self-start rounded-xl border border-[#E2E8F0] bg-white p-3"
                        >
                          <p className="break-words text-[14px] leading-[22px] text-[#0F172A]">
                            {msg.text}
                          </p>
                          <span className="mt-1 block text-[11px] font-semibold leading-[14px] tracking-[0.3px] text-[#475569] tabular-nums">
                            {msg.time}
                          </span>
                        </div>
                      ),
                    )}
                  </div>

                  <form
                    onSubmit={handleSend}
                    className="flex items-center gap-2 border-t border-[#E2E8F0] bg-white p-4"
                  >
                    <label htmlFor="chat-input" className="sr-only">
                      Message customer
                    </label>
                    <input
                      id="chat-input"
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`Message ${activeConversation.name}...`}
                      className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[14px] leading-[22px] text-[#0F172A] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white transition-colors duration-150 ease-out hover:bg-[#00174B]"
                    >
                      <span
                        className="material-symbols-outlined text-[16px]"
                        aria-hidden="true"
                      >
                        send
                      </span>
                      <span className="hidden sm:inline">Send</span>
                    </button>
                  </form>
                </div>
              </section>
            </div>
          </main>

          {/* Mobile Bottom Navigation */}
          <nav
            className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#E2E8F0] bg-white py-1.5 lg:hidden"
            aria-label="Artisan Mobile Navigation"
          >
            {mobileNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 ${
                  item.active ? "text-[#2563EB]" : "text-[#475569]"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  style={
                    item.active
                      ? { fontVariationSettings: "'FILL' 1" }
                      : undefined
                  }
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
