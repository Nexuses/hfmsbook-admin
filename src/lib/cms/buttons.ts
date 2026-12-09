/**
 * Editable buttons. Any block can carry `data.extraButtons`, and some blocks (like the home
 * hero) keep their main buttons in `data.buttons`. Each button is a label + link + look, so
 * admins can add, change or remove them without touching code.
 */
export type CmsButtonVariant = 'primary' | 'secondary'

export type CmsButton = {
  id: string
  label: string
  href: string
  variant: CmsButtonVariant
  newTab: boolean
}

const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|\/|#)/i

export function newButtonId() {
  return `btn_${Math.random().toString(36).slice(2, 8)}`
}

/** Only normal links are allowed (no javascript: and similar). */
export function safeHref(value: unknown): string {
  const href = typeof value === 'string' ? value.trim() : ''
  return SAFE_HREF.test(href) ? href : ''
}

export function readButtons(raw: unknown): CmsButton[] {
  if (!Array.isArray(raw)) return []
  const buttons: CmsButton[] = []
  raw.forEach((item, index) => {
    if (!item || typeof item !== 'object') return
    const v = item as Record<string, unknown>
    const label = typeof v.label === 'string' ? v.label.trim() : ''
    if (!label) return
    buttons.push({
      id: typeof v.id === 'string' && v.id ? v.id : `btn_${index}`,
      label,
      href: safeHref(v.href) || '#',
      variant: v.variant === 'secondary' ? 'secondary' : 'primary',
      newTab: v.newTab === true,
    })
  })
  return buttons
}

/** Buttons for the editor: keeps blank rows so a new button can be typed in. */
export function editableButtons(raw: unknown): CmsButton[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item) => item && typeof item === 'object')
    .map((item, index) => {
      const v = item as Record<string, unknown>
      return {
        id: typeof v.id === 'string' && v.id ? v.id : `btn_${index}`,
        label: typeof v.label === 'string' ? v.label : '',
        href: typeof v.href === 'string' ? v.href : '',
        variant: v.variant === 'secondary' ? 'secondary' : 'primary',
        newTab: v.newTab === true,
      }
    })
}
