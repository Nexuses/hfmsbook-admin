/** Use CMS array when provided (including empty). Fall back only when the field is absent. */
export function resolveCmsList<T>(value: unknown, fallback: T[]): T[] {
  return Array.isArray(value) ? (value as T[]) : fallback
}

export function hasCmsList(value: unknown): value is unknown[] {
  return Array.isArray(value)
}
