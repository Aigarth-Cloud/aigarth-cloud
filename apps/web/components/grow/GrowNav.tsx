"use client";

/**
 * GrowNav — the GROW experience navigation.
 *
 *   Four primary destinations (Grow, Garden, Experiments, Explore)
 *   plus a settings/profile affordance and a quick switch to
 *   Build. The visual language is intentionally minimal: a single
 *   row of links, a small logo, and a single action button.
 *
 *   This replaces (not hides) the existing DashboardNav when the
 *   user is on a /grow/* route. The replacement is done by the
 *   /grow/layout.tsx which simply doesn't render the dashboard
 *   chrome — see app/grow/layout.tsx.
 */

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sprout, Flower2, FlaskConical, Compass, Wrench, Settings, User } from "lucide-react";
import { cn } from "@aigarth/utils";
import { useExperience } from "@/lib/grow/use-experience";
import { logEvent } from "@/lib/grow/observability";

const LINKS = [
  { href: "/grow", label: "Grow", icon: Sprout },
  { href: "/grow/garden", label: "Garden", icon: Flower2 },
  { href: "/grow/experiments", label: "Experiments", icon: FlaskConical },
  { href: "/grow/explore", label: "Explore", icon: Compass },
] as const;

export function GrowNav() {
  const pathname = usePathname();
  const experience = useExperience();

  const onBuild = () => {
    experience.setMode("build");
    logEvent("mode_switch", { from: experience.mode, to: "build", source: "grow_nav" });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-grow-border bg-grow-substrate/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link href="/grow" className="flex items-center gap-2.5 text-grow-fg">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-grow-bio/15 text-grow-bio">
            <Sprout className="h-4 w-4" />
          </span>
          <span className="font-display text-base font-medium tracking-tight">
            Aigarth
            <span className="ml-1.5 text-grow-fg-dim">/ Grow</span>
          </span>
        </Link>

        <nav className="hidden flex-1 items-center gap-1 sm:flex">
          {LINKS.map((link) => {
            const Icon = link.icon;
            const active =
              pathname === link.href ||
              (link.href !== "/grow" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-grow-card text-grow-fg"
                    : "text-grow-fg-soft hover:bg-grow-card/60 hover:text-grow-fg",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/grow/settings"
            className={cn(
              "hidden h-9 w-9 items-center justify-center rounded-md text-grow-fg-soft hover:bg-grow-card hover:text-grow-fg sm:inline-flex",
              pathname === "/grow/settings" && "bg-grow-card text-grow-fg",
            )}
            aria-label="Settings"
            title="Settings"
          >
            <Settings className="h-4 w-4" />
          </Link>

          <button
            onClick={onBuild}
            className="hidden h-9 items-center gap-2 rounded-md border border-grow-border bg-grow-card px-3 text-xs font-medium text-grow-fg-soft transition-colors hover:border-grow-bio/40 hover:text-grow-fg sm:inline-flex"
            aria-label="Switch to Build mode"
            title="Switch to Build (developer) mode"
          >
            <Wrench className="h-3.5 w-3.5" />
            Build
          </button>

          <Link
            href="/grow/settings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-grow-bio/15 text-grow-bio hover:bg-grow-bio/25"
            aria-label="Profile"
            title="Profile"
          >
            <User className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Mobile bottom bar */}
      <nav className="flex items-center gap-1 overflow-x-auto border-t border-grow-border/60 px-3 py-2 sm:hidden">
        {LINKS.map((link) => {
          const Icon = link.icon;
          const active =
            pathname === link.href ||
            (link.href !== "/grow" && pathname.startsWith(link.href));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs",
                active
                  ? "bg-grow-bio/15 text-grow-bio"
                  : "text-grow-fg-soft hover:bg-grow-card/60",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {link.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
