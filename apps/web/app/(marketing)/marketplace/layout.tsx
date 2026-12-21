import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Marketplace",
  description:
    "Browse, reserve, and run inference jobs across the Aigarth network. Live GPU supply, transparent pricing, signed results.",
  alternates: { canonical: "/marketplace" },
  openGraph: {
    title: "Aigarth Marketplace",
    description: "Live GPU supply, transparent pricing, signed results.",
    url: "/marketplace",
  },
  twitter: {
    card: "summary_large_image",
    title: "Aigarth Marketplace",
    description: "Live GPU supply, transparent pricing.",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
