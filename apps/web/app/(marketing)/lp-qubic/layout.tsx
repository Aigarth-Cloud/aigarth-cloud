import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Built on Qubic",
  description:
    "Aigarth Cloud runs on Qubic. The stake, the network, the chain mechanics, and why Useful Proof of Work matters.",
  alternates: { canonical: "/lp-qubic" },
  openGraph: {
    title: "Aigarth on Qubic",
    description: "Stake, network, chain mechanics, and Useful Proof of Work.",
    url: "/lp-qubic",
  },
  twitter: {
    card: "summary_large_image",
    title: "Aigarth on Qubic",
    description: "Stake, network, chain mechanics.",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
