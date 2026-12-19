"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

const FIND_BUTTON_LABELS = {
  electrical: "Find Electricians",
  plumbing: "Find Plumbers",
  hvac: "Find HVAC Techs",
  carpentry: "Find Carpenters",
  painting: "Find Painters",
  cleaning: "Find Cleaners",
};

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
            d="M19 3H5a2 2 0 00-2 2v3a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zM12 10v4m0 0v7"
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

export default function ServicesPage() {
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [activeCategoryId, setActiveCategoryId] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError("");
      try {
        const [catRes, servRes] = await Promise.all([
          api.getCategories(),
          api.getServices(),
        ]);

        if (!active) return;
        setCategories(catRes?.data || []);
        setServices(servRes?.data || []);
      } catch (err) {
        if (!active) return;
        setError(
          err.message ||
            "Could not load categories and services from PostgreSQL."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  const filteredCategories =
    activeCategoryId === "all"
      ? categories
      : categories.filter((c) => c.id === activeCategoryId);

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Service Categories &amp; Specific Services
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Browse all {categories.length || 6} maintenance trades and review
            clear scope descriptions before requesting a KYC-verified artisan.
          </p>
        </div>

        {/* Filter Pills */}
        {!loading && !error && categories.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveCategoryId("all")}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeCategoryId === "all"
                  ? "bg-[#2563EB] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              All Categories ({categories.length})
            </button>

            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryId(cat.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  activeCategoryId === cat.id
                    ? "bg-[#2563EB] text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="mt-8 space-y-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-8 rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
            <h2 className="font-semibold">Unable to load live services</h2>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No active categories found in the database.
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {filteredCategories.map((cat) => {
              const categoryServices = services.filter(
                (s) => s.categoryId === cat.id
              );

              return (
                <section
                  key={cat.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
                >
                  {/* Category Header */}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                        <CategoryIcon slug={cat.slug} />
                      </span>
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">
                          {cat.name}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {cat.description}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/artisans?categoryId=${cat.id}`}
                      className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                    >
                      {FIND_BUTTON_LABELS[cat.slug] || `Find ${cat.name}`} &rarr;
                    </Link>
                  </div>

                  {/* Specific Services Grid */}
                  {categoryServices.length === 0 ? (
                    <div className="mt-5 rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                      No specific services seeded for {cat.name} yet.
                    </div>
                  ) : (
                    <div className="mt-5 grid gap-4 md:grid-cols-3">
                      {categoryServices.map((srv) => (
                        <div
                          key={srv.id}
                          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                        >
                          <div>
                            <h3 className="text-sm font-bold text-slate-900">
                              {srv.name}
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                              {srv.description}
                            </p>
                          </div>

                          {srv.typicalRateRange && (
                            <p className="mt-3 text-[11px] font-semibold text-[#2563EB]">
                              Typical: {srv.typicalRateRange}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

