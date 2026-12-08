"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { authClient, useSession } from "@/lib/auth-client";

const AVAILABILITY_OPTIONS = [
  { value: "available", label: "Available", color: "bg-emerald-100 text-emerald-800" },
  { value: "busy", label: "Busy", color: "bg-amber-100 text-amber-800" },
  { value: "offline", label: "Offline", color: "bg-slate-200 text-slate-700" },
  { value: "unavailable", label: "Unavailable", color: "bg-rose-100 text-rose-800" },
];

export default function ArtisanPortalPage() {
  const { data: session, isPending: sessionLoading } = useSession();

  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Registration form state
  const [regForm, setRegForm] = useState({
    category_id: "",
    service_area: "",
    experience_years: 1,
    bio: "",
  });

  // Update form state
  const [editForm, setEditForm] = useState({
    service_area: "",
    experience_years: 0,
    bio: "",
    availability_status: "available",
  });

  const loadData = useCallback(async () => {
    if (!session?.user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const catRes = await api.getCategories();
      const cats = catRes.data || [];
      setCategories(cats);
      if (cats.length > 0) {
        setRegForm((prev) => ({
          ...prev,
          category_id: prev.category_id || cats[0].id,
        }));
      }

      if (session.user.role === "artisan") {
        const profileRes = await api.getMyArtisanProfile();
        const artisan = profileRes.data;
        setProfile(artisan);
        setEditForm({
          service_area: artisan.service_area || "",
          experience_years: artisan.experience_years ?? 0,
          bio: artisan.bio || "",
          availability_status: artisan.availability_status || "available",
        });
      } else {
        setProfile(null);
      }
    } catch (err) {
      if (err.status !== 404) {
        setError(err.message || "Failed to load artisan data.");
      }
    } finally {
      setLoading(false);
    }
  }, [session?.user]);

  useEffect(() => {
    if (!sessionLoading) {
      loadData();
    }
  }, [sessionLoading, loadData]);

  const handleRegisterArtisan = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      const res = await api.createArtisan({
        category_id: regForm.category_id,
        service_area: regForm.service_area,
        experience_years: Number(regForm.experience_years),
        bio: regForm.bio,
      });

      setProfile(res.data);
      setEditForm({
        service_area: res.data.service_area || "",
        experience_years: res.data.experience_years ?? 0,
        bio: res.data.bio || "",
        availability_status: res.data.availability_status || "available",
      });
      await authClient.getSession();
      setSuccess("Artisan profile created! Your account role is now Artisan.");
    } catch (err) {
      setError(err.message || "Failed to create artisan profile.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      const res = await api.updateMyArtisanProfile({
        service_area: editForm.service_area,
        experience_years: Number(editForm.experience_years),
        bio: editForm.bio,
        availability_status: editForm.availability_status,
      });

      setProfile(res.data);
      setSuccess("Artisan profile updated in PostgreSQL.");
    } catch (err) {
      setError(err.message || "Failed to update artisan profile.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sessionLoading || loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-slate-500">
        Loading Artisan Portal...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <h1 className="text-xl font-bold text-slate-900">Sign in required</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to register as an artisan or manage your profile.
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
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">Artisan Portal</h1>
      <p className="mt-1 text-sm text-slate-600">
        {profile
          ? "Manage your live artisan profile and availability."
          : "Register your trade to start receiving jobs on Hulu-Bedeje."}
      </p>

      {error && (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {success && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {!profile ? (
        <form
          onSubmit={handleRegisterArtisan}
          className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <h2 className="text-lg font-semibold text-slate-900">
            Create Artisan Profile
          </h2>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Primary Service Category
            </label>
            <select
              required
              value={regForm.category_id}
              onChange={(e) =>
                setRegForm({ ...regForm, category_id: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Service Area (e.g. Bole, Yeka, Kirkos)
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={regForm.service_area}
              onChange={(e) =>
                setRegForm({ ...regForm, service_area: e.target.value })
              }
              placeholder="Bole & Yeka"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Years of Experience
            </label>
            <input
              type="number"
              min={0}
              required
              value={regForm.experience_years}
              onChange={(e) =>
                setRegForm({
                  ...regForm,
                  experience_years: parseInt(e.target.value || "0", 10),
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Short Bio
            </label>
            <textarea
              rows={3}
              value={regForm.bio}
              onChange={(e) => setRegForm({ ...regForm, bio: e.target.value })}
              placeholder="Describe your tools, certifications, and specialties..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {submitting ? "Creating Profile..." : "Register as Artisan"}
          </button>
        </form>
      ) : (
        <div className="mt-6 space-y-6">
          {/* Live Stats Card */}
          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:grid-cols-4">
            <div>
              <p className="text-xs text-slate-500">Verification</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {profile.is_verified ? "Verified" : "Pending KYC"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Rating</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {profile.rating} ★ ({profile.review_count})
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Hourly Rate</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {profile.hourly_rate || "300.00"} ETB
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <span className="mt-1 inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-700">
                {profile.availability_status}
              </span>
            </div>
          </div>

          {/* Edit Form */}
          <form
            onSubmit={handleUpdateProfile}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              Update Profile
            </h2>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Availability Status
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setEditForm({ ...editForm, availability_status: opt.value })
                    }
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      editForm.availability_status === opt.value
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Service Area
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={editForm.service_area}
                onChange={(e) =>
                  setEditForm({ ...editForm, service_area: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Experience (Years)
              </label>
              <input
                type="number"
                min={0}
                required
                value={editForm.experience_years}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    experience_years: parseInt(e.target.value || "0", 10),
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Bio
              </label>
              <textarea
                rows={3}
                value={editForm.bio}
                onChange={(e) =>
                  setEditForm({ ...editForm, bio: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitting ? "Saving Changes..." : "Save Profile Changes"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

