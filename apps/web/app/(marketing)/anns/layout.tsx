import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ANN Marketplace",
  description:
    "Browse, deploy, and monetize Artificial Neural Networks on the Aigarth network. Chat, embeddings, image, voice, and more.",
  alternates: { canonical: "/anns" },
  openGraph: {
    title: "ANN Marketplace",
    description: "Browse, deploy, monetize ANNs. Chat, embeddings, image, voice.",
    url: "/anns",
  },
  twitter: {
    card: "summary_large_image",
    title: "ANN Marketplace",
    description: "Browse, deploy, monetize ANNs.",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
