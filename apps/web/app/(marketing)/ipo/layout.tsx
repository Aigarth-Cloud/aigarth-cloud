import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Aigarth Pool IPO",
  description:
    "Reserve a stake in the first Aigarth Pool epoch. Lock in your compute allocation and earn yield when the pool is idle. Limited slots per epoch.",
  alternates: { canonical: "/ipo" },
  openGraph: {
    title: "Aigarth Pool IPO",
    description:
      "Reserve your stake in epoch one. Lock in compute, earn when idle.",
    url: "/ipo",
  },
  twitter: {
    card: "summary_large_image",
    title: "Aigarth Pool IPO",
    description: "Reserve your stake in epoch one. Lock in compute, earn when idle.",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
