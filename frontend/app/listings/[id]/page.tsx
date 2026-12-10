"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ProductLogo } from "@/components/ProductLogo";
import { createReport, getListing } from "@/lib/api";
import type { Listing } from "@/lib/types";

function getReporterId(): string {
  const key = "ethio_sub_reporter_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = "web-" + Math.random().toString(36).slice(2, 12);
    localStorage.setItem(key, id);
  }
  return id;
}

function ListingDetailInner() {
  const { id } = useParams<{ id: string }>();
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [promised, setPromised] = useState(1);
  const [actual, setActual] = useState(1);
  const [note, setNote] = useState("");
  const [reportMsg, setReportMsg] = useState<string | null>(null);
  const [reportErr, setReportErr] = useState<string | null>(null);

  const load = () => {
    getListing(id)
      .then((data) => {
        setListing(data);
        setPromised(data.months);
        setActual(data.months);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Listing not found"));
  };

  useEffect(() => {
    load();
  }, [id]);

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    if (!listing) return;
    setReportMsg(null);
    setReportErr(null);
    try {
      await createReport({
        listing_id: listing.id,
        reporter_id: getReporterId(),
        promised_months: Number(promised),
        actual_months: Number(actual),
        note: note.trim() || undefined,
      });
      setReportMsg("Report submitted. Seller longevity stats updated.");
      load();
    } catch (err) {
      setReportErr(err instanceof Error ? err.message : "Could not submit report");
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16">
        <div className="rounded-md border border-[#fecaca] bg-[#fef2f2] p-6 text-sm text-[#b91c1c]">
          {error}
        </div>
        <Link href="/" className="mt-4 inline-block text-xs font-medium text-[#1e1e1e] underline">
          &larr; Back to all offers
        </Link>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16">
        <div className="h-64 animate-pulse rounded-md bg-[#f6f6f5]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <Link href="/" className="text-xs font-medium text-[#6e6a66] hover:text-[#1e1e1e]">
        &larr; Back to all offers
      </Link>

      <div className="mt-6 grid gap-8 rounded-lg border border-[#e6e5e3] bg-white p-6 md:grid-cols-3 md:p-8">
        <div className="flex flex-col items-center justify-center rounded-md bg-[#f6f6f5] p-8">
          <ProductLogo product={listing.product} size={76} />
          <span className="mt-4 rounded bg-white px-3 py-1 text-xs font-medium text-[#1e1e1e]">
            {listing.product} &middot; {listing.plan}
          </span>
        </div>

        <div className="md:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold text-[#1e1e1e]">
                {listing.title || `${listing.product} ${listing.plan}`}
              </h1>
              <p className="mt-1 text-xs text-[#6e6a66]">
                Seller:{" "}
                <Link
                  href={`/sellers/${encodeURIComponent(listing.seller_handle)}`}
                  className="font-medium text-[#1e1e1e] underline"
                >
                  {listing.seller_handle}
                </Link>
                {listing.seller_verified && " (Verified)"}
                {listing.contact_handle && ` · Contact: ${listing.contact_handle}`}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-semibold text-[#1e1e1e]">
                {listing.price_per_month_etb.toLocaleString()} ETB
                <span className="text-xs font-normal text-[#6e6a66]">/mo</span>
              </p>
              <p className="text-xs text-[#6e6a66]">
                Total:{" "}
                {listing.currency === "USD" && listing.price_original
                  ? `$${listing.price_original} (${listing.price_etb.toLocaleString()} ETB)`
                  : `${listing.price_etb.toLocaleString()} ETB`}{" "}
                for {listing.months} mo
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 rounded-md bg-[#f6f6f5] p-4 text-xs sm:grid-cols-4">
            <div>
              <p className="text-[#6e6a66]">Trust Score</p>
              <p className="mt-0.5 font-semibold text-[#1e1e1e]">{listing.trust_score} / 100</p>
            </div>
            <div>
              <p className="text-[#6e6a66]">vs Official</p>
              <p className="mt-0.5 font-semibold text-[#1e1e1e]">
                {listing.percent_of_official ?? "—"}%
              </p>
            </div>
            <div>
              <p className="text-[#6e6a66]">Warranty</p>
              <p className="mt-0.5 font-semibold text-[#1e1e1e]">
                {listing.warranty_days > 0 ? `${listing.warranty_days} days` : "None"}
              </p>
            </div>
            <div>
              <p className="text-[#6e6a66]">Payments</p>
              <p className="mt-0.5 font-semibold text-[#1e1e1e]">
                {listing.payment_methods.join(", ") || "N/A"}
              </p>
            </div>
          </div>

          {listing.flags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {listing.flags.map((f) => (
                <span
                  key={f.code}
                  className={`rounded px-2.5 py-1 text-xs font-medium ${
                    f.level === "high"
                      ? "bg-[#fef2f2] text-[#b91c1c]"
                      : f.level === "medium"
                        ? "bg-[#fffbeb] text-[#b45309]"
                        : f.level === "good"
                          ? "bg-[#ecfdf5] text-[#047857]"
                          : "bg-[#f6f6f5] text-[#6e6a66]"
                  }`}
                >
                  {f.label}
                </span>
              ))}
            </div>
          )}

          {listing.message_url && (
            <div className="mt-5">
              <a
                href={listing.message_url}
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded bg-[#1e1e1e] px-4 py-2 text-xs font-medium text-white hover:bg-black"
              >
                View Original Telegram Post
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Report longevity form */}
      <div className="mt-8 rounded-lg border border-[#e6e5e3] bg-white p-6">
        <h2 className="text-base font-semibold text-[#1e1e1e]">Report How Long It Lasted</h2>
        <p className="mt-1 text-xs text-[#6e6a66]">
          Bought this subscription? Report how many months it actually worked to help other buyers.
        </p>

        <form onSubmit={handleReport} className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-[#1e1e1e]">Promised Months</label>
            <input
              type="number"
              min={1}
              max={36}
              value={promised}
              onChange={(e) => setPromised(Number(e.target.value))}
              className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#1e1e1e]">Actual Months</label>
            <input
              type="number"
              min={0}
              max={36}
              value={actual}
              onChange={(e) => setActual(Number(e.target.value))}
              className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#1e1e1e]">Note (optional)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., stopped working after 2 months"
              className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="rounded bg-[#736e69] px-5 py-2 text-xs font-medium text-white hover:bg-[#625d58]"
            >
              Submit Report
            </button>
          </div>
        </form>

        {reportMsg && (
          <p className="mt-3 text-xs font-medium text-[#047857]">{reportMsg}</p>
        )}
        {reportErr && (
          <p className="mt-3 text-xs font-medium text-[#b91c1c]">{reportErr}</p>
        )}
      </div>
    </div>
  );
}

export default function ListingDetailPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-6 py-16"><div className="h-64 animate-pulse rounded-md bg-[#f6f6f5]" /></div>}>
      <ListingDetailInner />
    </Suspense>
  );
}
