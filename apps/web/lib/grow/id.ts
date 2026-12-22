/**
 * Tiny id helper. Lives in its own file so non-engine callers
 * (e.g. the prompt page) can mint an experiment id without
 * pulling the entire engine module.
 */

export function newExperimentId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  const r = () =>
    Math.floor(Math.random() * 0x10000).toString(16).padStart(4, "0");
  return `${r()}${r()}-${r()}-4${r().slice(1)}-${r()}-${r()}${r()}${r()}`;
}
