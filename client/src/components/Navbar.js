"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const isAuthPage = pathname === "/login" || pathname === "/register";

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
    router.refresh();
  };

  const linkClass = (active) =>
    `text-sm font-medium transition-colors ${
      active ? "text-white" : "text-slate-300 hover:text-white"
    }`;

  if (isAuthPage) {
    return (
      <header className="border-b border-slate-800 bg-[#0D1526]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-white">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-xs">
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6h-5v6H4a1 1 0 01-1-1v-9.5z"
                />
              </svg>
            </span>
            <span className="text-base font-bold tracking-tight">
              Hulu-Bedeje
            </span>
          </Link>

          <Link
            href="/"
            className="text-xs font-medium text-slate-300 transition hover:text-white"
          >
            Back to Home
          </Link>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0D1526]">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 text-white">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-xs">
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6h-5v6H4a1 1 0 01-1-1v-9.5z"
              />
            </svg>
          </span>
          <span className="text-base font-bold tracking-tight">Hulu-Bedeje</span>
        </Link>

        {/* Center Navigation */}
        <nav className="hidden items-center gap-7 md:flex">
          <Link href="/services" className={linkClass(pathname === "/services")}>
            Services
          </Link>
          <Link
            href="/artisans"
            className={linkClass(pathname === "/artisans")}
          >
            Find Artisans
          </Link>
          {session?.user && (
            <Link
              href="/dashboard"
              className={linkClass(pathname === "/dashboard")}
            >
              My Addresses
            </Link>
          )}
          <Link href="/#how-it-works" className={linkClass(false)}>
            How It Works
          </Link>
          {session?.user && (
            <Link
              href="/artisan"
              className={linkClass(pathname === "/artisan")}
            >
              Artisan Portal
            </Link>
          )}
          {session?.user?.role === "administrator" && (
            <Link
              href="/admin"
              className={linkClass(pathname === "/admin")}
            >
              Admin KYC
            </Link>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {isPending ? (
            <span className="text-xs text-slate-400">...</span>
          ) : session?.user ? (
            <>
              <div className="hidden text-right sm:block">
                <p className="text-xs font-medium text-white">
                  {session.user.name || session.user.email}
                </p>
                <p className="text-[11px] capitalize text-emerald-400">
                  {session.user.role || "customer"}
                </p>
              </div>
              <button
                onClick={handleSignOut}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:text-white"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Create Account
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="flex items-center justify-center gap-5 border-t border-slate-800 px-4 py-2 md:hidden">
        <Link href="/#services" className="text-xs font-medium text-slate-300 hover:text-white">
          Services
        </Link>
        <Link href="/#how-it-works" className="text-xs font-medium text-slate-300 hover:text-white">
          How It Works
        </Link>
        {session?.user && (
          <>
            <Link href="/dashboard" className="text-xs font-medium text-slate-300 hover:text-white">
              Addresses
            </Link>
            <Link href="/artisan" className="text-xs font-medium text-slate-300 hover:text-white">
              Artisan Portal
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
