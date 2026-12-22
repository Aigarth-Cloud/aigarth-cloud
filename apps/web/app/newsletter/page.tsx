// /newsletter — confirmation + unsubscribe landing page.
// Reads ?status= from the query string and shows the matching copy.

import Link from "next/link";

interface PageProps {
  searchParams: Promise<{ status?: string }>;
}

const MESSAGES: Record<string, { title: string; body: string }> = {
  confirmed: {
    title: "You're on the list.",
    body: "We'll send the next weekly note from hello@aigarth.cloud. Unsubscribe any time from the link in the footer.",
  },
  unsubscribed: {
    title: "You've been removed.",
    body: "Sorry to see you go. You can re-subscribe any time.",
  },
  invalid: {
    title: "Link expired or invalid.",
    body: "Try subscribing again from the homepage.",
  },
};

export default async function NewsletterPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const status = (searchParams.status || "default") in MESSAGES ? searchParams.status! : "invalid";
  const msg = MESSAGES[status] || MESSAGES.invalid!;
  return (
    <main className="mx-auto max-w-xl px-6 py-24">
      <h1 className="text-3xl font-semibold tracking-tight">{msg.title}</h1>
      <p className="mt-4 text-base text-muted-foreground">{msg.body}</p>
      <div className="mt-8">
        <Link href="/" className="text-sm text-foreground underline-offset-4 hover:underline">
          Back to the homepage →
        </Link>
      </div>
    </main>
  );
}
