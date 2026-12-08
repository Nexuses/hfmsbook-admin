import type { CSSProperties } from 'react'

/**
 * Per-section text size overrides, chosen in the admin ("Text sizes" panel on every block).
 * Stored on the block as data.textSizes = { h1: 'xl', p: 'base', ... }. Only preset keys are
 * ever turned into CSS, so stored values can never inject arbitrary styles.
 */
export const TEXT_LEVELS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p'] as const
export type TextLevel = (typeof TEXT_LEVELS)[number]

export const TEXT_LEVEL_LABELS: Record<TextLevel, string> = {
  h1: 'Heading 1 (h1)',
  h2: 'Heading 2 (h2)',
  h3: 'Heading 3 (h3)',
  h4: 'Heading 4 (h4)',
  h5: 'Heading 5 (h5)',
  h6: 'Heading 6 (h6)',
  p: 'Paragraph (p)',
}

export const TEXT_SIZE_PRESETS = [
  { key: 'xxl', label: 'Display (largest)', css: 'clamp(44px, 7vw, 84px)' },
  { key: 'h1', label: 'Heading 1 size', css: 'clamp(34px, 5vw, 56px)' },
  { key: 'h2', label: 'Heading 2 size', css: 'clamp(28px, 4vw, 44px)' },
  { key: 'h3', label: 'Heading 3 size', css: 'clamp(24px, 3.2vw, 34px)' },
  { key: 'h4', label: 'Heading 4 size', css: 'clamp(20px, 2.6vw, 28px)' },
  { key: 'h5', label: 'Heading 5 size', css: 'clamp(18px, 2.2vw, 22px)' },
  { key: 'h6', label: 'Heading 6 size', css: 'clamp(15px, 1.8vw, 18px)' },
  { key: 'lead', label: 'Large paragraph', css: '20px' },
  { key: 'base', label: 'Paragraph size', css: '17px' },
  { key: 'small', label: 'Small', css: '14px' },
  { key: 'xs', label: 'Extra small', css: '12px' },
] as const

const PRESET_CSS: Record<string, string> = Object.fromEntries(
  TEXT_SIZE_PRESETS.map((preset) => [preset.key, preset.css]),
)

export function presetCss(key: string): string | undefined {
  return PRESET_CSS[key]
}

export type TextSizes = Partial<Record<TextLevel, string>>

export function readTextSizes(data: Record<string, unknown> | undefined): TextSizes {
  const raw = data?.textSizes
  if (!raw || typeof raw !== 'object') return {}
  const sizes: TextSizes = {}
  for (const level of TEXT_LEVELS) {
    const key = (raw as Record<string, unknown>)[level]
    if (typeof key === 'string' && PRESET_CSS[key]) sizes[level] = key
  }
  return sizes
}

/** Wrapper props for a block, or null when the block has no overrides (renders untouched). */
export function textSizeWrapperProps(data: Record<string, unknown> | undefined) {
  const sizes = readTextSizes(data)
  const levels = TEXT_LEVELS.filter((level) => sizes[level])
  if (!levels.length) return null

  const style: Record<string, string> = {}
  const attrs: Record<string, string> = {}
  for (const level of levels) {
    style[`--cms-ts-${level}`] = PRESET_CSS[sizes[level] as string]
    attrs[`data-ts-${level}`] = '1'
  }
  return { style: style as CSSProperties, attrs }
}
