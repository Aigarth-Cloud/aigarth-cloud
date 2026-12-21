"use client";

/**
 * Experience mode hook.
 *
 *   Tracks the user's "grow" vs "build" preference. The preference
 *   lives in localStorage (`aigarth-experience-mode`) and is also
 *   reflected on the `<html>` element via `data-experience="grow"
 *   | "build"`. CSS uses that attribute to theme the surface.
 *
 *   Migration:
 *     Existing users who have already visited `/dashboard/*`
 *     default to "build". Anyone else defaults to "grow". The
 *     default is set lazily: the first time `useExperience` is
 *     called, we look at `localStorage` and pick a default. The
 *     choice is then sticky.
 */

import * as React from "react";
import {
  readExperienceMode,
  writeExperienceMode,
  type ExperienceMode,
} from "./storage";

const DEFAULT_NEW_USER: ExperienceMode = "grow";
const DEFAULT_EXISTING_USER: ExperienceMode = "build";

interface UseExperience {
  mode: ExperienceMode;
  setMode: (mode: ExperienceMode) => void;
  toggle: () => void;
  mounted: boolean;
}

export function useExperience(): UseExperience {
  const [mode, setModeState] = React.useState<ExperienceMode>(DEFAULT_NEW_USER);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    const stored = readExperienceMode();
    let initial: ExperienceMode;
    if (stored) {
      initial = stored;
    } else if (hasExistingDashboardSession()) {
      initial = DEFAULT_EXISTING_USER;
    } else {
      initial = DEFAULT_NEW_USER;
    }
    setModeState(initial);
    applyToHtml(initial);
    setMounted(true);
  }, []);

  const setMode = React.useCallback((next: ExperienceMode) => {
    setModeState(next);
    writeExperienceMode(next);
    applyToHtml(next);
  }, []);

  const toggle = React.useCallback(() => {
    setModeState((prev) => {
      const next: ExperienceMode = prev === "grow" ? "build" : "grow";
      writeExperienceMode(next);
      applyToHtml(next);
      return next;
    });
  }, []);

  return { mode, setMode, toggle, mounted };
}

/** Reflect the mode on <html data-experience="...">. */
function applyToHtml(mode: ExperienceMode): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.experience = mode;
}

/**
 * Best-effort guess: has the user ever visited /dashboard before?
 *
 *   We can't tell from localStorage alone whether someone has an
 *   account, but we can look for signs: the session cookie isn't
 *   readable from JS (HttpOnly), so we use a marker the dashboard
 *   sets when it's rendered. Today no marker exists — so this
 *   returns false for everyone. The fallback still gives new users
 *   the GROW default, which is the desired behaviour.
 *
 *   When identity service lands a client-readable "have I ever
 *   logged in" flag, replace this stub.
 */
function hasExistingDashboardSession(): boolean {
  if (typeof document === "undefined") return false;
  try {
    return document.cookie.includes("aigarth_session=");
  } catch {
    return false;
  }
}
