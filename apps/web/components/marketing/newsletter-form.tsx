"use client";

// Phase 26 Week 1 P1 — newsletter capture form.
// Brand voice: plain English, verb-first CTA, no "Subscribe to intelligence".
// Placed on the homepage and the blog index.

import * as React from "react";
import { Button } from "@aigarth/ui";
import { cn } from "@aigarth/utils";

interface NewsletterFormProps {
  source: string; // e.g. "home", "blog-index", "blog-post-{slug}"
  className?: string;
  variant?: "inline" | "card";
}

type Status = "idle" | "submitting" | "ok" | "error";

export function NewsletterForm({ source, className, variant = "card" }: NewsletterFormProps) {
  const [email, setEmail] = React.useState("");
  const [hp, setHp] = React.useState(""); // honeypot
  const [status, setStatus] = React.useState<Status>("idle");
  const [errorMsg, setErrorMsg] = React.useState<string>("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "submitting") return;
    setStatus("submitting");
    setErrorMsg("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source, hp }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error || "subscribe failed");
      }
      setStatus("ok");
      setEmail("");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "subscribe failed");
    }
  }

  const isInline = variant === "inline";

  if (status === "ok") {
    return (
      <div
        className={cn(
          "rounded-lg border border-border bg-card p-5",
          isInline && "p-3",
          className
        )}
        role="status"
      >
        <p className="text-sm text-foreground">
          Check your inbox. We sent a one-click confirm link.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className={cn(
        "rounded-lg border border-border bg-card",
        isInline ? "p-3" : "p-5",
        className
      )}
      noValidate
    >
      <label htmlFor={`nl-${source}`} className="block text-sm font-medium text-foreground">
        Get the weekly note
      </label>
      <p className="mt-1 text-xs text-muted-foreground">
        Product updates, new ANNs, and the build-in-public thread. One email a week.
      </p>
      <div className={cn("mt-3 flex gap-2", isInline && "flex-wrap")}>
        <input
          id={`nl-${source}`}
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          disabled={status === "submitting"}
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground/20"
        />
        <Button type="submit" disabled={status === "submitting"} size="sm">
          {status === "submitting" ? "Sending…" : "Subscribe"}
        </Button>
      </div>
      {/* Honeypot: real users won't see or fill this. Bots will. */}
      <input
        type="text"
        name="hp"
        tabIndex={-1}
        autoComplete="off"
        value={hp}
        onChange={(e) => setHp(e.target.value)}
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
        aria-hidden="true"
      />
      {status === "error" ? (
        <p className="mt-2 text-xs text-red-600" role="alert">
          {errorMsg || "Something went wrong. Try again."}
        </p>
      ) : null}
    </form>
  );
}

export default NewsletterForm;
