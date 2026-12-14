import { presetCss } from './textSizes'

/**
 * Per-text styling for any block. Each visible text value in a block's data (titles, card
 * text, FAQ questions...) can get its own size + bold/italic/underline from the admin.
 * Stored as data.textStyles = { "<path to the text>": { size, bold, italic, underline } }.
 * Only preset keys / booleans are stored, so nothing arbitrary reaches the page's CSS.
 */
export type TextStyle = {
  size?: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  /** Hex colour like #ff0000 (validated). */
  color?: string
  align?: 'left' | 'center' | 'right'
}

export const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

export type TextStyles = Record<string, TextStyle>

export type TextEntry = {
  path: string
  label: string
  value: string
}

// Keys whose values are never visible text (links, media, ids, dates, config).
const NON_TEXT_KEYS = new Set([
  'id',
  'key',
  'url',
  'src',
  'href',
  'link',
  'image',
  'cardImage',
  'heroImage',
  'video',
  'videoUrl',
  'poster',
  'thumbnail',
  'icon',
  'slug',
  'isoDate',
  'startIso',
  'date',
  'theme',
  'className',
  'color',
  'type',
  'kind',
  'template',
  'status',
  'blockType',
  'youtubeId',
  'alt',
  'registerUrl',
  'embedUrl',
  'logo',
  'mimeType',
  'textStyles',
  'textSizes',
  'sectionStyle',
  'elementStyles',
])

function isVisibleText(value: string) {
  const text = value.trim()
  if (text.length < 2) return false
  if (!/[\p{L}\p{N}]/u.test(text)) return false
  if (/^(https?:)?\/\/\S+$/i.test(text)) return false
  if (/^\/[^\s]*$/.test(text)) return false
  if (/^[\w./-]+\.(png|jpe?g|gif|webp|svg|mp4|webm|pdf)$/i.test(text)) return false
  return true
}

function prettyKey(key: string) {
  const spaced = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

export function collectTextEntries(data: unknown): TextEntry[] {
  const entries: TextEntry[] = []

  function walk(node: unknown, path: string[], labels: string[]) {
    if (typeof node === 'string') {
      if (isVisibleText(node)) {
        entries.push({ path: path.join('.'), label: labels.join(' › '), value: node })
      }
      return
    }
    if (Array.isArray(node)) {
      node.forEach((item, index) => walk(item, [...path, String(index)], [...labels, `#${index + 1}`]))
      return
    }
    if (node && typeof node === 'object') {
      for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
        if (NON_TEXT_KEYS.has(key)) continue
        walk(value, [...path, key], [...labels, prettyKey(key)])
      }
    }
  }

  walk(data, [], [])
  return entries
}

export function getByPath(data: unknown, path: string): unknown {
  let node: unknown = data
  for (const part of path.split('.')) {
    if (node === null || node === undefined) return undefined
    node = (node as Record<string, unknown>)[part]
  }
  return node
}

export function readTextStyles(data: Record<string, unknown> | undefined): TextStyles {
  const raw = data?.textStyles
  if (!raw || typeof raw !== 'object') return {}
  const styles: TextStyles = {}
  for (const [path, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue
    const v = value as Record<string, unknown>
    const style: TextStyle = {}
    if (typeof v.size === 'string' && presetCss(v.size)) style.size = v.size
    if (v.bold === true) style.bold = true
    if (v.italic === true) style.italic = true
    if (v.underline === true) style.underline = true
    if (typeof v.color === 'string' && HEX_COLOR.test(v.color)) style.color = v.color
    if (v.align === 'left' || v.align === 'center' || v.align === 'right') style.align = v.align
    if (Object.keys(style).length) styles[path] = style
  }
  return styles
}

export function styleToCss(style: TextStyle): Record<string, string> {
  const css: Record<string, string> = {}
  if (style.size) css['font-size'] = presetCss(style.size) as string
  if (style.bold) css['font-weight'] = '800'
  if (style.italic) css['font-style'] = 'italic'
  if (style.underline) css['text-decoration'] = 'underline'
  if (style.color) css.color = style.color
  if (style.align) css['text-align'] = style.align
  return css
}

export type ResolvedTextStyle = { value: string; css: Record<string, string> }

/** Pair each stored style with the text it currently applies to. */
export function resolveTextStyles(data: Record<string, unknown> | undefined): ResolvedTextStyle[] {
  const styles = readTextStyles(data)
  const resolved: ResolvedTextStyle[] = []
  for (const [path, style] of Object.entries(styles)) {
    const value = getByPath(data, path)
    if (typeof value === 'string' && value.trim()) {
      resolved.push({ value, css: styleToCss(style) })
    }
  }
  // Texts typed with line breaks (Enter in the visual editor) keep those breaks on the page.
  for (const entry of collectTextEntries(data)) {
    if (/[\r\n]/.test(entry.value)) resolved.push({ value: entry.value, css: { 'white-space': 'pre-line' } })
  }
  return resolved
}

export function normalizeText(value: string) {
  return value.replace(/\s+/g, ' ').trim()
}

/**
 * Elements inside `root` whose whole text is exactly `value` (innermost only). Shared by the
 * text-style scope and the visual editor so both map data text to rendered DOM the same way.
 */
export function findTextElements(root: HTMLElement, value: string): HTMLElement[] {
  const key = normalizeText(value)
  if (!key) return []
  const found: HTMLElement[] = []
  root
    .querySelectorAll<HTMLElement>(
      'h1,h2,h3,h4,h5,h6,p,span,b,strong,em,i,a,button,li,label,small,blockquote,figcaption,div,td,th,dt,dd',
    )
    .forEach((el) => {
      if (normalizeText(el.textContent || '') !== key) return
      for (const child of Array.from(el.children)) {
        if (normalizeText(child.textContent || '') === key) return
      }
      found.push(el)
    })
  return found
}

export function setByPath(data: Record<string, unknown>, path: string, value: unknown) {
  const parts = path.split('.')
  const clone = structuredClone(data)
  let node: Record<string, unknown> = clone
  for (let i = 0; i < parts.length - 1; i++) {
    const next = node[parts[i]]
    if (next === null || typeof next !== 'object') return clone
    node = next as Record<string, unknown>
  }
  node[parts[parts.length - 1]] = value
  return clone
}

/** Every string leaf (including URLs) with its path, for mapping images and links. */
export function collectStringLeaves(data: unknown): { path: string; value: string }[] {
  const out: { path: string; value: string }[] = []
  function walk(node: unknown, path: string[]) {
    if (typeof node === 'string') {
      if (node) out.push({ path: path.join('.'), value: node })
    } else if (Array.isArray(node)) {
      node.forEach((item, i) => walk(item, [...path, String(i)]))
    } else if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (k === 'textStyles' || k === 'textSizes' || k === 'sectionStyle' || k === 'elementStyles') continue
        walk(v, [...path, k])
      }
    }
  }
  walk(data, [])
  return out
}
