import Link from "next/link";

// Static data copied from the original design.
// Replace these with your real API / auth data when you wire up the backend.
const artisan = {
  name: "Dawit Mekonnen",
  subtitle: "Electrical • Verified",
  avatar:
    "https://lh3.googleusercontent.com/aida/ALJJyrDFVblKulVnjwqBMOjj6T2fh-iF0QdBMmzDyTCOYhN7BkPPwdVSYCt5CMIv4Q1IjhF436u5_zs6Y7DysJiw9PsVJzANw4qtOhxigwPDvUpk_oY-5umZ1R15Dhg7eAtQBDI8S08x1EeF6KS_xug36lPEA3mObAjZmKrJTEGxQH-b5Z4aBV8Ni4eYl4r7jAXMvjtK_o1twOu9-dPajvD4biMlOSNE8JRkpeeFpMhgLoO5gsaC_14",
};

const totalDues = "420.00 ETB";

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
    badge: "3",
    badgeClass: "bg-[#FEF3C7] text-[#78350F]",
  },
  {
    href: "/artisan-settlements",
    icon: "receipt_long",
    label: "Settlements & Reviews",
    active: true,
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
  { href: "/artisan-messages", icon: "chat", label: "Messages" },
  {
    href: "/artisan-settlements",
    icon: "receipt_long",
    label: "Settlements",
    active: true,
  },
  { href: "/artisan-onboarding", icon: "verified_user", label: "KYC" },
];

const methodStyles = {
  Telebirr: "bg-[#EEF0FF] text-[#00174B]",
  Cash: "bg-[#F1F5F9] text-[#0F172A]",
  CBE: "bg-[#E0F2FE] text-[#075985]",
};

const settlements = [
  {
    id: "HB-2048",
    date: "Dec 06, 2026",
    hours: "1.5 hrs",
    total: "660.00 ETB",
    method: "Telebirr",
    fee: "60.00 ETB",
    status: "Confirmed",
  },
  {
    id: "HB-2019",
    date: "Nov 29, 2026",
    hours: "2.0 hrs",
    total: "880.00 ETB",
    method: "Cash",
    fee: "80.00 ETB",
    status: "Confirmed",
  },
  {
    id: "HB-1992",
    date: "Nov 18, 2026",
    hours: "3.0 hrs",
    total: "1,320.00 ETB",
    method: "CBE",
    fee: "120.00 ETB",
    status: "Confirmed",
  },
  {
    id: "HB-1960",
    date: "Nov 04, 2026",
    hours: "4.0 hrs",
    total: "1,760.00 ETB",
    method: "Telebirr",
    fee: "160.00 ETB",
    status: "Confirmed",
  },
];

const reviews = [
  {
    id: 1,
    name: "Sara T.",
    date: "Nov 18, 2026",
    rating: 5,
    text: "Dawit arrived on time, traced the tripping kitchen breaker in 20 minutes, and replaced the faulty switch cleanly.",
  },
  {
    id: 2,
    name: "Yohannes G.",
    date: "Nov 04, 2026",
    rating: 5,
    text: "Installed our inverter changeover switch for two apartment units. Clear about hourly labor vs. parts cost upfront.",
  },
];

