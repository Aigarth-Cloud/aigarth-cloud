import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Stake tiers for the Aigarth Cloud compute network. From Explorer to Enterprise, lock in your stake, reserve compute, and earn when idle.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "Aigarth Cloud Pricing",
    description: "Stake tiers, GPU-hours, and idle yield. Plain English, no surprises.",
    url: "/pricing",
  },
  twitter: {
    card: "summary_large_image",
    title: "Aigarth Cloud Pricing",
    description: "Stake tiers, GPU-hours, and idle yield.",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
