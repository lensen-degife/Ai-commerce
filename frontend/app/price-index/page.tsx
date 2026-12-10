"use client";

import { useEffect, useState } from "react";
import { ProductLogo } from "@/components/ProductLogo";
import { getPriceIndex } from "@/lib/api";
import type { PriceIndexResponse } from "@/lib/types";

export default function PriceIndexPage() {
  const [data, setData] = useState<PriceIndexResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getPriceIndex()
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load price index"));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e6e5e3] pb-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#1e1e1e]">AI Subscription Price Index</h1>
          <p className="mt-1 text-sm text-[#6e6a66]">
            Live monthly ETB benchmarks compared against official USD subscription pricing.
          </p>
        </div>
        {data && (
          <span className="rounded bg-[#f6f6f5] px-3 py-1.5 text-xs font-medium text-[#1e1e1e]">
            Reference Rate: 1 USD = {data.usd_rate_etb} ETB
          </span>
        )}
      </div>

      {error && (
        <div className="mt-6 rounded border border-[#fecaca] bg-[#fef2f2] p-4 text-xs text-[#b91c1c]">
          {error}
        </div>
      )}

      {!data && !error && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-md bg-[#f6f6f5]" />
          ))}
        </div>
      )}

      {data && Object.keys(data.products).length === 0 && (
        <div className="mt-8 rounded-md border border-[#e6e5e3] bg-[#fafafa] p-10 text-center text-sm text-[#6e6a66]">
          No live listings yet to compute price statistics.
        </div>
      )}

      {data && Object.keys(data.products).length > 0 && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {Object.entries(data.products).map(([name, s]) => (
            <div key={name} className="rounded-lg border border-[#e6e5e3] bg-white p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md bg-[#f6f6f5]">
                    <ProductLogo product={name} size={30} />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-[#1e1e1e]">{name}</h2>
                    <p className="text-xs text-[#6e6a66]">{s.listings} live offers</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#6e6a66]">Official</p>
                  <p className="text-sm font-semibold text-[#1e1e1e]">
                    {s.official_monthly_etb.toLocaleString()} ETB/mo
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 rounded-md bg-[#f6f6f5] p-4 text-center text-xs">
                <div>
                  <p className="text-[#6e6a66]">Min</p>
                  <p className="mt-1 text-sm font-semibold text-[#1e1e1e]">
                    {s.min.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-[#6e6a66]">Median</p>
                  <p className="mt-1 text-sm font-semibold text-[#736e69]">
                    {s.median.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-[#6e6a66]">Max</p>
                  <p className="mt-1 text-sm font-semibold text-[#1e1e1e]">
                    {s.max.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
