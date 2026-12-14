/**
 * Per-element design ("Figma-style" box editing). Any element inside a section can get its own
 * size, spacing, radius, fill, border, shadow, opacity, offset or be hidden.
 *
 * Stored on the block as `data.elementStyles = { "<path>": { ...style } }` where the path is a
 * chain of `tag:position` steps from the section's content root, e.g. `section:1>div:2>h2:1`.
 * The page renders these as a scoped <style> block (server-side, so there is no flash), and every
 * value is validated here so nothing arbitrary can reach the CSS.
 */
export type ElementStyle = {
  width?: string
  height?: string
  minHeight?: string
  maxWidth?: string
  pt?: number
  pr?: number
  pb?: number
  pl?: number
  mt?: number
  mr?: number
  mb?: number
  ml?: number
  radius?: number
  bg?: string
  borderWidth?: number
  borderColor?: string
  borderStyle?: 'solid' | 'dashed' | 'dotted'
  opacity?: number
  shadow?: 'sm' | 'md' | 'lg' | 'xl'
  gap?: number
  moveX?: number
  moveY?: number
  hide?: boolean
}

export type ElementStyles = Record<string, ElementStyle>

const KEY_RE = /^[a-z][a-z0-9-]{0,24}:\d{1,3}(>[a-z][a-z0-9-]{0,24}:\d{1,3}){0,24}$/
const SIZE_RE = /^(auto|\d{1,4}(\.\d{1,2})?(px|%|vw|vh|rem|em))$/
const COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i

const NUMBER_RANGES: Record<string, [number, number]> = {
  pt: [0, 400],
  pr: [0, 400],
  pb: [0, 400],
  pl: [0, 400],
  mt: [-400, 400],
  mr: [-400, 400],
  mb: [-400, 400],
  ml: [-400, 400],
  radius: [0, 999],
  borderWidth: [0, 24],
  opacity: [0, 100],
  gap: [0, 200],
  moveX: [-3000, 3000],
  moveY: [-3000, 3000],
}

const SIZE_KEYS = ['width', 'height', 'minHeight', 'maxWidth'] as const

const SHADOWS: Record<string, string> = {
  sm: '0 1px 3px rgba(0,0,0,.18)',
  md: '0 6px 16px rgba(0,0,0,.2)',
  lg: '0 14px 34px rgba(0,0,0,.26)',
  xl: '0 26px 60px rgba(0,0,0,.34)',
}

export function isValidSize(value: string) {
  return SIZE_RE.test(value.trim())
}

/** "320" -> "320px"; returns '' when it is not a usable size. */
export function normalizeSize(value: string): string {
  const v = value.trim().toLowerCase()
  if (!v) return ''
  const withUnit = /^\d{1,4}(\.\d{1,2})?$/.test(v) ? `${v}px` : v
  return SIZE_RE.test(withUnit) ? withUnit : ''
}

function cleanStyle(raw: unknown): ElementStyle {
  const style: ElementStyle = {}
  if (!raw || typeof raw !== 'object') return style
  const v = raw as Record<string, unknown>
  for (const key of SIZE_KEYS) {
    const value = v[key]
    if (typeof value === 'string' && SIZE_RE.test(value.trim())) style[key] = value.trim()
  }
  for (const [key, [min, max]] of Object.entries(NUMBER_RANGES)) {
    const value = v[key]
    if (typeof value === 'number' && Number.isFinite(value)) {
      ;(style as Record<string, unknown>)[key] = Math.min(max, Math.max(min, Math.round(value * 10) / 10))
    }
  }
  if (typeof v.bg === 'string' && COLOR_RE.test(v.bg)) style.bg = v.bg
  if (typeof v.borderColor === 'string' && COLOR_RE.test(v.borderColor)) style.borderColor = v.borderColor
  if (v.borderStyle === 'solid' || v.borderStyle === 'dashed' || v.borderStyle === 'dotted') {
    style.borderStyle = v.borderStyle
  }
  if (v.shadow === 'sm' || v.shadow === 'md' || v.shadow === 'lg' || v.shadow === 'xl') style.shadow = v.shadow
  if (v.hide === true) style.hide = true
  return style
}

