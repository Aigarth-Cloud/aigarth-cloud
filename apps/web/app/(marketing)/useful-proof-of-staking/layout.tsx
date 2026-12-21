import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Useful Proof of Staking",
  description:
    "How Aigarth turns staked QUBIC into reserved compute, paid-out idle yield, and live governance. The mechanism, the economics, and the timeline.",
  alternates: { canonical: "/useful-proof-of-staking" },
  openGraph: {
    title: "Useful Proof of Staking",
    description: "How staked QUBIC becomes reserved compute, idle yield, and live governance.",
    url: "/useful-proof-of-staking",
  },
  twitter: {
    card: "summary_large_image",
    title: "Useful Proof of Staking",
    description: "Stake → reserve → earn when idle. The mechanism.",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
