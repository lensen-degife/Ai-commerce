import type {
  Listing,
  ListingsResponse,
  PriceIndexResponse,
  ScamCheckResponse,
  SellerMe,
  SellerProfile,
  SellerStats,
} from "./types";

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) msg = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
    } catch {
      // ignore json parse error
    }
    throw new Error(msg);
  }
  return res.json();
}

export function getListings(params?: {
  product?: string;
  offer_type?: string;
  payment?: string;
  source?: string;
  q?: string;
  max_per_month?: number;
  sort?: "price_per_month" | "newest" | "trust";
  limit?: number;
  offset?: number;
}): Promise<ListingsResponse> {
  const q = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") q.set(k, String(v));
    });
  }
  const qs = q.toString();
  return req(`/listings${qs ? `?${qs}` : ""}`);
}

export function getListing(id: number | string): Promise<Listing> {
  return req(`/listings/${id}`);
}

export function getPriceIndex(): Promise<PriceIndexResponse> {
  return req("/stats/price-index");
}

export function scamCheck(text: string): Promise<ScamCheckResponse> {
  return req("/scam-check", { method: "POST", body: JSON.stringify({ text }) });
}

export function getSellerProfile(handle: string): Promise<SellerProfile> {
  return req(`/sellers/${encodeURIComponent(handle)}`);
}

export function createReport(body: {
  listing_id: number;
  reporter_id: string;
  promised_months: number;
  actual_months: number;
  note?: string;
}): Promise<{ seller_handle: string; seller_stats: SellerStats | null }> {
  return req("/reports", { method: "POST", body: JSON.stringify(body) });
}

export function registerSeller(handle: string, password: string) {
  return req("/auth/register", { method: "POST", body: JSON.stringify({ handle, password }) });
}

export function loginSeller(
  handle: string,
  password: string
): Promise<{ access_token: string; token_type: string; handle: string }> {
  return req("/auth/login", { method: "POST", body: JSON.stringify({ handle, password }) });
}

export function getMe(token: string): Promise<SellerMe> {
  return req("/auth/me", { headers: { Authorization: `Bearer ${token}` } });
}

export function getMyListings(token: string): Promise<{ items: Listing[] }> {
  return req("/my/listings", { headers: { Authorization: `Bearer ${token}` } });
}

export function createListing(
  token: string,
  body: {
    product: string;
    plan: string;
    months: number;
    price_etb: number;
    offer_type: string;
    payment_methods: string[];
    warranty_days: number;
    proof_url?: string;
  }
): Promise<Listing> {
  return req("/listings", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export function deleteListing(token: string, id: number): Promise<{ id: number; status: string }> {
  return req(`/listings/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function startClaim(
  token: string
): Promise<{ handle: string; code: string; instructions: string }> {
  return req("/claims", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function verifyClaimAuto(
  token: string
): Promise<{ handle: string; handle_verified: boolean; telegram_listings_linked: number }> {
  return req("/claims/verify", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function adminGetListings(
  adminToken: string,
  status = "pending"
): Promise<{ items: Listing[] }> {
  return req(`/admin/listings?status=${status}`, {
    headers: { "X-Admin-Token": adminToken },
  });
}

export function adminApproveListing(
  adminToken: string,
  id: number
): Promise<{ id: number; status: string }> {
  return req(`/admin/listings/${id}/approve`, {
    method: "POST",
    headers: { "X-Admin-Token": adminToken },
  });
}

export function adminRejectListing(
  adminToken: string,
  id: number
): Promise<{ id: number; status: string }> {
  return req(`/admin/listings/${id}/reject`, {
    method: "POST",
    headers: { "X-Admin-Token": adminToken },
  });
}

export function adminConfirmClaim(
  adminToken: string,
  handle: string
): Promise<{ handle: string; handle_verified: boolean; telegram_listings_linked: number }> {
  return req(`/admin/claims/${encodeURIComponent(handle)}/confirm`, {
    method: "POST",
    headers: { "X-Admin-Token": adminToken },
  });
}

export function adminVerifySeller(
  adminToken: string,
  handle: string
): Promise<{ handle: string; verified: boolean }> {
  return req(`/admin/sellers/${encodeURIComponent(handle)}/verify`, {
    method: "POST",
    headers: { "X-Admin-Token": adminToken },
  });
}

export function adminImportSample(adminToken: string): Promise<{
  imported: number;
  refreshed: number;
  skipped: number;
}> {
  return req("/admin/import-sample", {
    method: "POST",
    headers: { "X-Admin-Token": adminToken },
  });
}

export function adminImportPosts(
  adminToken: string,
  posts: Array<{ text: string; channel: string; message_url?: string; posted_at?: string }>
): Promise<{ imported: number; refreshed: number; skipped: number }> {
  return req("/admin/import", {
    method: "POST",
    headers: { "X-Admin-Token": adminToken },
    body: JSON.stringify({ posts }),
  });
}

export function adminExpire(adminToken: string): Promise<{ expired: number }> {
  return req("/admin/expire", {
    method: "POST",
    headers: { "X-Admin-Token": adminToken },
  });
}
