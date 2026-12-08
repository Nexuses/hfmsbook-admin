/**
 * Small allow-list HTML sanitizer for admin-authored rich text. Runs on the server and the
 * client (no DOM needed). Only the tags below survive; every attribute is dropped except a
 * safe `href` on links. Anything else is removed or escaped.
 */
const ALLOWED_TAGS = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'br',
  'strong',
  'em',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'a',
  'blockquote',
])

const TAG_ALIASES: Record<string, string> = {
  b: 'strong',
  i: 'em',
  strike: 's',
  del: 's',
  div: 'p',
}

function escapeText(value: string) {
  return value.replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function safeHref(raw: string) {
  const href = raw.trim()
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(href)) return href.replace(/"/g, '&quot;')
  return ''
}

function readHref(attrs: string) {
  const match = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i)
  return match ? safeHref(match[1] ?? match[2] ?? match[3] ?? '') : ''
}

export function sanitizeRichHtml(input: string): string {
  const withoutDangerous = input
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed)\b[\s\S]*?<\/\1\s*>/gi, '')
  const parts = withoutDangerous.split(/(<\/?[a-zA-Z][a-zA-Z0-9]*(?:\s[^>]*)?\/?>)/)

  let out = ''
  for (const part of parts) {
    const tag = part.match(/^<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s[^>]*)?)\/?>$/)
    if (!tag) {
      out += escapeText(part)
      continue
    }
    const closing = tag[1] === '/'
    const rawName = tag[2].toLowerCase()
    const name = TAG_ALIASES[rawName] || rawName
    if (!ALLOWED_TAGS.has(name)) continue
    if (name === 'br') {
      if (!closing) out += '<br>'
      continue
    }
    if (closing) {
      out += `</${name}>`
      continue
    }
    if (name === 'a') {
      const href = readHref(tag[3] || '')
      out += href ? `<a href="${href}" target="_blank" rel="noopener noreferrer">` : '<a>'
      continue
    }
    out += `<${name}>`
  }
  return out
}

/** True when the stored body already contains HTML tags (vs. legacy plain text). */
export function looksLikeHtml(value: string) {
  return /<\/?[a-z][a-z0-9]*[\s>/]/i.test(value)
}

/** Legacy plain-text bodies become paragraphs; HTML bodies are sanitized. */
export function richBodyToHtml(value: string): string {
  const body = value.trim()
  if (!body) return ''
  if (looksLikeHtml(body)) {
    const clean = sanitizeRichHtml(body)
    if (/<(p|h[1-6]|ul|ol|blockquote)\b/i.test(clean)) return clean
    // Only inline tags (e.g. a bold word in legacy text): wrap into paragraphs.
    return `<p>${clean.replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>')}</p>`
  }
  return body
    .split(/\n{2,}/)
    .map((chunk) => `<p>${escapeText(chunk).replace(/\n/g, '<br>')}</p>`)
    .join('')
}
