"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { authClient, useSession } from "@/lib/auth-client";

const AVAILABILITY_OPTIONS = [
  { value: "available", label: "Available" },
  { value: "busy", label: "Busy" },
  { value: "offline", label: "Offline" },
  { value: "unavailable", label: "Unavailable" },
];

export default function ArtisanPortalPage() {
  const { data: session, isPending: sessionLoading } = useSession();

  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [kycSubmitting, setKycSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Step 1: Artisan profile registration
  const [regForm, setRegForm] = useState({
    category_id: "",
    service_area: "",
    experience_years: 1,
    bio: "",
  });

  // Step 2: KYC submission
  const [kycForm, setKycForm] = useState({
    nationalIdNumber: "",
    idCardFrontUrl: "",
    idCardBackUrl: "",
    residentialDocumentUrl: "",
    certificateUrl: "",
  });

  // Step 3: Profile update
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
      setSuccess(
        "Artisan profile created! Next, submit your KYC documents below for Admin verification."
      );
    } catch (err) {
      setError(err.message || "Failed to create artisan profile.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitKyc = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setKycSubmitting(true);

    try {
      await api.submitKyc(kycForm);
      await loadData();
      setSuccess(
        "KYC application submitted! An administrator will review your documents."
      );
    } catch (err) {
      setError(err.message || "Failed to submit KYC application.");
    } finally {
      setKycSubmitting(false);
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

      setProfile((prev) => ({ ...prev, ...res.data }));
      setSuccess("Artisan profile updated in PostgreSQL.");
    } catch (err) {
      setError(err.message || "Failed to update artisan profile.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sessionLoading || loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] py-12">
        <div className="mx-auto max-w-5xl px-4 text-sm text-slate-500 sm:px-6">
          Loading Artisan Portal...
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
            Sign in or create an account to register as an artisan and submit
            KYC verification.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login"
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const kycStatus = profile?.kyc_status || (profile?.is_verified ? "approved" : "none");

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Artisan Portal &amp; KYC Verification
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {profile
                ? "Manage your trade profile, availability, and KYC verification status."
                : "Register your trade and submit National ID & credentials for Admin approval."}
            </p>
          </div>

          {profile?.is_verified && (
            <Link
              href={`/artisans/${profile.id}`}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#2563EB] transition hover:bg-slate-50"
            >
              View Public Profile &rarr;
            </Link>
          )}
        </div>

        {/* Onboarding Progress Strip */}
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-semibold text-[#2563EB]">Step 1</p>
            <p className="mt-0.5 text-sm font-bold text-slate-900">
              Trade Profile {profile ? "✓" : ""}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Category, service area &amp; experience
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-semibold text-[#2563EB]">Step 2</p>
            <p className="mt-0.5 text-sm font-bold text-slate-900">
              KYC Documents{" "}
              {kycStatus === "pending" || kycStatus === "approved" ? "✓" : ""}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              National ID &amp; residential proof
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-semibold text-[#2563EB]">Step 3</p>
            <p className="mt-0.5 text-sm font-bold text-slate-900">
              Admin Approval {profile?.is_verified ? "✓" : ""}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {profile?.is_verified
                ? "Verified & listed publicly"
                : "Required before appearing publicly"}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
            {success}
          </div>
        )}

        {!profile ? (
          <form
            onSubmit={handleRegisterArtisan}
            className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Step 1: Create Artisan Profile
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Primary Service Category
                </label>
                <select
                  required
                  value={regForm.category_id}
                  onChange={(e) =>
                    setRegForm({ ...regForm, category_id: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2563EB]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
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
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Service Area (e.g. Bole &amp; Yeka Sub-Cities)
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={regForm.service_area}
                onChange={(e) =>
                  setRegForm({ ...regForm, service_area: e.target.value })
                }
                placeholder="Bole, Woreda 03 & Yeka"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Short Bio &amp; Specialties
              </label>
              <textarea
                rows={3}
                value={regForm.bio}
                onChange={(e) =>
                  setRegForm({ ...regForm, bio: e.target.value })
                }
                placeholder="Describe your tools, certifications, and specialties..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2563EB]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#2563EB] py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting
                ? "Creating Profile..."
                : "Continue to KYC Verification"}
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Live Stats Card */}
            <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:grid-cols-4">
              <div>
                <p className="text-[11px] text-slate-500">Verification Status</p>
                <span
                  className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    profile.is_verified
                      ? "bg-emerald-50 text-emerald-700"
                      : kycStatus === "pending"
                        ? "bg-amber-50 text-amber-700"
                        : kycStatus === "rejected"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {profile.is_verified
                    ? "Verified Artisan"
                    : kycStatus === "pending"
                      ? "Pending Admin Review"
                      : kycStatus === "rejected"
                        ? "KYC Rejected"
                        : "KYC Required"}
                </span>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Rating</p>
                <p className="mt-1 text-lg font-extrabold text-slate-900">
                  ★ {profile.rating} ({profile.review_count})
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Hourly Rate</p>
                <p className="mt-1 text-lg font-extrabold text-slate-900">
                  {profile.hourly_rate || "300.00"} ETB/hr
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Availability</p>
                <p className="mt-1 text-sm font-bold capitalize text-slate-900">
                  {profile.availability_status}
                </p>
              </div>
            </div>

            {/* KYC Verification Section */}
            {!profile.is_verified && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Step 2: KYC Verification Submission
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Submit your Ethiopian National ID and trade credentials
                      for Administrator approval.
                    </p>
                  </div>
                </div>

                {kycStatus === "pending" ? (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
                    Your KYC application is currently{" "}
                    <strong>pending administrator review</strong>. Once
                    approved, your profile will be marked{" "}
                    <code>Verified Artisan</code> and appear on the public Find
                    Artisans directory.
                  </div>
                ) : (
                  <>
                    {kycStatus === "rejected" && (
                      <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
                        <strong>Previous application rejected:</strong>{" "}
                        {profile.kyc_rejection_reason ||
                          "Please update your documents and resubmit."}
                      </div>
                    )}

                    <form onSubmit={handleSubmitKyc} className="mt-5 space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            National ID Number *
                          </label>
                          <input
                            type="text"
                            required
                            value={kycForm.nationalIdNumber}
                            onChange={(e) =>
                              setKycForm({
                                ...kycForm,
                                nationalIdNumber: e.target.value,
                              })
                            }
                            placeholder="ETH-10293847"
                            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563EB]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Residential Proof Document URL *
                          </label>
                          <input
                            type="url"
                            required
                            value={kycForm.residentialDocumentUrl}
                            onChange={(e) =>
                              setKycForm({
                                ...kycForm,
                                residentialDocumentUrl: e.target.value,
                              })
                            }
                            placeholder="https://..."
                            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563EB]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            National ID Front Photo URL *
                          </label>
                          <input
                            type="url"
                            required
                            value={kycForm.idCardFrontUrl}
                            onChange={(e) =>
                              setKycForm({
                                ...kycForm,
                                idCardFrontUrl: e.target.value,
                              })
                            }
                            placeholder="https://..."
                            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563EB]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            National ID Back Photo URL
                          </label>
                          <input
                            type="url"
                            value={kycForm.idCardBackUrl}
                            onChange={(e) =>
                              setKycForm({
                                ...kycForm,
                                idCardBackUrl: e.target.value,
                              })
                            }
                            placeholder="https://... (optional)"
                            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563EB]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Trade Certificate / TVET License URL
                        </label>
                        <input
                          type="url"
                          value={kycForm.certificateUrl}
                          onChange={(e) =>
                            setKycForm({
                              ...kycForm,
                              certificateUrl: e.target.value,
                            })
                          }
                          placeholder="https://... (optional)"
                          className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563EB]"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={kycSubmitting}
                        className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                      >
                        {kycSubmitting
                          ? "Submitting KYC..."
                          : "Submit KYC for Admin Approval"}
                      </button>
                    </form>
                  </>
                )}
              </section>
            )}

            {/* Profile Edit Form */}
            <form
              onSubmit={handleUpdateProfile}
              className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8"
            >
              <h2 className="text-lg font-bold text-slate-900">
                Update Trade Profile
              </h2>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Availability Status
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {AVAILABILITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setEditForm({
                          ...editForm,
                          availability_status: opt.value,
                        })
                      }
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        editForm.availability_status === opt.value
                          ? "border-[#2563EB] bg-[#F4F8FF] text-[#2563EB]"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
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
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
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
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Bio
                </label>
                <textarea
                  rows={3}
                  value={editForm.bio}
                  onChange={(e) =>
                    setEditForm({ ...editForm, bio: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563EB]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#2563EB] py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? "Saving Changes..." : "Save Profile Changes"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
