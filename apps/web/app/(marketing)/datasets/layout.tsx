import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Public Datasets",
  description:
    "Browse the public dataset catalog on Aigarth. Train your own ANN or publish your own. Tagged, licensed, ready for fine-tuning.",
  alternates: { canonical: "/datasets" },
  openGraph: {
    title: "Aigarth Public Datasets",
    description: "Browse, train on, or publish datasets. Tagged, licensed, ready.",
    url: "/datasets",
  },
  twitter: {
    card: "summary_large_image",
    title: "Aigarth Public Datasets",
    description: "Tagged, licensed, ready for fine-tuning.",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
