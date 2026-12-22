import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hardware Nodes",
  description:
    "Aigarth Seed, Grove, and Forest: developer, workstation, and rack-scale inference appliances for the Aigarth network.",
  alternates: { canonical: "/products" },
  openGraph: {
    title: "Aigarth Hardware Nodes",
    description: "Seed (8 TOPS), Grove (200 TOPS), Forest (rack-scale). Hardware that runs the network.",
    url: "/products",
  },
  twitter: {
    card: "summary_large_image",
    title: "Aigarth Hardware Nodes",
    description: "Seed, Grove, Forest. Hardware that runs the network.",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
