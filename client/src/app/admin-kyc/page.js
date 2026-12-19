"use client";

import { useRef, useState } from "react";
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
  kyc: "/admin-kyc",
  dispatch: "/admin-dispatch",
  disputes: "/admin-operations#disputes",
  settlements: "/admin-operations#settlements",
  categories: "/admin-operations#categories",
  users: "/admin-operations#users",
  audit: "/admin-operations#audit",
  login: "/login",
};

const sidebarItems = [
  { href: ROUTES.dashboard, icon: "dashboard", label: "Dashboard" },
  {
    href: ROUTES.kyc,
    icon: "verified_user",
    label: "KYC Verification",
    badge: "7",
    badgeClass: "bg-[#FEF3C7] text-[#78350F]",
    active: true,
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

const kycTabs = [
  { key: "Pending", label: "Pending (2)" },
  { key: "Under Review", label: "Under Review (1)" },
  { key: "Approved", label: "Approved (1)" },
  { key: "Rejected", label: "Rejected (1)" },
];

const statusStyles = {
  Pending: "bg-[#FEF3C7] text-[#78350F]",
  "Under Review": "bg-[#E0F2FE] text-[#075985]",
};

const applicants = [
  {
    id: 1,
    name: "Kassahun Worku",
    category: "Plumbing",
    nationalId: "ETH-40829104",
    submitted: "Dec 05, 2026",
    status: "Pending",
    primaryAction: true,
  },
  {
    id: 2,
    name: "Samuel Meles",
    category: "Electrical",
    nationalId: "ETH-77120495",
    submitted: "Dec 05, 2026",
    status: "Pending",
    primaryAction: false,
  },
  {
    id: 3,
    name: "Bethlehem Desta",
    category: "Cleaning",
    nationalId: "ETH-29103847",
    submitted: "Dec 04, 2026",
    status: "Under Review",
    primaryAction: false,
  },
];

const identityFields = [
  { label: "Full Name", value: "Kassahun Worku", valueClass: "font-semibold" },
  { label: "Email", value: "kassahun.w@hulubedeje.et", valueClass: "" },
  { label: "Phone", value: "+251 912 884 310", valueClass: "tabular-nums" },
  {
    label: "National ID",
    value: "ETH-40829104",
    valueClass: "hb-mono text-[12px] font-medium leading-4 tabular-nums",
  },
];

const serviceFields = [
  { label: "Primary Trade", value: "Plumbing", valueClass: "font-semibold" },
  { label: "Experience", value: "8 years", valueClass: "tabular-nums" },
  { label: "Service Area", value: "Bole, Kirkos, Yeka", valueClass: "" },
  {
    label: "Hourly Rate",
    value: "420.00 ETB/hr",
    valueClass: "font-semibold text-[#2563EB] tabular-nums",
  },
];

const documents = [
  {
    id: "id-front",
    preview: "National ID Front — ETH-40829104",
    icon: "badge",
    file: "id_front.jpg",
    label: "1. National ID Front",
  },
  {
    id: "id-back",
    preview: "National ID Back — ETH-40829104",
    icon: "credit_card",
    file: "id_back.jpg",
    label: "2. National ID Back",
  },
  {
    id: "residence",
    preview: "Proof of Residence — Bole Woreda 03",
    icon: "picture_as_pdf",
    file: "residence_letter.pdf",
    label: "3. Proof of Residence",
  },
  {
    id: "trade",
    preview: "Trade License / COC Plumbing Certificate",
    icon: "workspace_premium",
    file: "plumbing_coc.pdf",
    label: "4. Trade License / Certificate",
  },
];

const DEFAULT_NOTE =
  "Approving promotes Kassahun Worku to Artisan and unlocks public discovery.";

// Dossier decision state -> pill text, pill style and footer note
const decisionView = {
  pending: {
    pill: "Pending Review",
    pillClass: "bg-[#FEF3C7] text-[#78350F]",
    note: DEFAULT_NOTE,
  },
  approved: {
    pill: "Approved",
    pillClass: "bg-[#DCFCE7] text-[#14532D]",
    note: "Approved! Kassahun Worku is now an active Verified Artisan.",
  },
  rejected: {
    pill: "Rejected",
    pillClass: "bg-[#FEE2E2] text-[#991B1B]",
    note: "Application rejected and applicant notified with rejection reason.",
  },
};

export default function AdminKycPage() {
  const [activeTab, setActiveTab] = useState("Pending");
  const [previewDoc, setPreviewDoc] = useState(null); // document title or null
  const [decision, setDecision] = useState("pending");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const dossierRef = useRef(null);

  const visibleApplicants = applicants.filter((a) => a.status === activeTab);
  const view = decisionView[decision];

  const scrollToDossier = () => {
    dossierRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const closeReject = () => {
    setRejectOpen(false);
    setRejectReason("");
  };

  const handleApprove = () => {
    setDecision("approved");
  };

  const handleRejectSubmit = (e) => {
    e.preventDefault();
    if (!rejectReason.trim()) return;
    // Send `rejectReason` to your backend here.
    setRejectOpen(false);
    setRejectReason("");
    setDecision("rejected");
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
        .hb-admin-kyc { font-family: "Inter", sans-serif; }
        .hb-admin-kyc .hb-headline { font-family: "Plus Jakarta Sans", sans-serif; }
        .hb-admin-kyc .hb-mono { font-family: "Spline Sans Mono", monospace; }
        .hb-admin-kyc .material-symbols-outlined {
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
      <div className="hb-admin-kyc fixed inset-0 z-[9999] overflow-y-auto bg-[#F8FAFC] text-[#0F172A] antialiased">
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

          {/* Mobile Top Header */}
          <header className="sticky top-0 z-30 border-b border-[#94A3B8]/20 bg-[#0F172A] text-white lg:hidden">
            <div className="flex h-14 items-center justify-between px-4">
              <Link
                href={ROUTES.dashboard}
                className="text-[14px] font-semibold leading-5 tracking-[0.1px] text-white"
              >
                ← Dashboard
              </Link>
              <span className="hb-headline text-[16px] font-semibold leading-6 text-white">
                KYC Review
              </span>
            </div>
          </header>

          {/* Main Content */}
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto flex max-w-6xl flex-col gap-6">
              <div>
                <h1 className="hb-headline text-[24px] font-bold leading-8 tracking-[-0.2px] text-[#0F172A] lg:text-[34px] lg:leading-[42px] lg:tracking-[-0.3px]">
                  KYC Review Queue &amp; Verification Dossier
                </h1>
                <p className="text-[14px] leading-[22px] text-[#475569]">
                  Inspect applicant National ID, Proof of Residence, and Trade
                  Certificates before activating artisan discovery.
                </p>
              </div>

              {/* Queue Table */}
              <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] p-4">
                  <div
                    className="flex flex-wrap items-center gap-1"
                    role="tablist"
                  >
                    {kycTabs.map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold leading-4 tracking-[0.2px] ${
                          activeTab === tab.key
                            ? "bg-[#2563EB] text-white"
                            : "bg-[#F1F5F9] text-[#475569]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                        {[
                          "Applicant Name",
                          "Trade Category",
                          "National ID",
                          "Submitted",
                          "Status",
                        ].map((heading) => (
                          <th
                            key={heading}
                            className="px-4 py-3 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]"
                          >
                            {heading}
                          </th>
                        ))}
                        <th className="px-4 py-3 text-right text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-[14px] leading-[22px]">
                      {visibleApplicants.map((row) => (
                        <tr key={row.id}>
                          <td className="hb-headline px-4 py-3 text-[16px] font-semibold leading-6 text-[#0F172A]">
                            {row.name}
                          </td>
                          <td className="px-4 py-3 text-[#475569]">
                            {row.category}
                          </td>
                          <td className="hb-mono px-4 py-3 text-[12px] font-medium leading-4 text-[#0F172A] tabular-nums">
                            {row.nationalId}
                          </td>
                          <td className="px-4 py-3 text-[#475569] tabular-nums">
                            {row.submitted}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold leading-4 tracking-[0.2px] ${statusStyles[row.status]}`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={scrollToDossier}
                              className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold leading-4 tracking-[0.2px] ${
                                row.primaryAction
                                  ? "bg-[#2563EB] text-white"
                                  : "border border-[#E2E8F0] text-[#0F172A]"
                              }`}
                            >
                              Inspect Dossier
                            </button>
                          </td>
                        </tr>
                      ))}

                      {visibleApplicants.length === 0 && (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-6 text-center text-[14px] leading-[22px] text-[#475569]"
                          >
                            No applications to show in this tab.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* KYC Inspection Dossier Detail View */}
              <section
                id="dossier"
                ref={dossierRef}
                className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm"
              >
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] p-6">
                  <div>
                    <span className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]">
                      Inspecting Dossier
                    </span>
                    <h2 className="hb-headline text-[24px] font-semibold leading-8 tracking-[-0.15px] text-[#0F172A]">
                      Kassahun Worku — Plumbing
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[12px] font-semibold leading-4 tracking-[0.2px] ${view.pillClass}`}
                  >
                    {view.pill}
                  </span>
                </header>

                <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
                  {/* Left Column: Applicant Info & Service Profile */}
                  <div className="flex flex-col gap-4 lg:col-span-5">
                    <div className="flex flex-col gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                      <h3 className="hb-headline text-[16px] font-semibold leading-6 text-[#0F172A]">
                        Applicant Identity
                      </h3>
                      <dl className="flex flex-col gap-1.5 text-[14px] leading-[22px]">
                        {identityFields.map((field) => (
                          <div
                            key={field.label}
                            className="flex justify-between gap-2"
                          >
                            <dt className="text-[#475569]">{field.label}</dt>
                            <dd
                              className={`text-[#0F172A] ${field.valueClass}`}
                            >
                              {field.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    <div className="flex flex-col gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                      <h3 className="hb-headline text-[16px] font-semibold leading-6 text-[#0F172A]">
                        Proposed Service Profile
                      </h3>
                      <dl className="flex flex-col gap-1.5 text-[14px] leading-[22px]">
                        {serviceFields.map((field) => (
                          <div
                            key={field.label}
                            className="flex justify-between gap-2"
                          >
                            <dt className="text-[#475569]">{field.label}</dt>
                            <dd
                              className={`text-[#0F172A] ${field.valueClass}`}
                            >
                              {field.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                      <p className="border-t border-[#E2E8F0] pt-2 text-[14px] leading-[22px] text-[#475569]">
                        Experienced residential plumber handling drain clearing,
                        electric water heaters, and rooftop tank booster pumps.
                      </p>
                    </div>
                  </div>

                  {/* Right Column: Secure Document Viewer Grid (4 Private Files) */}
                  <div className="flex flex-col gap-2 lg:col-span-7">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="hb-headline text-[16px] font-semibold leading-6 text-[#0F172A]">
                        Private KYC Documents (4 Files)
                      </h3>
                      <span className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]">
                        Click any document to zoom
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {documents.map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => setPreviewDoc(doc.preview)}
                          className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-left transition-colors duration-150 ease-out hover:border-[#2563EB]"
                        >
                          <div className="mb-2 flex h-28 flex-col items-center justify-center gap-1 rounded-lg bg-[#E2E8F0] text-[#475569]">
                            <span
                              className="material-symbols-outlined text-[24px] text-[#2563EB]"
                              aria-hidden="true"
                            >
                              {doc.icon}
                            </span>
                            <span className="hb-mono text-[12px] font-medium leading-4">
                              {doc.file}
                            </span>
                          </div>
                          <span className="block text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#0F172A]">
                            {doc.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Sticky Decision Footer */}
                <footer className="sticky bottom-0 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
                  <span className="text-[14px] leading-[22px] text-[#475569]">
                    {view.note}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRejectOpen(true)}
                      className="rounded-lg bg-[#DC2626] px-5 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white"
                    >
                      Reject Application
                    </button>
                    <button
                      type="button"
                      onClick={handleApprove}
                      className="rounded-lg bg-[#14532D] px-5 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white hover:bg-[#0F172A]"
                    >
                      Approve &amp; Activate Artisan
                    </button>
                  </div>
                </footer>
              </section>
            </div>
          </main>
        </div>

        {/* Document Lightbox Modal */}
        {previewDoc && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/75 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lightbox-title"
          >
            <div className="flex w-full max-w-lg flex-col gap-4 rounded-xl bg-white p-6 shadow-lg">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                <h3
                  id="lightbox-title"
                  className="hb-headline text-[20px] font-semibold leading-7 text-[#0F172A]"
                >
                  {previewDoc}
                </h3>
                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={() => setPreviewDoc(null)}
                  className="rounded p-1 text-[#475569] hover:bg-[#F1F5F9]"
                >
                  <span
                    className="material-symbols-outlined text-[20px]"
                    aria-hidden="true"
                  >
                    close
                  </span>
                </button>
              </div>
              <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] text-[#475569]">
                <span
                  className="material-symbols-outlined text-[44px] text-[#2563EB]"
                  aria-hidden="true"
                >
                  description
                </span>
                <span className="text-[14px] leading-[22px]">
                  High-resolution secure admin document preview
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Reject Modal */}
        {rejectOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-modal-title"
          >
            <div className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-lg">
              <h2
                id="reject-modal-title"
                className="hb-headline text-[20px] font-semibold leading-7 text-[#0F172A]"
              >
                Reject KYC Application
              </h2>
              <form
                onSubmit={handleRejectSubmit}
                className="flex flex-col gap-4"
              >
                <label className="flex flex-col gap-1">
                  <span className="text-[14px] font-semibold leading-5 tracking-[0.1px] text-[#0F172A]">
                    Rejection Reason (Shown to Applicant)
                  </span>
                  <textarea
                    required
                    rows={3}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="e.g., National ID Back Photo is blurry; please re-upload a clear scan."
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[14px] leading-[22px] text-[#0F172A] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </label>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={closeReject}
                    className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-[14px] font-semibold leading-5 tracking-[0.1px] text-[#0F172A]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#DC2626] px-4 py-2 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white"
                  >
                    Confirm Rejection
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
