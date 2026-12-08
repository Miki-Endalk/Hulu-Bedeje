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
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500">
        Loading your session...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <h1 className="text-xl font-bold text-slate-900">Sign in required</h1>
          <p className="mt-2 text-sm text-slate-600">
            Please sign in to view and manage your saved addresses.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Customer Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <span className="font-medium">{session.user.email}</span>{" "}
            &middot; Role:{" "}
            <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold capitalize text-emerald-700">
              {session.user.role || "customer"}
            </span>
          </p>
        </div>

        <Link
          href="/artisan"
          className="rounded-lg border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
        >
          {isCustomer ? "Become an Artisan" : "Open Artisan Portal"}
        </Link>
      </div>

      {!isCustomer ? (
        <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
          <h2 className="font-semibold">Artisan Account Active</h2>
          <p className="mt-1 text-sm">
            The saved-addresses endpoint (<code>/api/v1/addresses</code>) is
            restricted to accounts with the <code>customer</code> role. Manage
            your artisan profile in the{" "}
            <Link href="/artisan" className="font-semibold underline">
              Artisan Portal
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Add Address Form */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-lg font-semibold text-slate-900">
                Add New Address
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Saved directly to PostgreSQL via{" "}
                <code>POST /api/v1/addresses</code>
              </p>

              {error && (
                <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {error}
                </div>
              )}
              {success && (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                  {success}
                </div>
              )}

              <form onSubmit={handleCreateAddress} className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Sub-city
                  </label>
                  <select
                    value={form.subCity}
                    onChange={(e) =>
                      setForm({ ...form, subCity: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  >
                    {ADDIS_SUB_CITIES.map((sc) => (
                      <option key={sc} value={sc}>
                        {sc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Neighborhood / Woreda
                  </label>
                  <input
                    type="text"
                    required
                    value={form.neighborhood}
                    onChange={(e) =>
                      setForm({ ...form, neighborhood: e.target.value })
                    }
                    placeholder="e.g. Bole Medhanialem"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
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
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600">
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
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">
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
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  className="text-xs font-medium text-emerald-700 hover:underline"
                >
                  Use my current GPS coordinates
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Save Address"}
                </button>
              </form>
            </div>
          </div>

          {/* Saved Addresses List */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">
                  Saved Addresses ({addresses.length})
                </h2>
                <button
                  onClick={fetchAddresses}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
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
                <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  No addresses saved yet. Add your first service location on the
                  left.
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            {addr.subCity || addr.sub_city}
                          </span>
                          <span className="text-sm font-semibold text-slate-900">
                            {addr.neighborhood}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-600">
                          {addr.description}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Coordinates: {addr.latitude}, {addr.longitude}
                        </p>
                      </div>

                      <button
                        onClick={() => handleDeleteAddress(addr.id)}
                        disabled={deletingId === addr.id}
                        className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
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
  );
}

