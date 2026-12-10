"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ListingCard } from "@/components/ListingCard";
import { ProductLogo } from "@/components/ProductLogo";
import { Reveal } from "@/components/Reveal";
import { getListings, getPriceIndex } from "@/lib/api";
import type { Listing, PriceIndexResponse } from "@/lib/types";

const PRODUCTS = ["All", "ChatGPT", "Claude", "Copilot", "Gemini"] as const;
const OFFER_TYPES = [
  { value: "", label: "All Account Types" },
  { value: "own_account", label: "Own Account" },
  { value: "provided_account", label: "Provided Login" },
  { value: "shared_account", label: "Shared Account" },
];
const PAYMENTS = ["", "Telebirr", "CBE Birr", "Bank transfer", "Cash", "USDT"];

export default function HomePage() {
  const [featured, setFeatured] = useState<Listing[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(12);
  const [priceIndex, setPriceIndex] = useState<PriceIndexResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [product, setProduct] = useState<string>("All");
  const [offerType, setOfferType] = useState<string>("");
  const [payment, setPayment] = useState<string>("");
  const [query, setQuery] = useState<string>("");
  const [sort, setSort] = useState<"price_per_month" | "newest" | "trust">("newest");

  useEffect(() => {
    Promise.all([
      getListings({ sort: "trust", limit: 4 }),
      getPriceIndex(),
    ])
      .then(([featRes, idxRes]) => {
        setFeatured(featRes.items);
        setPriceIndex(idxRes);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load market data"));
  }, []);

  useEffect(() => {
    setLoading(true);
    getListings({
      product: product === "All" ? undefined : product,
      offer_type: offerType || undefined,
      payment: payment || undefined,
      q: query.trim() || undefined,
      sort,
      limit,
    })
      .then((res) => {
        setListings(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load listings"))
      .finally(() => setLoading(false));
  }, [product, offerType, payment, query, sort, limit]);

  return (
    <div>
      {/* Hero Section (mirrors warm taupe-gray banner) */}
      <section className="relative overflow-hidden bg-[#736e69] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 md:grid-cols-2 md:py-24">
          <div>
            <h1 className="animate-fade-up text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
              Select Best AI Plans
              <br />
              For Your Workflow
            </h1>
            <p
              style={{ animationDelay: "100ms" }}
              className="animate-fade-up mt-4 max-w-md text-sm leading-relaxed text-white/80"
            >
              Live AI subscription offers aggregated from Ethiopian Telegram channels and verified
              sellers, benchmarked against official USD pricing.
            </p>
            <div
              style={{ animationDelay: "180ms" }}
              className="animate-fade-up mt-7 flex flex-wrap gap-3"
            >
              <a
                href="#latest-offers"
                className="rounded bg-[#1e1e1e] px-6 py-2.5 text-xs font-medium text-white transition duration-200 hover:bg-black"
              >
                Browse Offers
              </a>
              <Link
                href="/scam-check"
                className="rounded border border-white/30 px-5 py-2.5 text-xs font-medium text-white transition duration-200 hover:bg-white/10"
              >
                Check a Post
              </Link>
            </div>
          </div>

          {/* Right visual showcase with subtle dot grid */}
          <div className="relative animate-fade-up" style={{ animationDelay: "140ms" }}>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 -right-4 h-28 w-28 opacity-25"
              style={{
                backgroundImage: "radial-gradient(#ffffff 1.5px, transparent 1.5px)",
                backgroundSize: "12px 12px",
              }}
            />
            <div className="relative grid grid-cols-2 gap-4 rounded-lg bg-white/10 p-5 backdrop-blur-xs">
              {(["ChatGPT", "Claude", "Copilot", "Gemini"] as const).map((name, i) => {
                const stat = priceIndex?.products[name];
                return (
                  <div
                    key={name}
                    style={{ animationDelay: `${200 + i * 70}ms` }}
                    className="animate-fade-up flex items-center gap-3.5 rounded-md bg-white p-4 text-[#1e1e1e] shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-[#f6f6f5]">
                      <ProductLogo product={name} size={28} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{name}</p>
                      <p className="text-xs text-[#6e6a66]">
                        {stat ? `From ${stat.min.toLocaleString()} ETB/mo` : "Tracked"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Tracked AI Products (mirrors "Crafted With Excellent Material") */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <Reveal>
          <div className="grid items-center gap-10 md:grid-cols-3">
            <div>
              <h2 className="text-2xl font-semibold leading-snug text-[#1e1e1e]">
                Tracked With
                <br />
                Real Market Data.
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-[#6e6a66]">
                Every offer is normalized to ETB per month and compared against official plan pricing
                so you can spot fair deals immediately.
              </p>
              <Link
                href="/price-index"
                className="mt-5 inline-block rounded bg-[#1e1e1e] px-5 py-2 text-xs font-medium text-white transition hover:bg-black"
              >
                View Price Index
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 md:col-span-2">
              {(["ChatGPT", "Claude", "Copilot", "Gemini"] as const).map((name) => {
                const stat = priceIndex?.products[name];
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setProduct(name);
                      document.getElementById("latest-offers")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="group flex flex-col items-center text-center"
                  >
                    <div className="flex h-28 w-full items-center justify-center rounded-md bg-[#f6f6f5] transition-all duration-300 group-hover:-translate-y-1 group-hover:bg-[#efeeec]">
                      <ProductLogo product={name} size={48} className="transition-transform duration-300 group-hover:scale-105" />
                    </div>
                    <span className="mt-3 text-xs font-medium text-[#1e1e1e]">{name}</span>
                    <span className="mt-0.5 text-xs text-[#6e6a66]">
                      {stat ? `${stat.median.toLocaleString()} ETB med` : "No live offers"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>
      </section>

      {/* Section 3: Scam Check Spotlight (mirrors "Deluxe Sofa") */}
      <section className="mx-auto max-w-6xl px-6 py-10">
        <Reveal delay={80}>
          <div className="grid items-center gap-10 rounded-lg border border-[#e6e5e3] bg-[#fafafa] p-8 md:grid-cols-2 md:p-12">
          <div className="rounded-md border border-[#e6e5e3] bg-white p-6 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#f0efed] pb-3">
              <div className="flex items-center gap-2.5">
                <ProductLogo product="Claude" size={26} />
                <span className="text-sm font-semibold">Live Scam Risk Analysis</span>
              </div>
              <span className="rounded bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-medium text-[#047857]">
                Instant Check
              </span>
            </div>
            <p className="mt-4 rounded bg-[#f6f6f5] p-3 font-mono text-xs text-[#6e6a66]">
              &ldquo;ChatGPT Plus 1M Apple Pay — ~~5.93 USD~~ 4.99 USD, 25 days warranty, Telebirr&rdquo;
            </p>
            <div className="mt-4 flex items-center justify-between text-xs text-[#6e6a66]">
              <span>Checks: Official % &middot; Account Type &middot; Seller History</span>
              <span className="font-semibold text-[#1e1e1e]">0–100 Score</span>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-semibold text-[#1e1e1e]">Scam Check</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#6e6a66]">
              Paste any Telegram offer before paying. Our parser extracts the real monthly cost,
              flags lifetime or shared-slot claims, and pulls buyer delivery reports for the
              seller handle.
            </p>
            <Link
              href="/scam-check"
              className="mt-6 inline-block rounded bg-[#1e1e1e] px-6 py-2.5 text-xs font-medium text-white transition hover:bg-black"
            >
              Run Scam Check
            </Link>
          </div>
        </div>
        </Reveal>
      </section>

      {/* Trust Score Guide */}
      <section className="mx-auto max-w-6xl px-6 pb-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-md border border-[#e6e5e3] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#736e69]">
              01 &middot; Price Benchmark
            </p>
            <h3 className="mt-1.5 text-sm font-semibold text-[#1e1e1e]">
              Official USD Comparison
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6e6a66]">
              Offers under 40% of the official monthly price trigger a high-risk price warning.
            </p>
          </div>
          <div className="rounded-md border border-[#e6e5e3] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#736e69]">
              02 &middot; Account Type
            </p>
            <h3 className="mt-1.5 text-sm font-semibold text-[#1e1e1e]">
              Own vs. Provided / Shared
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6e6a66]">
              Activation on your own email scores highest; shared slots and seller-provided logins
              carry medium risk flags.
            </p>
          </div>
          <div className="rounded-md border border-[#e6e5e3] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#736e69]">
              03 &middot; Longevity Reports
            </p>
            <h3 className="mt-1.5 text-sm font-semibold text-[#1e1e1e]">
              Real Delivery Ratio
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6e6a66]">
              Buyers report how many months a plan actually lasted, updating each seller&apos;s
              public delivery ratio.
            </p>
          </div>
        </div>
      </section>

      {/* Section 4: Featured Offers (mirrors "Featured Products" with 2nd card in taupe) */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-14">
          <h2 className="text-center text-2xl font-semibold text-[#1e1e1e]">Featured Offers</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((item, idx) => {
              const highlighted = idx === 1;
              return (
                <Link
                  key={item.id}
                  href={`/listings/${item.id}`}
                  className={`flex flex-col overflow-hidden rounded-md border transition hover:-translate-y-0.5 ${
                    highlighted
                      ? "border-[#736e69] bg-[#736e69] text-white shadow-md"
                      : "border-[#e6e5e3] bg-white text-[#1e1e1e] shadow-xs"
                  }`}
                >
                  <div
                    className={`flex h-40 items-center justify-center p-6 ${
                      highlighted ? "bg-white" : "bg-[#f6f6f5]"
                    }`}
                  >
                    <ProductLogo product={item.product} size={56} />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4 text-center">
                    <div>
                      <p className="line-clamp-1 text-sm font-medium">
                        {item.title || `${item.product} ${item.plan}`}
                      </p>
                      <p
                        className={`mt-1 text-xs ${
                          highlighted ? "text-white/80" : "text-[#6e6a66]"
                        }`}
                      >
                        {item.seller_handle} &middot; Trust {item.trust_score}
                      </p>
                    </div>
                    <p className="mt-3 text-sm font-semibold">
                      {item.price_per_month_etb.toLocaleString()} ETB/mo
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Section 5: Latest Offers (mirrors "Latest Products" with tabs + 3-col grid) */}
      <section id="latest-offers" className="mx-auto max-w-6xl px-6 py-12">
        <h2 className="text-center text-2xl font-semibold text-[#1e1e1e]">Latest Offers</h2>

        {/* Product tabs */}
        <div className="mt-5 flex flex-wrap justify-center gap-6 border-b border-[#e6e5e3] pb-3">
          {PRODUCTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setProduct(p)}
              className={`text-xs font-medium transition ${
                product === p
                  ? "border-b-2 border-[#1e1e1e] pb-1 text-[#1e1e1e]"
                  : "text-[#6e6a66] hover:text-[#1e1e1e]"
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        {/* Secondary filters */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-3">
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(12);
              }}
              placeholder="Search title or @seller..."
              className="rounded border border-[#e6e5e3] bg-white px-3 py-1.5 text-xs text-[#1e1e1e] placeholder:text-[#6e6a66]"
            />
            <select
              value={offerType}
              onChange={(e) => setOfferType(e.target.value)}
              className="rounded border border-[#e6e5e3] bg-white px-3 py-1.5 text-xs text-[#1e1e1e]"
            >
              {OFFER_TYPES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>

            <select
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
              className="rounded border border-[#e6e5e3] bg-white px-3 py-1.5 text-xs text-[#1e1e1e]"
            >
              <option value="">All Payments</option>
              {PAYMENTS.filter(Boolean).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as "price_per_month" | "newest" | "trust")}
            className="rounded border border-[#e6e5e3] bg-white px-3 py-1.5 text-xs text-[#1e1e1e]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_per_month">Sort: Lowest ETB/mo</option>
            <option value="trust">Sort: Highest Trust</option>
          </select>
        </div>

        {error && (
          <div className="mt-6 rounded border border-[#fecaca] bg-[#fef2f2] p-4 text-xs text-[#b91c1c]">
            {error}. Make sure the FastAPI backend is running on{" "}
            <code className="font-mono">http://127.0.0.1:8000</code>.
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-md bg-[#f6f6f5]" />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="mt-10 rounded-md border border-[#e6e5e3] bg-[#fafafa] p-10 text-center text-sm text-[#6e6a66]">
            No live listings match these filters yet. You can import sample posts in the{" "}
            <Link href="/admin" className="font-medium text-[#1e1e1e] underline">
              Admin Console
            </Link>
            .
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((item, idx) => (
              <div
                key={item.id}
                style={{ animationDelay: `${Math.min(idx, 8) * 50}ms` }}
                className="animate-fade-up"
              >
                <ListingCard listing={item} />
              </div>
            ))}
          </div>
        )}

        {!loading && listings.length < total && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setLimit((n) => n + 12)}
              className="rounded bg-[#1e1e1e] px-6 py-2.5 text-xs font-medium text-white transition hover:bg-black"
            >
              Load More ({listings.length} of {total})
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
