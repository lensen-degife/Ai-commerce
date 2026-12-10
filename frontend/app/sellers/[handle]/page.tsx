"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { getSellerProfile } from "@/lib/api";
import type { SellerProfile } from "@/lib/types";

function SellerProfileInner() {
  const { handle } = useParams<{ handle: string }>();
  const [profile, setProfile] = useState<SellerProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSellerProfile(decodeURIComponent(handle))
      .then(setProfile)
      .catch((e) => setError(e instanceof Error ? e.message : "Seller not found"));
  }, [handle]);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="rounded-md border border-[#fecaca] bg-[#fef2f2] p-6 text-sm text-[#b91c1c]">
          {error}
        </div>
        <Link href="/" className="mt-4 inline-block text-xs font-medium underline">
          &larr; Back to offers
        </Link>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="h-44 animate-pulse rounded-md bg-[#f6f6f5]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/" className="text-xs font-medium text-[#6e6a66] hover:text-[#1e1e1e]">
        &larr; Back to offers
      </Link>

      <div className="mt-6 rounded-lg border border-[#e6e5e3] bg-white p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#1e1e1e]">{profile.handle}</h1>
            <p className="mt-1 text-xs text-[#6e6a66]">
              {profile.live_listings} live listing{profile.live_listings === 1 ? "" : "s"}
            </p>
          </div>
          <div className="flex gap-2">
            {profile.handle_verified && (
              <span className="rounded bg-[#f6f6f5] px-3 py-1 text-xs font-medium text-[#1e1e1e]">
                Handle Claimed
              </span>
            )}
            {profile.verified && (
              <span className="rounded bg-[#ecfdf5] px-3 py-1 text-xs font-medium text-[#047857]">
                Verified Seller
              </span>
            )}
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-md bg-[#f6f6f5] p-4">
            <p className="text-xs text-[#6e6a66]">Delivery Ratio</p>
            <p className="mt-1 text-xl font-semibold text-[#1e1e1e]">
              {profile.stats ? `${Math.round(profile.stats.delivery_ratio * 100)}%` : "No reports"}
            </p>
          </div>
          <div className="rounded-md bg-[#f6f6f5] p-4">
            <p className="text-xs text-[#6e6a66]">Avg Promised / Actual</p>
            <p className="mt-1 text-xl font-semibold text-[#1e1e1e]">
              {profile.stats
                ? `${profile.stats.avg_promised_months} / ${profile.stats.avg_actual_months} mo`
                : "—"}
            </p>
          </div>
          <div className="rounded-md bg-[#f6f6f5] p-4">
            <p className="text-xs text-[#6e6a66]">Total Reports</p>
            <p className="mt-1 text-xl font-semibold text-[#1e1e1e]">
              {profile.stats ? profile.stats.reports : 0}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SellerProfilePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-6 py-16"><div className="h-44 animate-pulse rounded-md bg-[#f6f6f5]" /></div>}>
      <SellerProfileInner />
    </Suspense>
  );
}
