"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function StarRow({ rating }) {
  const rounded = Math.round(Number(rating) || 0);
  return (
    <div className="flex items-center gap-0.5 text-amber-400">
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          className={star <= rounded ? "text-amber-400" : "text-slate-300"}
        >
          ★
        </span>
      ))}
    </div>
  );
}

function ArtisanProfileContent() {
  const { id } = useParams();
  const { data: session } = useSession();

  const [artisan, setArtisan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError("");
      try {
        const res = await api.getArtisanById(id);
        if (!active) return;
        setArtisan(res?.data || null);
      } catch (err) {
        if (!active) return;
        setError(err.message || "Unable to load artisan profile.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] py-10">
        <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6">
          <div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          <div className="grid gap-6 md:grid-cols-12">
            <div className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white md:col-span-7" />
            <div className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white md:col-span-5" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !artisan) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] py-12">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <Link
            href="/artisans"
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            &larr; Back to Verified Artisans
          </Link>
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
            <h1 className="text-base font-bold">Artisan profile unavailable</h1>
            <p className="mt-1 text-sm">
              {error || "This verified artisan could not be found."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isAvailable = artisan.availability_status === "available";
  const specialties = artisan.specialties || [];
  const reviews = artisan.reviews || [];

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Back link */}
        <Link
          href="/artisans"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
        >
          &larr; Back to Verified Artisans
        </Link>

        {/* Top Profile Header Card */}
        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4 sm:items-center">
              {artisan.image ? (
                <img
                  src={artisan.image}
                  alt={artisan.name}
                  className="h-16 w-16 rounded-full object-cover"
                />
              ) : (
                <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-slate-100 text-lg font-bold text-slate-700">
                  {getInitials(artisan.name)}
                </span>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                    {artisan.name}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Verified Artisan
                  </span>
                </div>

                <p className="mt-1 text-sm text-slate-600">
                  {artisan.category_name} &bull; {artisan.experience_years} yrs
                  experience
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span>📍 {artisan.service_area}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                      isAvailable
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    ● {isAvailable ? "Available Now" : artisan.availability_status}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-start gap-2.5 sm:items-end">
              <div className="sm:text-right">
                <p className="text-[11px] font-medium text-slate-500">
                  Standard Hourly Rate
                </p>
                <p className="text-2xl font-extrabold text-slate-900">
                  {Number(artisan.hourly_rate).toFixed(2)} ETB/hr
                </p>
              </div>
              <Link
                href={
                  session?.user
                    ? `/dashboard?artisanId=${artisan.id}`
                    : "/login"
                }
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                Request Booking
              </Link>
            </div>
          </div>
        </section>

        {/* Middle 2-Column Section */}
        <div className="mt-6 grid gap-6 md:grid-cols-12">
          {/* Bio & Experience */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs md:col-span-7">
            <h2 className="text-base font-bold text-slate-900">
              Bio &amp; Experience
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              {artisan.bio ||
                `${artisan.category_name} specialist serving ${artisan.service_area} with ${artisan.experience_years} years of experience.`}
            </p>

            <div className="mt-6 grid gap-6 border-t border-slate-100 pt-5 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-bold text-slate-900">
                  Core Specialties
                </h3>
                {specialties.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    {artisan.category_name} services
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2 text-xs text-slate-600">
                    {specialties.map((s) => (
                      <li key={s.id} className="flex items-start gap-2">
                        <span className="mt-0.5 text-emerald-600">✓</span>
                        <span>{s.name}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="text-xs font-bold text-slate-900">
                  Offline Settlement Accepted
                </h3>
                <ul className="mt-2.5 space-y-2 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <span className="text-[#2563EB]">💵</span>
                    <span>Cash on Completion</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-[#2563EB]">📱</span>
                    <span>Telebirr Direct Transfer</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-[#2563EB]">🏦</span>
                    <span>CBE Bank Transfer</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* Trust & Ratings */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs md:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Trust &amp; Ratings
              </h2>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                ★ {artisan.rating} / 5.0
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                <p className="text-[11px] text-slate-500">Completed Jobs</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {artisan.completed_jobs_count ?? 0}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                <p className="text-[11px] text-slate-500">Verified Reviews</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {artisan.review_count ?? reviews.length}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-900">
              <span className="mt-0.5 text-emerald-700">🛡️</span>
              <span>
                Identity and trade credentials verified by Hulu-Bedeje Addis
                Ababa operations. Private ID documents are never shared
                publicly.
              </span>
            </div>
          </section>
        </div>

        {/* Customer Reviews */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Customer Reviews ({reviews.length})
            </h2>
            <span className="text-xs text-slate-500">
              Verified completed bookings
            </span>
          </div>

          {reviews.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
              No customer reviews recorded for this artisan yet.
            </div>
          ) : (
            <div className="mt-5 divide-y divide-slate-100">
              {reviews.map((rev) => (
                <div key={rev.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-bold text-slate-900">
                        {rev.reviewer_name}
                      </span>
                      {(rev.sub_city || rev.neighborhood) && (
                        <span className="ml-2 text-xs text-slate-500">
                          &bull; {[rev.sub_city, rev.neighborhood].filter(Boolean).join(", ")}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">
                      {formatDate(rev.created_at)}
                    </span>
                  </div>

                  <div className="mt-1">
                    <StarRow rating={rev.rating} />
                  </div>

                  {rev.comment && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {rev.comment}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function ArtisanProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] py-10">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 text-sm text-slate-500">
            Loading artisan profile...
          </div>
        </div>
      }
    >
      <ArtisanProfileContent />
    </Suspense>
  );
}
