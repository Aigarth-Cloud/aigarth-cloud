/**
 * GROW layout.
 *
 *   Wraps every /grow/* route with the GROW experience chrome:
 *     - GrowNav (replaces the operator dashboard nav)
 *     - a focused main column
 *     - the theme selector still mounts (the user can switch back
 *       to Build at any time)
 *
 *   This layout is the *opposite* of /dashboard/layout.tsx: it
 *   applies the data-experience="grow" CSS hooks and uses a
 *   minimal nav. The /grow routes intentionally do not render
 *   the operator dashboard chrome, because the GROW surface is a
 *   separate mental model from the operator console.
 */

import { GrowNav } from "@/components/grow/GrowNav";
import { ThemeSelector } from "@/components/shared/theme-selector";
import { ExperienceApplier } from "./_components/ExperienceApplier";

export default function GrowLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grow-surface min-h-screen bg-grow-substrate text-grow-fg">
      <ExperienceApplier />
      <GrowNav />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
      <ThemeSelector />
    </div>
  );
}
