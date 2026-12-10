import Link from "next/link";
import type { Listing } from "@/lib/types";
import { ProductLogo } from "./ProductLogo";

const OFFER_LABELS: Record<string, string> = {
  own_account: "Own Account",
  shared_account: "Shared Account",
  provided_account: "Provided Login",
  unknown: "Unspecified",
};

export function ListingCard({ listing }: { listing: Listing }) {
  const displayTitle = listing.title || `${listing.product} ${listing.plan}`;
  const highFlags = listing.flags.filter((f) => f.level === "high").length;

  return (
    <Link
      href={`/listings/${listing.id}`}
      className="group block overflow-hidden rounded-md border border-[#e6e5e3] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#736e69] hover:shadow-md"
    >
      <div className="relative flex h-44 items-center justify-center bg-[#f6f6f5] p-6">
        <ProductLogo
          product={listing.product}
          size={64}
          className="transition-transform duration-200 group-hover:scale-105"
        />
        <span className="absolute top-3 left-3 rounded bg-white px-2 py-0.5 text-[11px] font-medium text-[#1e1e1e] shadow-2xs">
          {listing.product}
        </span>
        <span
          className={`absolute top-3 right-3 rounded px-2 py-0.5 text-[11px] font-medium ${
            highFlags > 0
              ? "bg-[#fef2f2] text-[#b91c1c]"
              : listing.trust_score >= 60
                ? "bg-[#ecfdf5] text-[#047857]"
                : "bg-white text-[#6e6a66]"
          }`}
        >
          Trust {listing.trust_score}
        </span>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-sm font-medium text-[#1e1e1e]">{displayTitle}</h3>
          <span className="shrink-0 text-sm font-semibold text-[#1e1e1e]">
            {listing.price_per_month_etb.toLocaleString()} ETB
            <span className="text-[11px] font-normal text-[#6e6a66]">/mo</span>
          </span>
        </div>

        <div className="mt-1.5 flex items-center justify-between text-xs text-[#6e6a66]">
          <span>
            {listing.months} mo &middot; {OFFER_LABELS[listing.offer_type] || listing.offer_type}
          </span>
          <span>
            {listing.currency === "USD" && listing.price_original
              ? `$${listing.price_original}`
              : `${listing.price_etb.toLocaleString()} ETB`}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#f0efed] pt-2.5 text-[11px] text-[#6e6a66]">
          <span className="truncate font-medium text-[#1e1e1e]">
            {listing.seller_handle}
            {listing.seller_verified ? " ✓" : ""}
          </span>
          <span className="truncate">
            {listing.payment_methods.slice(0, 2).join(", ") || "Payment N/A"}
          </span>
        </div>
      </div>
    </Link>
  );
}
