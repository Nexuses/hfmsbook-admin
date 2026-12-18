export function normalizeEmail(value: unknown) {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  return email
}

export function normalizeRequiredText(value: unknown, max = 200) {
  if (typeof value !== 'string') return null
  const text = value.trim().replace(/\s+/g, ' ')
  if (!text || text.length > max) return null
  return text
}

export function normalizeOptionalText(value: unknown, max = 200) {
  if (value == null || value === '') return ''
  if (typeof value !== 'string') return null
  const text = value.trim().replace(/\s+/g, ' ')
  if (text.length > max) return null
  return text
}

export function normalizeMobile(value: unknown) {
  if (value == null || value === '') return ''
  if (typeof value !== 'string') return null
  const mobile = value.trim().replace(/\s+/g, ' ')
  if (mobile.length < 7 || mobile.length > 24) return null
  if (!/^[+\d][\d\s()-]*$/.test(mobile)) return null
  return mobile
}

export function normalizeOtpCode(value: unknown) {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const code = String(value).trim()
  if (!/^\d{6}$/.test(code)) return null
  return code
}

export function normalizePurpose(value: unknown): 'signup' | 'login' | null {
  if (value === 'signup' || value === 'login') return value
  return null
}

export function asBoolean(value: unknown) {
  return value === true || value === 'true' || value === 1 || value === '1'
}
