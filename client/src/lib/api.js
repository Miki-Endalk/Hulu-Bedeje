import { API_BASE_URL } from "./auth-client";

/**
 * Sends an authenticated JSON request to the Hulu-Bedeje Express API.
 * Always includes credentials so Better Auth session cookies are forwarded.
 */
async function apiRequest(path, options = {}) {
  const { headers, body, ...rest } = options;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || (payload && payload.success === false)) {
    const error = new Error(
      payload?.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.code = payload?.code || "API_ERROR";
    throw error;
  }

  return payload;
}

export const api = {
  // Health
  getHealth: () => apiRequest("/api/v1/health"),

  // Categories & Services
  getCategories: () => apiRequest("/api/categories"),
  getCategoryById: (id) => apiRequest(`/api/categories/${id}`),
  getServices: (categoryId) =>
    apiRequest(
      categoryId
        ? `/api/v1/services?categoryId=${encodeURIComponent(categoryId)}`
        : "/api/v1/services"
    ),

  // Customer Addresses
  getMyAddresses: () => apiRequest("/api/v1/addresses"),
  createAddress: (data) =>
    apiRequest("/api/v1/addresses", {
      method: "POST",
      body: data,
    }),
  deleteAddress: (id) =>
    apiRequest(`/api/v1/addresses/${id}`, {
      method: "DELETE",
    }),

  // Artisans
  getArtisans: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.categoryId) params.set("categoryId", filters.categoryId);
    if (filters.serviceArea) params.set("serviceArea", filters.serviceArea);
    if (filters.availableOnly) params.set("availableOnly", "true");
    if (filters.search) params.set("search", filters.search);
    const qs = params.toString();
    return apiRequest(qs ? `/api/artisans?${qs}` : "/api/artisans");
  },
  getArtisanById: (id) => apiRequest(`/api/artisans/${id}`),
  createArtisan: (data) =>
    apiRequest("/api/artisans", {
      method: "POST",
      body: data,
    }),
  getMyArtisanProfile: () => apiRequest("/api/artisans/me"),
  updateMyArtisanProfile: (data) =>
    apiRequest("/api/artisans/me", {
      method: "PATCH",
      body: data,
    }),

  // KYC
  submitKyc: (data) =>
    apiRequest("/api/v1/kyc", {
      method: "POST",
      body: data,
    }),
  getMyKyc: () => apiRequest("/api/v1/kyc/me"),

  // Admin KYC Approvals
  getAdminKycList: (status = "pending") =>
    apiRequest(`/api/v1/admin/kyc?status=${encodeURIComponent(status)}`),
  approveKyc: (id) =>
    apiRequest(`/api/v1/admin/kyc/${id}/approve`, {
      method: "PATCH",
    }),
  rejectKyc: (id, rejectionReason) =>
    apiRequest(`/api/v1/admin/kyc/${id}/reject`, {
      method: "PATCH",
      body: { rejectionReason },
    }),
};

