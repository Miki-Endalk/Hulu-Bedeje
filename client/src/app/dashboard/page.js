"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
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

export default function DashboardPage() {
  const { data: session, isPending: sessionLoading } = useSession();

  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    subCity: "Bole",
    neighborhood: "",
    description: "",
    latitude: "9.0054",
    longitude: "38.7636",
  });

  const isCustomer = !session?.user?.role || session.user.role === "customer";

  const fetchAddresses = useCallback(async () => {
    if (!session?.user || !isCustomer) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api.getMyAddresses();
      setAddresses(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load saved addresses.");
    } finally {
      setLoading(false);
    }
  }, [session?.user, isCustomer]);

  useEffect(() => {
    if (!sessionLoading) {
      fetchAddresses();
    }
  }, [sessionLoading, fetchAddresses]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
      },
      () => {
        setError("Unable to retrieve your GPS coordinates.");
      }
    );
  };

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      const res = await api.createAddress({
        subCity: form.subCity,
        neighborhood: form.neighborhood,
        description: form.description,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
      });

      setAddresses((prev) => [res.data, ...prev]);
      setForm((prev) => ({
        ...prev,
        neighborhood: "",
        description: "",
      }));
      setSuccess("Address saved to PostgreSQL.");
    } catch (err) {
      setError(err.message || "Failed to save address.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAddress = async (id) => {
    setError("");
    setSuccess("");
    setDeletingId(id);

    try {
      await api.deleteAddress(id);
      setAddresses((prev) => prev.filter((addr) => addr.id !== id));
      setSuccess("Address removed.");
    } catch (err) {
      setError(err.message || "Failed to delete address.");
    } finally {
      setDeletingId(null);
    }
  };

  if (sessionLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] py-12">
        <div className="mx-auto max-w-6xl px-4 text-sm text-slate-500 sm:px-6">
          Loading your session...
        </div>
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] px-4 py-16">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs">
          <h1 className="text-xl font-extrabold text-slate-900">
            Sign in required
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Please sign in to manage your saved Addis Ababa service addresses.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-lg bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              My Saved Addresses
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Signed in as{" "}
              <span className="font-semibold text-slate-800">
                {session.user.email}
              </span>{" "}
              &middot; Role:{" "}
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-[#2563EB]">
                {session.user.role || "customer"}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/artisans"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              Find Verified Artisans
            </Link>
            <Link
              href="/artisan"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {isCustomer ? "Apply as Artisan" : "Artisan Portal"}
            </Link>
          </div>
        </div>

        {!isCustomer ? (
          <div className="mt-8 rounded-2xl border border-blue-100 bg-[#F4F8FF] p-6 text-slate-800">
            <h2 className="text-base font-bold text-slate-900">
              Artisan Account Active
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Saved customer addresses (<code>/api/v1/addresses</code>) are
              scoped to <code>customer</code> accounts. Manage your trade
              profile and KYC status in the{" "}
              <Link
                href="/artisan"
                className="font-semibold text-[#2563EB] hover:underline"
              >
                Artisan Portal
              </Link>
              .
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-7 lg:grid-cols-12">
            {/* Add Address Form */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
                <h2 className="text-base font-bold text-slate-900">
                  Add New Service Address
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Provide your Sub-City, Woreda, and landmark directions for
                  artisan dispatch.
                </p>

                {error && (
                  <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                    {success}
                  </div>
                )}

                <form onSubmit={handleCreateAddress} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Sub-City
                    </label>
                    <select
                      value={form.subCity}
                      onChange={(e) =>
                        setForm({ ...form, subCity: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
                    >
                      {ADDIS_SUB_CITIES.map((sc) => (
                        <option key={sc} value={sc}>
                          {sc}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Neighborhood / Woreda
                    </label>
                    <input
                      type="text"
                      required
                      value={form.neighborhood}
                      onChange={(e) =>
                        setForm({ ...form, neighborhood: e.target.value })
                      }
                      placeholder="e.g. Bole Medhanialem / Woreda 03"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Landmark / Directions
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                      placeholder="e.g. Behind Friendship Building, 2nd floor, apt 4B"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Latitude
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={form.latitude}
                        onChange={(e) =>
                          setForm({ ...form, latitude: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Longitude
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={form.longitude}
                        onChange={(e) =>
                          setForm({ ...form, longitude: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB]"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    📍 Use my current GPS coordinates
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-lg bg-[#2563EB] py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    {submitting ? "Saving..." : "Save Address"}
                  </button>
                </form>
              </div>
            </div>

            {/* Saved Addresses List */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">
                    Saved Locations ({addresses.length})
                  </h2>
                  <button
                    onClick={fetchAddresses}
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Refresh
                  </button>
                </div>

                {loading ? (
                  <div className="mt-4 space-y-3">
                    {[1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-24 animate-pulse rounded-xl bg-slate-100"
                      />
                    ))}
                  </div>
                ) : addresses.length === 0 ? (
                  <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-8 text-center text-xs text-slate-500">
                    No addresses saved yet. Add your first Addis Ababa service
                    location on the left.
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                              {addr.subCity || addr.sub_city}
                            </span>
                            <span className="text-sm font-bold text-slate-900">
                              {addr.neighborhood}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                            {addr.description}
                          </p>
                          <p className="mt-1.5 text-[11px] text-slate-400">
                            GPS: {addr.latitude}, {addr.longitude}
                          </p>
                        </div>

                        <button
                          onClick={() => handleDeleteAddress(addr.id)}
                          disabled={deletingId === addr.id}
                          className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                        >
                          {deletingId === addr.id ? "Removing..." : "Delete"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
