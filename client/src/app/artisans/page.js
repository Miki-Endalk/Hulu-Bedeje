"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";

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

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function ArtisansContent() {
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  const [categories, setCategories] = useState([]);
  const [artisans, setArtisans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedArtisan, setSelectedArtisan] = useState(null);

  const [filters, setFilters] = useState({
    search: "",
    categoryId: searchParams.get("categoryId") || "",
    serviceArea: searchParams.get("subCity") || "",
    availableOnly: false,
  });

  useEffect(() => {
    let active = true;
    api
      .getCategories()
      .then((res) => {
        if (active) setCategories(res?.data || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const loadArtisans = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getArtisans(filters);
      setArtisans(res?.data || []);
    } catch (err) {
      setError(
        err.message || "Unable to load verified artisans from PostgreSQL."
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadArtisans();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadArtisans]);

  const handleReset = () => {
    setFilters({
      search: "",
      categoryId: "",
      serviceArea: "",
      availableOnly: false,
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              KYC-Verified Artisans in Addis Ababa
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Only technicians who have completed in-person National ID and
              trade verification appear here.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-500">
            Showing {artisans.length} verified artisan
            {artisans.length === 1 ? "" : "s"}
          </p>
        </div>

        {/* Main Layout: Sidebar + Grid */}
        <div className="mt-8 grid gap-7 lg:grid-cols-12">
          {/* Filters Sidebar */}
          <aside className="lg:col-span-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Filters</h2>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Reset all
                </button>
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Search
                  </label>
                  <input
                    type="text"
                    value={filters.search}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, search: e.target.value }))
                    }
                    placeholder="Name or skill..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Trade Category
                  </label>
                  <select
                    value={filters.categoryId}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        categoryId: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#2563EB]"
                  >
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Service Area / Sub-City
                  </label>
                  <select
                    value={filters.serviceArea}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        serviceArea: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#2563EB]"
                  >
                    <option value="">All Sub-Cities</option>
                    {ADDIS_SUB_CITIES.map((sc) => (
                      <option key={sc} value={sc}>
                        {sc}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-between pt-1">
                  <span className="text-xs font-semibold text-slate-700">
                    Available Now
                  </span>
                  <input
                    type="checkbox"
                    checked={filters.availableOnly}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        availableOnly: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                  />
                </label>
              </div>
            </div>
          </aside>

          {/* Artisans Grid */}
          <div className="lg:col-span-9">
            {loading ? (
              <div className="grid gap-5 md:grid-cols-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
                <h2 className="font-semibold">Unable to load artisans</h2>
                <p className="mt-1 text-sm">{error}</p>
              </div>
            ) : artisans.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <h2 className="text-base font-bold text-slate-900">
                  No verified artisans match these filters yet
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Only KYC-verified artisans approved by our team appear here.
                </p>
                <div className="mt-5 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Reset Filters
                  </button>
                  <Link
                    href="/artisan"
                    className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Join as an Artisan
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {artisans.map((artisan) => {
                  const isAvailable =
                    artisan.availability_status === "available";

                  return (
                    <div
                      key={artisan.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-blue-300 hover:shadow-sm"
                    >
                      <div>
                        {/* Top row */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            {artisan.image ? (
                              <img
                                src={artisan.image}
                                alt={artisan.name}
                                className="h-12 w-12 rounded-full object-cover"
                              />
                            ) : (
                              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600">
                                {getInitials(artisan.name)}
                              </span>
                            )}
                            <div>
                              <h3 className="text-sm font-bold text-slate-900">
                                {artisan.name}
                              </h3>
                              <p className="text-xs text-slate-500">
                                {artisan.category_name} &bull;{" "}
                                {artisan.experience_years} yrs exp
                              </p>
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Verified Artisan
                          </span>
                        </div>

                        {/* Middle metadata */}
                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                          <span className="text-slate-600">
                            📍 {artisan.service_area}
                          </span>
                          <span className="font-bold text-slate-900">
                            {Number(artisan.hourly_rate)} ETB/hr
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="text-slate-700">
                            <span className="text-amber-500">★</span>{" "}
                            <span className="font-semibold">
                              {artisan.rating}
                            </span>{" "}
                            <span className="text-slate-500">
                              ({artisan.review_count} reviews)
                            </span>
                          </span>
                          <span
                            className={`font-medium capitalize ${
                              isAvailable
                                ? "text-emerald-600"
                                : "text-slate-500"
                            }`}
                          >
                            ●{" "}
                            {isAvailable
                              ? "Available Now"
                              : artisan.availability_status}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <Link
                          href={`/artisans/${artisan.id}`}
                          className="rounded-lg border border-slate-200 py-2 text-center text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          View Profile
                        </Link>
                        <Link
                          href={
                            session?.user
                              ? `/dashboard?artisanId=${artisan.id}`
                              : "/login"
                          }
                          className="rounded-lg bg-[#2563EB] py-2 text-center text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                          Book Now
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Artisan Profile Modal */}
      {selectedArtisan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {selectedArtisan.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedArtisan.category_name} &bull;{" "}
                  {selectedArtisan.experience_years} yrs experience
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedArtisan(null)}
                className="text-sm text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              {selectedArtisan.bio || "No bio provided yet."}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
              <div>
                <p className="text-slate-500">Service Area</p>
                <p className="font-semibold text-slate-900">
                  {selectedArtisan.service_area}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Hourly Rate</p>
                <p className="font-semibold text-slate-900">
                  {Number(selectedArtisan.hourly_rate)} ETB/hr
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedArtisan(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
              <Link
                href={
                  session?.user
                    ? `/dashboard?artisanId=${selectedArtisan.id}`
                    : "/login"
                }
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
              >
                Book Now
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ArtisansPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">
          Loading verified artisans...
        </div>
      }
    >
      <ArtisansContent />
    </Suspense>
  );
}

