"use client";

import { useState } from "react";
import {
  adminApproveListing,
  adminConfirmClaim,
  adminExpire,
  adminGetListings,
  adminImportPosts,
  adminImportSample,
  adminRejectListing,
  adminVerifySeller,
} from "@/lib/api";
import type { Listing } from "@/lib/types";

export default function AdminPage() {
  const [token, setToken] = useState("");
  const [pending, setPending] = useState<Listing[]>([]);
  const [claimHandle, setClaimHandle] = useState("@");
  const [importChannel, setImportChannel] = useState("");
  const [importUrl, setImportUrl] = useState("");
  const [importText, setImportText] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadPending() {
    setError(null);
    try {
      const res = await adminGetListings(token, "pending");
      setPending(res.items);
      setStatusMsg(`Loaded ${res.items.length} pending listing(s).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to authenticate admin token");
    }
  }

  async function handleImportSample() {
    setError(null);
    try {
      const r = await adminImportSample(token);
      setStatusMsg(`Imported: ${r.imported}, Refreshed: ${r.refreshed}, Skipped: ${r.skipped}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    }
  }

  async function handleExpire() {
    setError(null);
    try {
      const r = await adminExpire(token);
      setStatusMsg(`Expired ${r.expired} old listing(s).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Expire failed");
    }
  }

  async function handleApprove(id: number) {
    await adminApproveListing(token, id);
    loadPending();
  }

  async function handleReject(id: number) {
    await adminRejectListing(token, id);
    loadPending();
  }

  async function handleConfirmClaim() {
    setError(null);
    try {
      const r = await adminConfirmClaim(token, claimHandle);
      setStatusMsg(`Confirmed claim for ${r.handle} (${r.telegram_listings_linked} linked).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Confirm claim failed");
    }
  }

  async function handleVerifySeller() {
    setError(null);
    try {
      const r = await adminVerifySeller(token, claimHandle);
      setStatusMsg(`Verified seller ${r.handle}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Verify seller failed");
    }
  }

  async function handleImportPost(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const r = await adminImportPosts(token, [
        {
          channel: importChannel.trim(),
          text: importText,
          message_url: importUrl.trim() || undefined,
        },
      ]);
      setStatusMsg(`Import post -> Imported: ${r.imported}, Refreshed: ${r.refreshed}, Skipped: ${r.skipped}`);
      if (r.imported > 0 || r.refreshed > 0) setImportText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Post import failed");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="text-2xl font-semibold text-[#1e1e1e]">Admin Console</h1>
      <p className="mt-1 text-sm text-[#6e6a66]">
        Manage pending seller uploads, import sample posts, and verify seller handles.
      </p>

      <div className="mt-6 flex flex-wrap items-end gap-3 rounded-lg border border-[#e6e5e3] bg-white p-6">
        <div className="flex-1 min-w-[220px]">
          <label className="block text-xs font-medium">X-Admin-Token</label>
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Matches ADMIN_TOKEN in backend .env"
            className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={loadPending}
          className="rounded bg-[#1e1e1e] px-4 py-2.5 text-xs font-medium text-white hover:bg-black"
        >
          Load Pending
        </button>
        <button
          type="button"
          onClick={handleImportSample}
          className="rounded bg-[#736e69] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#625d58]"
        >
          Import Sample Posts
        </button>
        <button
          type="button"
          onClick={handleExpire}
          className="rounded border border-[#e6e5e3] px-4 py-2.5 text-xs font-medium hover:bg-[#f6f6f5]"
        >
          Expire Old
        </button>
      </div>

      {statusMsg && (
        <div className="mt-4 rounded border border-[#e6e5e3] bg-[#f6f6f5] p-3 text-xs text-[#1e1e1e]">
          {statusMsg}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded border border-[#fecaca] bg-[#fef2f2] p-3 text-xs text-[#b91c1c]">
          {error}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="rounded-lg border border-[#e6e5e3] bg-white p-6">
          <h2 className="text-base font-semibold">Pending Listings ({pending.length})</h2>
          <div className="mt-4 space-y-3">
            {pending.length === 0 ? (
              <p className="text-xs text-[#6e6a66]">No pending listings loaded.</p>
            ) : (
              pending.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded border border-[#e6e5e3] p-3 text-xs"
                >
                  <div>
                    <p className="font-medium text-[#1e1e1e]">
                      {item.product} {item.plan} &middot; {item.months}mo &middot;{" "}
                      {item.price_etb.toLocaleString()} ETB
                    </p>
                    <p className="text-[#6e6a66]">{item.seller_handle}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleApprove(item.id)}
                      className="rounded bg-[#1e1e1e] px-3 py-1 text-white"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(item.id)}
                      className="rounded border border-[#fecaca] px-3 py-1 text-[#b91c1c]"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-lg border border-[#e6e5e3] bg-white p-6">
          <h2 className="text-base font-semibold">Seller Verification & Claims</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-medium">Seller Handle</label>
              <input
                type="text"
                value={claimHandle}
                onChange={(e) => setClaimHandle(e.target.value)}
                placeholder="@seller_handle"
                className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleConfirmClaim}
                className="rounded bg-[#736e69] px-4 py-2 text-xs font-medium text-white hover:bg-[#625d58]"
              >
                Confirm Handle Claim
              </button>
              <button
                type="button"
                onClick={handleVerifySeller}
                className="rounded bg-[#1e1e1e] px-4 py-2 text-xs font-medium text-white hover:bg-black"
              >
                Verify Seller
              </button>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleImportPost} className="mt-8 rounded-lg border border-[#e6e5e3] bg-white p-6">
        <h2 className="text-base font-semibold">Import a Telegram Post</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium">Channel Username</label>
            <input
              type="text"
              value={importChannel}
              onChange={(e) => setImportChannel(e.target.value)}
              placeholder="e.g. abel_subs"
              required
              className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Message URL (optional)</label>
            <input
              type="url"
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
              placeholder="https://t.me/abel_subs/105"
              className="mt-1 w-full rounded border border-[#e6e5e3] px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="mt-4">
          <label className="block text-xs font-medium">Post Text</label>
          <textarea
            rows={4}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            minLength={5}
            required
            placeholder="Paste Telegram post or catalog..."
            className="mt-1 w-full rounded border border-[#e6e5e3] p-3 text-sm"
          />
        </div>
        <button
          type="submit"
          className="mt-4 rounded bg-[#1e1e1e] px-5 py-2 text-xs font-medium text-white hover:bg-black"
        >
          Import Post
        </button>
      </form>
    </div>
  );
}
