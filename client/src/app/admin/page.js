"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";

export default function AdminKycPage() {
  const { data: session, isPending: sessionLoading } = useSession();

  const [statusFilter, setStatusFilter] = useState("pending");
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [processingId, setProcessingId] = useState(null);

  const isAdmin = session?.user?.role === "administrator";

  const loadApplications = useCallback(async () => {
    if (!session?.user || !isAdmin) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await api.getAdminKycList(statusFilter);
      setApplications(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load KYC applications.");
    } finally {
      setLoading(false);
    }
  }, [session?.user, isAdmin, statusFilter]);

  useEffect(() => {
    if (!sessionLoading) {
      loadApplications();
    }
  }, [sessionLoading, loadApplications]);

  const handleApprove = async (applicationId) => {
    setError("");
    setActionMessage("");
    setProcessingId(applicationId);
    try {
      await api.approveKyc(applicationId);
      setActionMessage("Artisan approved and verified in PostgreSQL.");
      await loadApplications();
    } catch (err) {
      setError(err.message || "Failed to approve application.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (applicationId) => {
    if (!rejectionReason.trim()) {
      setError("Please enter a rejection reason.");
      return;
    }
    setError("");
    setActionMessage("");
    setProcessingId(applicationId);
    try {
      await api.rejectKyc(applicationId, rejectionReason.trim());
      setActionMessage("Application rejected with feedback.");
      setRejectingId(null);
      setRejectionReason("");
      await loadApplications();
    } catch (err) {
      setError(err.message || "Failed to reject application.");
    } finally {
      setProcessingId(null);
    }
  };

  if (sessionLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] py-12">
        <div className="mx-auto max-w-6xl px-4 text-sm text-slate-500 sm:px-6">
          Loading session...
        </div>
      </div>
    );
  }

  if (!session?.user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] px-4 py-16">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs">
          <h1 className="text-xl font-extrabold text-slate-900">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Only accounts with the <code>administrator</code> role can review
            and approve artisan KYC applications.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-lg bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Admin KYC Approvals
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Review Ethiopian National ID and trade documents before verifying
              artisans.
            </p>
          </div>

          <div className="flex gap-2">
            {["pending", "approved", "rejected", "all"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition ${
                  statusFilter === st
                    ? "bg-[#2563EB] text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
            {error}
          </div>
        )}
        {actionMessage && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
            {actionMessage}
          </div>
        )}

        {loading ? (
          <div className="mt-6 space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : applications.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No {statusFilter === "all" ? "" : statusFilter} KYC applications
            found.
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {applications.map((app) => (
              <div
                key={app.applicationId}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-base font-bold text-slate-900">
                        {app.name}
                      </h2>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                        {app.category}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          app.status === "approved"
                            ? "bg-emerald-50 text-emerald-700"
                            : app.status === "rejected"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {app.email} &bull; {app.serviceArea} &bull;{" "}
                      {app.experienceYears} yrs exp &bull; National ID:{" "}
                      <span className="font-semibold text-slate-700">
                        {app.nationalIdNumber}
                      </span>
                    </p>
                  </div>

                  {app.status === "pending" && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={processingId === app.applicationId}
                        onClick={() => handleApprove(app.applicationId)}
                        className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                      >
                        Approve Artisan
                      </button>
                      <button
                        type="button"
                        disabled={processingId === app.applicationId}
                        onClick={() =>
                          setRejectingId(
                            rejectingId === app.applicationId
                              ? null
                              : app.applicationId
                          )
                        }
                        className="rounded-lg border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>

                {/* Document Links */}
                <div className="mt-4 flex flex-wrap gap-3 text-xs">
                  <a
                    href={app.idCardFrontUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 font-medium text-[#2563EB] hover:underline"
                  >
                    ID Front
                  </a>
                  {app.idCardBackUrl && (
                    <a
                      href={app.idCardBackUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 font-medium text-[#2563EB] hover:underline"
                    >
                      ID Back
                    </a>
                  )}
                  <a
                    href={app.residentialDocumentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 font-medium text-[#2563EB] hover:underline"
                  >
                    Residential Proof
                  </a>
                  {app.certificateUrl && (
                    <a
                      href={app.certificateUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 font-medium text-[#2563EB] hover:underline"
                    >
                      Trade Certificate
                    </a>
                  )}
                </div>

                {rejectingId === app.applicationId && (
                  <div className="mt-4 flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row">
                    <input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Reason for rejection (shown to artisan)..."
                      className="flex-1 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs outline-none"
                    />
                    <button
                      type="button"
                      disabled={processingId === app.applicationId}
                      onClick={() => handleReject(app.applicationId)}
                      className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      Confirm Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

