import type { Metadata } from "next";

import { MarketingNav } from "@/components/marketing/marketing-nav";
import { NavModeSwitcher } from "@/components/marketing/nav-mode-switcher";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { AssistantWidget } from "@/components/shared/assistant-widget";
import { ThemeSelector } from "@/components/shared/theme-selector";
import { GoogleAnalytics } from "@/components/shared/google-analytics";
import { AlphaDisclaimer } from "@/components/marketing/alpha-disclaimer";

// Phase 26 Week 1 P0 — explicit metadata for the marketing route group.
// Pages inside override per-page; this layer only fills the gaps (the
// homepage uses these values). The root app/layout.tsx provides
// metadataBase + title template + OG defaults.
export const metadata: Metadata = {
  title: "Stake Intelligence. Own the Future of Compute.",
  description:
    "The decentralized AI cloud. Stake QUBIC to reserve intelligent compute, launch AI products, and monetize infrastructure through Useful Proof of Work.",
  alternates: { canonical: "/" },
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <GoogleAnalytics />
      <MarketingNav />
      <main className="flex-1">{children}</main>
      <MarketingFooter />
      <NavModeSwitcher />
      <AssistantWidget />
      <ThemeSelector />
      <AlphaDisclaimer />
    </div>
  );
}
