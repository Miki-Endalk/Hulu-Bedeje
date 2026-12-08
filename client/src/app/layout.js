import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import Navbar from "@/components/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Hulu-Bedeje | Trusted Home Maintenance in Addis Ababa",
  description:
    "Book background-checked electricians, plumbers, HVAC technicians, carpenters, painters, and cleaners with upfront ETB hourly rates.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-slate-900">
        <Navbar />
        <main className="flex-1">{children}</main>

        <footer className="bg-[#0D1526] text-slate-300">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-12">
            <div className="md:col-span-6">
              <Link href="/" className="flex items-center gap-2.5 text-white">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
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
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-400">
                Addis Ababa&apos;s structured home-maintenance marketplace
                connecting homeowners and property managers with KYC-verified
                artisans.
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-semibold tracking-wider text-white">
                Platform
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-400">
                <li>
                  <Link href="/#services" className="hover:text-white">
                    Service Categories
                  </Link>
                </li>
                <li>
                  <Link href="/#services" className="hover:text-white">
                    Find Verified Artisans
                  </Link>
                </li>
                <li>
                  <Link href="/#how-it-works" className="hover:text-white">
                    How It Works
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-semibold tracking-wider text-white">
                Accounts &amp; Help
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-400">
                <li>
                  <Link href="/login" className="hover:text-white">
                    Customer Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/artisan" className="hover:text-white">
                    Join as an Artisan
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-white">
                    Manage Addresses
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
