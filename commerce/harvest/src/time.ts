/**
 * Instants are compared as instants. Publishers write `dateModified` and
 * `expires_at` with offsets and fractions of their own, so the strings are
 * parsed before two are compared; a string that is no date compares with
 * nothing.
 */
export function instant(value: string | null | undefined): number | null {
  if (typeof value !== "string") return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

/** True when both parse and `a` is strictly after `b`. */
export function isAfter(a: string | null | undefined, b: string | null | undefined): boolean {
  const x = instant(a);
  const y = instant(b);
  return x !== null && y !== null && x > y;
}