export function readElementStyles(data: Record<string, unknown> | undefined): ElementStyles {
  const raw = data?.elementStyles
  if (!raw || typeof raw !== 'object') return {}
  const out: ElementStyles = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!KEY_RE.test(key)) continue
    const style = cleanStyle(value)
    if (Object.keys(style).length) out[key] = style
  }
  return out
}

/** Merge `patch` into one element's style. A key set to undefined / '' / false is removed. */
export function applyElementStylePatch(
  data: Record<string, unknown>,
  key: string,
  patch: Partial<Record<keyof ElementStyle, unknown>>,
): Record<string, unknown> {
  if (!KEY_RE.test(key)) return data
  const styles = readElementStyles(data)
  const merged: Record<string, unknown> = { ...styles[key], ...patch }
  for (const k of Object.keys(merged)) {
    const value = merged[k]
    if (value === undefined || value === null || value === '' || value === false || Number.isNaN(value)) {
      delete merged[k]
    }
  }
  const style = cleanStyle(merged)
  const next = { ...styles }
  if (Object.keys(style).length) next[key] = style
  else delete next[key]
  const out = { ...data }
  if (Object.keys(next).length) out.elementStyles = next
  else delete out.elementStyles
  return out
}

export function clearElementStyle(data: Record<string, unknown>, key: string) {
  const styles = readElementStyles(data)
  delete styles[key]
  const out = { ...data }
  if (Object.keys(styles).length) out.elementStyles = styles
  else delete out.elementStyles
  return out
}

export function safeBlockId(id: string) {
  return id.replace(/[^\w-]/g, '')
}

function selectorFor(blockId: string, key: string) {
  const steps = key.split('>').map((step) => {
    const [tag, n] = step.split(':')
    return `${tag}:nth-child(${n})`
  })
  return `[data-eb="${safeBlockId(blockId)}"] > ${steps.join(' > ')}`
}

/** CSS for a block's element styles. In the editor, "hidden" elements are dimmed instead of removed. */
export function elementStylesCss(blockId: string, styles: ElementStyles, editor = false): string {
  const rules: string[] = []
  for (const [key, s] of Object.entries(styles)) {
    const d: string[] = []
    const add = (prop: string, value: string | number) => d.push(`${prop}:${value} !important`)
    if (s.width || s.height) add('box-sizing', 'border-box')
    if (s.width) add('width', s.width)
    if (s.height) add('height', s.height)
    if (s.minHeight) add('min-height', s.minHeight)
    if (s.maxWidth) add('max-width', s.maxWidth)
    if (s.pt !== undefined) add('padding-top', `${s.pt}px`)
    if (s.pr !== undefined) add('padding-right', `${s.pr}px`)
    if (s.pb !== undefined) add('padding-bottom', `${s.pb}px`)
    if (s.pl !== undefined) add('padding-left', `${s.pl}px`)
    if (s.mt !== undefined) add('margin-top', `${s.mt}px`)
    if (s.mr !== undefined) add('margin-right', `${s.mr}px`)
    if (s.mb !== undefined) add('margin-bottom', `${s.mb}px`)
    if (s.ml !== undefined) add('margin-left', `${s.ml}px`)
    if (s.radius !== undefined) {
      add('border-radius', `${s.radius}px`)
      add('overflow', 'hidden')
    }
    if (s.bg) add('background-color', s.bg)
    if (s.borderWidth !== undefined) {
      add('border-width', `${s.borderWidth}px`)
      add('border-style', s.borderStyle || 'solid')
      add('border-color', s.borderColor || '#111111')
    } else if (s.borderStyle || s.borderColor) {
      if (s.borderStyle) add('border-style', s.borderStyle)
      if (s.borderColor) add('border-color', s.borderColor)
    }
    if (s.opacity !== undefined) add('opacity', s.opacity / 100)
    if (s.shadow) add('box-shadow', SHADOWS[s.shadow])
    if (s.gap !== undefined) add('gap', `${s.gap}px`)
    if (s.moveX !== undefined || s.moveY !== undefined) {
      add('translate', `${s.moveX || 0}px ${s.moveY || 0}px`)
    }
    if (s.hide) {
      if (editor) {
        add('opacity', 0.22)
        add('outline', '1px dashed #b45309')
      } else add('display', 'none')
    }
    if (d.length) rules.push(`${selectorFor(blockId, key)}{${d.join(';')}}`)
  }
  return rules.join('\n')
}
