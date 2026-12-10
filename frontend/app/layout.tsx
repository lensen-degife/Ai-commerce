import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ethio Sub Market — Verified AI Subscription Index",
  description:
    "Compare AI subscription offers in Ethiopia, check scam risk against official prices, and track real subscription lifespan.",
  openGraph: {
    title: "Ethio Sub Market — Verified AI Subscription Index",
    description:
      "Compare ChatGPT, Claude, Copilot, and Gemini offers in ETB & USD, check scam risk, and track seller delivery history.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Ethio Sub Market — Verified AI Subscription Index",
    description:
      "Compare AI subscription offers in Ethiopia against official pricing and buyer longevity reports.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-[#1e1e1e]">
        <Suspense fallback={<div className="h-[68px] bg-[#736e69]" />}>
          <Navbar />
        </Suspense>
        <main className="flex-1 animate-fade-in">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
