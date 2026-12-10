"use client";

import { useState } from "react";
import { scamCheck } from "@/lib/api";
import type { ScamCheckResponse } from "@/lib/types";

export default function ScamCheckPage() {
  const [text, setText] = useState(
    "🔥 ChatGPT Plus 1M\n~~5.93 USD~~ -> 4.99 USD\nEmail + Password + 2FA\nWarranty: 25 days\nTelebirr"
  );
  const [result, setResult] = useState<ScamCheckResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await scamCheck(text);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scam check failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-2xl font-semibold text-[#1e1e1e]">Scam Check</h1>
      <p className="mt-1 text-sm text-[#6e6a66]">
        Paste any Telegram subscription post to inspect its real monthly cost and risk signals.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 rounded-lg border border-[#e6e5e3] bg-white p-6">
        <label className="block text-xs font-medium text-[#1e1e1e]">Telegram Post Text</label>
        <textarea
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          minLength={10}
          required
          className="mt-2 w-full rounded-md border border-[#e6e5e3] bg-[#fafafa] p-3 text-sm text-[#1e1e1e] focus:border-[#736e69] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="mt-4 rounded bg-[#1e1e1e] px-6 py-2.5 text-xs font-medium text-white transition hover:bg-black disabled:opacity-50"
        >
          {loading ? "Analyzing..." : "Analyze Offer"}
        </button>
      </form>

      {error && (
        <div className="mt-4 rounded border border-[#fecaca] bg-[#fef2f2] p-4 text-xs text-[#b91c1c]">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-8 rounded-lg border border-[#e6e5e3] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#f0efed] pb-4">
            <div>
              <p className="text-xs text-[#6e6a66]">Risk Assessment</p>
              <p className="mt-0.5 text-xl font-semibold uppercase text-[#1e1e1e]">
                {result.risk} Risk
              </p>
            </div>
            <span
              className={`rounded-md px-3.5 py-1.5 text-sm font-semibold ${
                result.risk === "high"
                  ? "bg-[#fef2f2] text-[#b91c1c]"
                  : result.risk === "medium"
                    ? "bg-[#fffbeb] text-[#b45309]"
                    : "bg-[#ecfdf5] text-[#047857]"
              }`}
            >
              Score: {result.score} / 100
            </span>
          </div>

          <div className="mt-5 space-y-2.5">
            {result.reasons.map((r, i) => (
              <div
                key={i}
                className={`rounded px-3.5 py-2.5 text-xs ${
                  r.level === "high"
                    ? "bg-[#fef2f2] text-[#b91c1c]"
                    : r.level === "medium"
                      ? "bg-[#fffbeb] text-[#b45309]"
                      : "bg-[#ecfdf5] text-[#047857]"
                }`}
              >
                {r.message}
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-md bg-[#f6f6f5] p-4">
            <p className="text-xs font-semibold text-[#1e1e1e]">Parsed Fields</p>
            <pre className="mt-2 overflow-x-auto text-xs text-[#6e6a66]">
              {JSON.stringify(result.parsed, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
