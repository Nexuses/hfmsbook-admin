import type { CSSProperties } from 'react'
import { HEX_COLOR } from './textStyles'

/**
 * Per-section design settings edited visually in Admin. Stored as `data.sectionStyle`.
 * Everything is validated here, so stored values can never inject arbitrary CSS.
 */
export type SectionStyle = {
  bg?: string
  bgImage?: string
  overlay?: number // 0..80 (% black over the background image)
  color?: string
  paddingTop?: number
  paddingBottom?: number
  maxWidth?: number
  align?: 'left' | 'center' | 'right'
  hideOn?: 'mobile' | 'desktop'
  anchor?: string
}

const SAFE_URL = /^(https?:\/\/|\/)[^\s"')]+$/i

function num(value: unknown, min: number, max: number): number | undefined {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : undefined
}

export function readSectionStyle(data: Record<string, unknown> | undefined): SectionStyle {
  const raw = data?.sectionStyle
  if (!raw || typeof raw !== 'object') return {}
  const v = raw as Record<string, unknown>
  const s: SectionStyle = {}
  if (typeof v.bg === 'string' && HEX_COLOR.test(v.bg)) s.bg = v.bg
  if (typeof v.bgImage === 'string' && SAFE_URL.test(v.bgImage)) s.bgImage = v.bgImage
  const overlay = num(v.overlay, 0, 80)
  if (overlay) s.overlay = overlay
  if (typeof v.color === 'string' && HEX_COLOR.test(v.color)) s.color = v.color
  const pt = num(v.paddingTop, 0, 400)
  if (pt !== undefined) s.paddingTop = pt
  const pb = num(v.paddingBottom, 0, 400)
  if (pb !== undefined) s.paddingBottom = pb
  const mw = num(v.maxWidth, 320, 2400)
  if (mw !== undefined) s.maxWidth = mw
  if (v.align === 'left' || v.align === 'center' || v.align === 'right') s.align = v.align
  if (v.hideOn === 'mobile' || v.hideOn === 'desktop') s.hideOn = v.hideOn
  if (typeof v.anchor === 'string' && /^[A-Za-z][\w-]{0,40}$/.test(v.anchor)) s.anchor = v.anchor
  return s
}

export function hasSectionStyle(s: SectionStyle) {
  return Object.keys(s).length > 0
}

/** Wrapper props, or null when nothing is set (block then renders exactly as before). */
export function sectionStyleProps(data: Record<string, unknown> | undefined) {
  const s = readSectionStyle(data)
  if (!hasSectionStyle(s)) return null
  const style: Record<string, string | number> = {}
  const classes = ['cms-section-style']
  if (s.bg) {
    style['--ss-bg'] = s.bg
    classes.push('has-bg')
  }
  if (s.bgImage) {
    style['--ss-bg-image'] = `url("${s.bgImage}")`
    classes.push('has-bg-image')
  }
  if (s.overlay) style['--ss-overlay'] = String(s.overlay / 100)
  if (s.color) {
    style.color = s.color
    classes.push('has-color')
    style['--ss-color'] = s.color
  }
  if (s.paddingTop !== undefined) style.paddingTop = `${s.paddingTop}px`
  if (s.paddingBottom !== undefined) style.paddingBottom = `${s.paddingBottom}px`
  if (s.maxWidth) {
    style['--ss-max'] = `${s.maxWidth}px`
    classes.push('has-max')
  }
  if (s.align) style.textAlign = s.align
  if (s.hideOn) classes.push(`hide-on-${s.hideOn}`)
  return { className: classes.join(' '), style: style as CSSProperties, id: s.anchor }
}
