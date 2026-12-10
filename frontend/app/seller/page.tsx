"use client";

import { useEffect, useState } from "react";
import {
  createListing,
  deleteListing,
  getMe,
  getMyListings,
  loginSeller,
  registerSeller,
  startClaim,
  verifyClaimAuto,
} from "@/lib/api";
import type { Listing, SellerMe } from "@/lib/types";

const PAYMENTS = ["Telebirr", "CBE Birr", "Bank transfer", "Cash", "USDT"];

export default function SellerPortalPage() {
  const [token, setToken] = useState<string>("");
  const [me, setMe] = useState<SellerMe | null>(null);
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [mode, setMode] = useState<"login" | "register">("login");

  const [handle, setHandle] = useState("@");
  const [password, setPassword] = useState("");
  const [authErr, setAuthErr] = useState<string | null>(null);

  const [product, setProduct] = useState("Claude");
  const [plan, setPlan] = useState("Pro");
  const [months, setMonths] = useState(1);
  const [priceEtb, setPriceEtb] = useState(3200);
  const [offerType, setOfferType] = useState("own_account");
  const [warrantyDays, setWarrantyDays] = useState(30);
  const [proofUrl, setProofUrl] = useState("");
  const [payments, setPayments] = useState<string[]>(["Telebirr"]);
  const [msg, setMsg] = useState<string | null>(null);
  const [claimCode, setClaimCode] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("ethio_sub_seller_token");
    if (saved) setToken(saved);
  }, []);

  useEffect(() => {
    if (!token) return;
    Promise.all([getMe(token), getMyListings(token)])
      .then(([u, l]) => {
        setMe(u);
        setMyListings(l.items);
      })
      .catch(() => {
        localStorage.removeItem("ethio_sub_seller_token");
        setToken("");
        setMe(null);
      });
  }, [token]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthErr(null);
    try {
      if (mode === "register") {
        await registerSeller(handle, password);
      }
      const res = await loginSeller(handle, password);
      localStorage.setItem("ethio_sub_seller_token", res.access_token);
      setToken(res.access_token);
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : "Authentication failed");
    }
  }

  async function handleCreateListing(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await createListing(token, {
        product,
        plan,
        months: Number(months),
        price_etb: Number(priceEtb),
        offer_type: offerType,
        payment_methods: payments,
        warranty_days: Number(warrantyDays),
        proof_url: proofUrl.trim() || undefined,
      });
      setMsg("Listing submitted (status: pending admin approval).");
      const l = await getMyListings(token);
      setMyListings(l.items);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to create listing");
    }
  }

  async function handleDelete(id: number) {
    await deleteListing(token, id);
    const l = await getMyListings(token);
    setMyListings(l.items);
  }

  async function handleClaim() {
    const res = await startClaim(token);
    setClaimCode(`${res.code} — ${res.instructions}`);
  }

  async function handleAutoVerify() {
    setMsg(null);
    try {
      const res = await verifyClaimAuto(token);
      setClaimCode(`Verified ${res.handle}! Linked ${res.telegram_listings_linked} Telegram listing(s).`);
      const u = await getMe(token);
      setMe(u);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Auto-verification failed");
    }
  }

  function logout() {
    localStorage.removeItem("ethio_sub_seller_token");
    setToken("");
    setMe(null);
  }

  if (!token || !me) {
    return (
      <div className="mx-auto max-w-md px-6 py-16">
        <div className="rounded-lg border border-[#e6e5e3] bg-white p-8">
          <div className="flex gap-4 border-b border-[#e6e5e3] pb-3 text-sm font-medium">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={mode === "login" ? "text-[#1e1e1e]" : "text-[#6e6a66]"}
            >
              Seller Login
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={mode === "register" ? "text-[#1e1e1e]" : "text-[#6e6a66]"}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuth} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium">Telegram Handle</label>
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@your_handle"
                className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Password (8+ chars)</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
                required
              />
            </div>
            {authErr && <p className="text-xs text-[#b91c1c]">{authErr}</p>}
            <button
              type="submit"
              className="w-full rounded bg-[#1e1e1e] py-2.5 text-xs font-medium text-white hover:bg-black"
            >
              {mode === "login" ? "Sign In" : "Create Seller Account"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e6e5e3] pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-[#1e1e1e]">Seller Portal: {me.handle}</h1>
          <p className="mt-1 text-xs text-[#6e6a66]">
            Handle Verified: {me.handle_verified ? "Yes" : "No"} &middot; Seller Verified:{" "}
            {me.verified ? "Yes" : "No"}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleClaim}
            className="rounded border border-[#e6e5e3] bg-white px-4 py-2 text-xs font-medium hover:bg-[#f6f6f5]"
          >
            Claim Telegram Handle
          </button>
          <button
            type="button"
            onClick={logout}
            className="rounded bg-[#1e1e1e] px-4 py-2 text-xs font-medium text-white hover:bg-black"
          >
            Log Out
          </button>
        </div>
      </div>

      {claimCode && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e6e5e3] bg-[#f6f6f5] p-4 text-xs text-[#1e1e1e]">
          <span>{claimCode}</span>
          <button
            type="button"
            onClick={handleAutoVerify}
            className="rounded bg-[#736e69] px-3.5 py-1.5 font-medium text-white hover:bg-[#625d58]"
          >
            Verify Now (t.me)
          </button>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <form onSubmit={handleCreateListing} className="rounded-lg border border-[#e6e5e3] bg-white p-6">
          <h2 className="text-base font-semibold">Submit a New Listing</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium">Product</label>
              <select
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
              >
                {["ChatGPT", "Claude", "Copilot", "Gemini"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Plan</label>
              <input
                type="text"
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Months</label>
              <input
                type="number"
                min={1}
                max={36}
                value={months}
                onChange={(e) => setMonths(Number(e.target.value))}
                className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Price (ETB)</label>
              <input
                type="number"
                min={1}
                value={priceEtb}
                onChange={(e) => setPriceEtb(Number(e.target.value))}
                className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Account Type</label>
              <select
                value={offerType}
                onChange={(e) => setOfferType(e.target.value)}
                className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
              >
                <option value="own_account">Own Account</option>
                <option value="provided_account">Provided Login</option>
                <option value="shared_account">Shared Account</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Warranty (days)</label>
              <input
                type="number"
                min={0}
                max={365}
                value={warrantyDays}
                onChange={(e) => setWarrantyDays(Number(e.target.value))}
                className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium">Proof URL (optional)</label>
              <input
                type="url"
                value={proofUrl}
                onChange={(e) => setProofUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-xs font-medium">Payment Methods</label>
            <div className="mt-2 flex flex-wrap gap-3 text-xs">
              {PAYMENTS.map((m) => (
                <label key={m} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={payments.includes(m)}
                    onChange={(e) =>
                      setPayments((prev) =>
                        e.target.checked ? [...prev, m] : prev.filter((x) => x !== m)
                      )
                    }
                  />
                  {m}
                </label>
              ))}
            </div>
          </div>

          {msg && <p className="mt-3 text-xs font-medium text-[#736e69]">{msg}</p>}

          <button
            type="submit"
            className="mt-5 rounded bg-[#1e1e1e] px-5 py-2.5 text-xs font-medium text-white hover:bg-black"
          >
            Submit Listing
          </button>
        </form>

        <div className="rounded-lg border border-[#e6e5e3] bg-white p-6">
          <h2 className="text-base font-semibold">My Listings ({myListings.length})</h2>
          <div className="mt-4 space-y-3">
            {myListings.length === 0 ? (
              <p className="text-xs text-[#6e6a66]">No listings submitted yet.</p>
            ) : (
              myListings.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded border border-[#e6e5e3] p-3 text-xs"
                >
                  <div>
                    <p className="font-medium text-[#1e1e1e]">
                      {item.product} {item.plan} &middot; {item.months}mo &middot;{" "}
                      {item.price_etb.toLocaleString()} ETB
                    </p>
                    <p className="text-[#6e6a66]">Status: {item.status}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="rounded border border-[#fecaca] px-2.5 py-1 text-[#b91c1c] hover:bg-[#fef2f2]"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
