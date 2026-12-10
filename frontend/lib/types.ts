export type Product = "ChatGPT" | "Claude" | "Copilot" | "Gemini";
export type OfferType = "own_account" | "shared_account" | "provided_account" | "unknown";

export interface Flag {
  code: string;
  level: "high" | "medium" | "low" | "good";
  label: string;
}

export interface SellerStats {
  reports: number;
  avg_promised_months: number;
  avg_actual_months: number;
  delivery_ratio: number;
}

export interface Listing {
  id: number;
  source: "telegram" | "seller_upload";
  channel: string | null;
  message_url: string | null;
  seller_id: number | null;
  seller_handle: string;
  contact_handle: string | null;
  title: string | null;
  product: Product;
  plan: string;
  months: number;
  price_etb: number;
  currency: "ETB" | "USD";
  price_original: number | null;
  offer_type: OfferType;
  payment_methods: string[];
  warranty_days: number;
  proof_url: string | null;
  status: "pending" | "live" | "rejected" | "expired" | "removed";
  confidence: number | null;
  posted_at: string;
  created_at: string;
  seller_verified: boolean;
  seller_handle_verified: boolean;
  price_per_month_etb: number;
  official_monthly_etb: number;
  percent_of_official: number | null;
  flags: Flag[];
  seller_stats: SellerStats | null;
  trust_score: number;
}

export interface ListingsResponse {
  total: number;
  limit: number;
  offset: number;
  items: Listing[];
}

export interface PriceIndexProduct {
  listings: number;
  min: number;
  median: number;
  max: number;
  official_monthly_etb: number;
}

export interface PriceIndexResponse {
  usd_rate_etb: number;
  products: Record<string, PriceIndexProduct>;
}

export interface ScamCheckReason {
  level: "high" | "medium" | "low" | "good";
  message: string;
}

export interface ScamCheckResponse {
  risk: "high" | "medium" | "low";
  score: number;
  reasons: ScamCheckReason[];
  parsed: Record<string, unknown>;
}

export interface SellerProfile {
  handle: string;
  registered: boolean;
  verified: boolean;
  handle_verified: boolean;
  live_listings: number;
  stats: SellerStats | null;
}

export interface SellerMe {
  id: number;
  handle: string;
  handle_verified: boolean;
  verified: boolean;
  created_at: string;
}
