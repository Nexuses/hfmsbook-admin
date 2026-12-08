/**
 * UAT branch only: every database name gets a "_uat" suffix, so this deployment can never
 * read or write the production databases, even if production env vars are copied over.
 */
export function uatDbName(name: string) {
  const trimmed = name.trim()
  return trimmed.endsWith('_uat') ? trimmed : `${trimmed}_uat`
}
