import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[#e6e5e3] bg-[#f4f4f3] text-[#1e1e1e]">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-base font-semibold tracking-wider uppercase">ETHIO SUB</p>
          <p className="mt-3 text-xs leading-relaxed text-[#6e6a66]">
            Aggregates AI subscription offers from Telegram channels and verified sellers, flags
            risky deals, and tracks real subscription longevity.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1e1e1e]">
            Marketplace
          </p>
          <ul className="mt-3 space-y-2 text-xs text-[#6e6a66]">
            <li><Link href="/#latest-offers" className="hover:text-[#1e1e1e]">All Offers</Link></li>
            <li><Link href="/price-index" className="hover:text-[#1e1e1e]">Price Index</Link></li>
            <li><Link href="/scam-check" className="hover:text-[#1e1e1e]">Scam Check</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1e1e1e]">
            Account
          </p>
          <ul className="mt-3 space-y-2 text-xs text-[#6e6a66]">
            <li><Link href="/seller" className="hover:text-[#1e1e1e]">Seller Login</Link></li>
            <li><Link href="/seller" className="hover:text-[#1e1e1e]">Submit Listing</Link></li>
            <li><Link href="/seller" className="hover:text-[#1e1e1e]">Claim Handle</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1e1e1e]">
            Moderation
          </p>
          <ul className="mt-3 space-y-2 text-xs text-[#6e6a66]">
            <li><Link href="/admin" className="hover:text-[#1e1e1e]">Admin Console</Link></li>
            <li><Link href="/scam-check" className="hover:text-[#1e1e1e]">Verify a Post</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#e6e5e3] py-4 text-center text-xs text-[#6e6a66]">
        Ethio Sub Market &mdash; Transparent AI Subscription Index
      </div>
    </footer>
  );
}
