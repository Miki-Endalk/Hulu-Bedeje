"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

const ADDIS_SUB_CITIES = [
  "Bole",
  "Yeka",
  "Kirkos",
  "Lideta",
  "Arada",
  "Addis Ketema",
  "Gullele",
  "Kolfe Keranio",
  "Nifas Silk-Lafto",
  "Akaky Kaliti",
  "Lemi Kura",
];

const HOW_IT_WORKS_STEPS = [
  {
    number: "1",
    title: "Choose Service",
    description:
      "Pick a trade category and save your Sub-City, Woreda, and landmark directions.",
  },
  {
    number: "2",
    title: "Request or Get Matched",
    description:
      "Select a KYC-verified artisan by hourly ETB rate, rating, and sub-city proximity.",
  },
  {
    number: "3",
    title: "Track Job Progress",
    description:
      "Follow clear status milestones from Confirmed to In-Progress and Completed.",
  },
  {
    number: "4",
    title: "Pay Offline & Review",
    description:
      "Settle directly via Cash, Telebirr, or CBE transfer, confirm on-platform, and rate.",
  },
];

function CategoryIcon({ slug }) {
  const iconProps = {
    className: "h-5 w-5 text-[#2563EB]",
    fill: "none",
    viewBox: "0 0 24 24",
    stroke: "currentColor",
    strokeWidth: 1.8,
  };

  switch (slug) {
    case "electrical":
      return (
        <svg {...iconProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12L13 2z"
          />
        </svg>
      );
    case "plumbing":
      return (
        <svg {...iconProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0L12 2.69z"
          />
        </svg>
      );
    case "hvac":
      return (
        <svg {...iconProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"
          />
        </svg>
      );
    case "carpentry":
      return (
        <svg {...iconProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"
          />
        </svg>
      );
    case "painting":
      return (
        <svg {...iconProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19 3H5a2 2 0 00-2 2v3a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zM12 10v4m0 0v7m0-7h0"
          />
        </svg>
      );
    default:
      return (
        <svg {...iconProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
          />
        </svg>
      );
  }
}

export default function HomePage() {
  const router = useRouter();
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubCity, setSelectedSubCity] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      setLoading(true);
      setError(null);
      try {
        const res = await api.getCategories();
        if (!active) return;
        setCategories(res?.data || []);
      } catch (err) {
        if (!active) return;
        setError(
          err.message ||
            "Could not load categories from the database. Make sure the backend server is running."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  const visibleCategories = selectedCategory
    ? categories.filter((c) => c.id === selectedCategory)
    : categories;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedCategory) params.set("categoryId", selectedCategory);
    if (selectedSubCity) params.set("subCity", selectedSubCity);
    const qs = params.toString();
    router.push(qs ? `/artisans?${qs}` : "/artisans");
  };

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left Content */}
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Addis Ababa &bull; 100% KYC-Verified
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              Trusted, Verified Home Maintenance in Addis Ababa
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
              Book background-checked electricians, plumbers, HVAC technicians,
              carpenters, painters, and cleaners with upfront ETB hourly rates
              and zero broker markups.
            </p>

            {/* Search / Filter Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="mt-7 flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-2 shadow-sm sm:flex-row sm:items-center"
            >
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Select Category"
                className="flex-1 rounded-lg bg-transparent px-3 py-2.5 text-sm text-slate-700 outline-none"
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <div className="hidden h-6 w-px bg-slate-200 sm:block" />

              <select
                value={selectedSubCity}
                onChange={(e) => setSelectedSubCity(e.target.value)}
                aria-label="Select Sub-City"
                className="flex-1 rounded-lg bg-transparent px-3 py-2.5 text-sm text-slate-700 outline-none"
              >
                <option value="">Select Sub-City</option>
                {ADDIS_SUB_CITIES.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Find a Verified Artisan
              </button>
            </form>

            {/* Artisan CTA + Offline Settlement Note */}
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <svg
                  className="h-4 w-4 text-slate-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                Join as an Artisan
              </Link>
              <span className="text-xs text-slate-500">
                Pay offline via Cash, Telebirr, or CBE transfer after job
                completion.
              </span>
            </div>
          </div>

          {/* Right Hero Image */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-md">
              <img
                src="/images/hero-technician.jpg"
                alt="Verified Ethiopian home maintenance technician"
                className="h-[340px] w-full object-cover object-top sm:h-[380px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Dark Trust Strip */}
      <section className="bg-[#0D1526] text-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-7 sm:px-6 md:grid-cols-3">
          <div className="flex items-start gap-3.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </span>
            <div>
              <h3 className="text-sm font-semibold">
                100% KYC-Verified Technicians
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                National ID &amp; trade credentials checked in-person.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                />
              </svg>
            </span>
            <div>
              <h3 className="text-sm font-semibold">
                Transparent Hourly Rates + No Broker Markups
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Clear ETB/hr pricing agreed before work begins.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-sky-400">
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </span>
            <div>
              <h3 className="text-sm font-semibold">Tracked End-to-End Jobs</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Milestone updates from request to offline settlement.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Home Maintenance Categories (100% from PostgreSQL) */}
      <section id="services" className="bg-[#F8FAFC] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Home Maintenance Categories
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                {categories.length > 0
                  ? `${categories.length} active trades serving homeowners and property managers across Addis Ababa.`
                  : "Core trades serving homeowners and property managers across Addis Ababa."}
              </p>
            </div>

            {selectedCategory ? (
              <button
                type="button"
                onClick={() => setSelectedCategory("")}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Show all categories &rarr;
              </button>
            ) : (
              <Link
                href="/services"
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                View all sub-services &rarr;
              </Link>
            )}
          </div>

          {loading ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white p-6"
                />
              ))}
            </div>
          ) : error ? (
            <div className="mt-8 rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
              <h3 className="font-semibold">
                Unable to load categories from database
              </h3>
              <p className="mt-1 text-sm">{error}</p>
            </div>
          ) : visibleCategories.length === 0 ? (
            <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No active categories found in the database.
            </div>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleCategories.map((cat) => {
                const count = Number(cat.verified_artisan_count ?? 0);
                const minRate =
                  cat.min_hourly_rate !== null &&
                  cat.min_hourly_rate !== undefined
                    ? Number(cat.min_hourly_rate)
                    : null;

                return (
                  <div
                    key={cat.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-2xs transition hover:border-blue-300 hover:shadow-sm"
                  >
                    <div>
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
                        <CategoryIcon slug={cat.slug} />
                      </span>
                      <h3 className="mt-4 text-lg font-bold text-slate-900">
                        {cat.name}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        {cat.description}
                      </p>
                    </div>

                    <p className="mt-5 text-xs font-semibold text-[#2563EB]">
                      {minRate !== null
                        ? `From ${minRate} ETB/hr • ${count} Verified Artisan${count === 1 ? "" : "s"}`
                        : `${count} Verified Artisan${count === 1 ? "" : "s"}`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* How Hulu-Bedeje Works */}
      <section id="how-it-works" className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            How Hulu-Bedeje Works
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Four straightforward steps from service selection to offline
            settlement.
          </p>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div
                key={step.number}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#2563EB] text-xs font-bold text-white">
                  {step.number}
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
