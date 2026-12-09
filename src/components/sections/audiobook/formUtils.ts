export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value)
export const isPhone = (value: string) => /^\+?[\d\s-]{7,}$/.test(value)

export type ContactCheck = {
  emailBad: boolean
  phoneBad: boolean
  /** Neither an email nor a WhatsApp number was given. */
  missing: boolean
  ok: boolean
}

/** At least one of email / WhatsApp is needed, and whatever is filled in must look valid. */
export function checkContact(email: string, phone: string): ContactCheck {
  const e = email.trim()
  const p = phone.trim()
  const emailBad = Boolean(e) && !isEmail(e)
  const phoneBad = Boolean(p) && !isPhone(p)
  const missing = !e && !p
  return { emailBad, phoneBad, missing, ok: !emailBad && !phoneBad && !missing }
}
