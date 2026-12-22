"use client";

/**
 * ExperienceApplier — a thin client component that re-asserts
 * `data-experience="grow"` on <html> while the user is on a
 * /grow/* route.
 *
 *   Why this exists in addition to use-experience.ts:
 *     - use-experience is a hook called inside other components.
 *       We want the <html data-experience="..."> attribute to be
 *       set as early as possible in the page lifecycle so the CSS
 *       variables apply before paint. Mounting this in the GROW
 *       layout does exactly that.
 *
 *   It also fires a `return_visit` event once per session so the
 *   observability panel can count unique GROW sessions.
 */

import * as React from "react";
import { useExperience } from "@/lib/grow/use-experience";
import { logEvent, ensureSession } from "@/lib/grow/observability";

export function ExperienceApplier() {
  const experience = useExperience();

  React.useEffect(() => {
    ensureSession();
    logEvent("return_visit", { experience: experience.mode });
    // We only want this once per mount, not on every mode flip.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
