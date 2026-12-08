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
}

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
  return resolved
}

export function normalizeText(value: string) {
  return value.replace(/\s+/g, ' ').trim()
}
