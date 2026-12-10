"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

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
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [visible, setVisible] = useState(true);
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 12);
      if (y <= 12) {
        setVisible(true);
      } else if (y > lastY.current && y > 80) {
        setVisible(false);
      } else if (y < lastY.current) {
        setVisible(true);
      }
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const showBar = visible || open;

  return (
    <header
      className={`sticky top-0 z-50 text-white transition-all duration-300 ${
        showBar ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0 pointer-events-none"
      } ${
        scrolled
          ? "bg-[#736e69]/95 shadow-md backdrop-blur-md"
          : "bg-[#736e69]"
      }`}
    >
      <div
        className={`mx-auto flex max-w-6xl items-center justify-between px-6 transition-all duration-300 ${
          scrolled ? "py-3.5" : "py-5"
        }`}
      >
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
                className={`relative py-1 transition-colors duration-200 ${
                  active ? "text-white font-medium" : "text-white/80 hover:text-white"
                }`}
              >
                {l.label}
                {active && (
                  <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-white" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/scam-check"
            className="rounded border border-white/25 px-3 py-1.5 text-xs font-medium text-white transition duration-200 hover:bg-white/10"
          >
            Scam Check
          </Link>
          <Link
            href="/seller"
            className="rounded bg-[#1e1e1e] px-3.5 py-1.5 text-xs font-medium text-white transition duration-200 hover:bg-black"
          >
            Seller Portal
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          className="rounded border border-white/25 px-3 py-1.5 text-xs font-medium transition hover:bg-white/10 md:hidden"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <nav className="animate-fade-in border-t border-white/15 px-6 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="text-white/90 transition hover:text-white"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
