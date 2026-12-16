/**
 * Resolve a CMS string field.
 * - Missing key → use fallback (site default)
 * - Present empty string → keep empty (intentional remove/hide)
 * - Present non-empty → trimmed value
 */
export function cmsPick(
  source: Record<string, unknown> | null | undefined,
  key: string,
  fallback: string,
): string {
  if (!source || !(key in source)) return fallback
  const value = source[key]
  if (typeof value !== 'string') return fallback
  return value.trim()
}

/** Same as cmsPick for nested heading objects. */
export function cmsHeadingPick(
  heading: Record<string, unknown> | null | undefined,
  key: string,
  fallback: string,
): string {
  return cmsPick(heading, key, fallback)
}

/** True when any of the strings has visible content. */
export function hasCmsText(...values: Array<string | undefined | null>) {
  return values.some((value) => Boolean(value && value.trim()))
}