export default function ArtisanSettlementsPage() {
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
        .hb-settlements { font-family: "Inter", sans-serif; }
        .hb-settlements .hb-headline { font-family: "Plus Jakarta Sans", sans-serif; }
        .hb-settlements .hb-mono { font-family: "Spline Sans Mono", monospace; }
        .hb-settlements .material-symbols-outlined {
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
      <div className="hb-settlements fixed inset-0 z-[9999] overflow-y-auto bg-[#F8FAFC] text-[#0F172A] antialiased">
        <div className="flex min-h-full flex-col lg:flex-row">
          {/* Artisan Desktop Sidebar */}
          <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:self-start lg:flex-col justify-between overflow-y-auto border-r border-[#94A3B8]/20 bg-[#0F172A] text-white">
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
                  <p className="truncate text-[12px] font-semibold leading-4 tracking-[0.2px] text-white/80">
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
              <span className="hb-headline text-[16px] font-semibold leading-6 text-white">
                Settlements &amp; Reviews
              </span>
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
              {/* Page heading + total dues */}
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="hb-headline text-[24px] font-bold leading-8 tracking-[-0.2px] text-[#0F172A] lg:text-[34px] lg:leading-[42px] lg:tracking-[-0.3px]">
                    Settlement Records &amp; Reviews
                  </h1>
                  <p className="text-[14px] leading-[22px] text-[#475569]">
                    Offline payments collected and 10% platform fee commission
                    ledger.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 rounded-xl border border-[#D97706]/30 bg-[#FEF3C7] px-4 py-2.5">
                  <span
                    className="material-symbols-outlined text-[20px] text-[#D97706]"
                    aria-hidden="true"
                  >
                    account_balance_wallet
                  </span>
                  <div>
                    <span className="block text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#78350F]">
                      Total Dues Owed
                    </span>
                    <span className="hb-headline text-[20px] font-semibold leading-7 text-[#78350F] tabular-nums">
                      {totalDues}
                    </span>
                  </div>
                </div>
              </div>

              {/* Settlement Ledger Table */}
              <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] p-6">
                  <h2 className="hb-headline text-[20px] font-semibold leading-7 text-[#0F172A]">
                    Settlement Ledger
                  </h2>
                  <span className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]">
                    Last 4 settled jobs
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                        {[
                          "Booking ID",
                          "Date",
                          "Hours Worked",
                          "Total Collected",
                          "Method",
                          "10% Fee",
                          "Status",
                        ].map((heading) => (
                          <th
                            key={heading}
                            className="px-4 py-3 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569]"
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-[14px] leading-[22px]">
                      {settlements.map((row) => (
                        <tr key={row.id}>
                          <td className="hb-mono px-4 py-3.5 text-[12px] font-medium leading-4 text-[#0F172A] tabular-nums">
                            {row.id}
                          </td>
                          <td className="px-4 py-3.5 text-[#475569] tabular-nums">
                            {row.date}
                          </td>
                          <td className="px-4 py-3.5 text-[#0F172A] tabular-nums">
                            {row.hours}
                          </td>
                          <td className="px-4 py-3.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-[#0F172A] tabular-nums">
                            {row.total}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold leading-4 tracking-[0.2px] ${
                                methodStyles[row.method] ||
                                "bg-[#F1F5F9] text-[#0F172A]"
                              }`}
                            >
                              {row.method}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-[#0F172A] tabular-nums">
                            {row.fee}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#14532D]">
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Reviews Received */}
              <section className="flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                  <h2 className="hb-headline text-[20px] font-semibold leading-7 text-[#0F172A]">
                    Reviews Received (18)
                  </h2>
                  <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#78350F] tabular-nums">
                    4.8 ★ Average
                  </span>
                </div>

                <div className="flex flex-col gap-4">
                  {reviews.map((review, index) => (
                    <article
                      key={review.id}
                      className={`flex flex-col gap-1 ${
                        index < reviews.length - 1
                          ? "border-b border-[#E2E8F0] pb-4"
                          : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="hb-headline text-[16px] font-semibold leading-6 text-[#0F172A]">
                          {review.name}
                        </span>
                        <span className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#475569] tabular-nums">
                          {review.date}
                        </span>
                      </div>
                      <div
                        className="flex items-center gap-0.5 text-[#D97706]"
                        aria-label={`${review.rating} stars`}
                      >
                        {Array.from({ length: review.rating }).map((_, i) => (
                          <span
                            key={i}
                            className="material-symbols-outlined text-[16px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            star
                          </span>
                        ))}
                      </div>
                      <p className="text-[14px] leading-[22px] text-[#475569]">
                        {review.text}
                      </p>
                    </article>
                  ))}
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
