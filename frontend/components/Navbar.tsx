"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/#latest-offers", label: "Offers" },
  { href: "/price-index", label: "Price Index" },
  { href: "/scam-check", label: "Scam Check" },
  { href: "/seller", label: "Seller" },
  { href: "/admin", label: "Admin" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="bg-[#736e69] text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold tracking-wider uppercase">
          ETHIO SUB
        </Link>

        <nav className="hidden items-center gap-7 text-sm md:flex">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`transition-colors ${
                  active ? "text-white font-medium" : "text-white/80 hover:text-white"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/scam-check"
            className="rounded border border-white/25 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/10"
          >
            Scam Check
          </Link>
          <Link
            href="/seller"
            className="rounded bg-[#1e1e1e] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-black"
          >
            Seller Portal
          </Link>
        </div>
      </div>
    </header>
  );
}
