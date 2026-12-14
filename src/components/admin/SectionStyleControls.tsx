import { useState } from 'react'
import { MediaPicker } from '@/components/admin/MediaPicker'
import { readSectionStyle, type SectionStyle } from '@/lib/cms/sectionStyle'

type Props = {
  data: Record<string, unknown>
  onChange: (data: Record<string, unknown>) => void
}

/** "Design" panel: background, spacing, width, alignment and visibility for a whole section. */
export function SectionStyleControls({ data, onChange }: Props) {
  const style = readSectionStyle(data)
  const [picking, setPicking] = useState(false)

  function update(patch: Partial<Record<keyof SectionStyle, unknown>>) {
    const merged: Record<string, unknown> = { ...style, ...patch }
    for (const key of Object.keys(merged)) {
      const v = merged[key]
      if (v === undefined || v === '' || v === null || Number.isNaN(v)) delete merged[key]
    }
    const next = { ...data }
    if (Object.keys(merged).length) next.sectionStyle = merged
    else delete next.sectionStyle
    onChange(next)
  }

  const number = (key: keyof SectionStyle, label: string, min: number, max: number, step = 4) => (
    <label className="cms-field">
      <span>
        {label}
        {style[key] !== undefined ? `: ${style[key]}px` : ': default'}
      </span>
      <div className="cms-ds-row">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={(style[key] as number | undefined) ?? 0}
          onChange={(e) => update({ [key]: Number(e.target.value) })}
        />
        {style[key] !== undefined ? (
          <button type="button" className="cms-ghost-btn" onClick={() => update({ [key]: undefined })}>
            Reset
          </button>
        ) : null}
      </div>
    </label>
  )

  const count = Object.keys(style).length

  return (
    <details className="cms-textsizes" open>
      <summary>
        Design
        {count ? <span className="cms-textsizes-count">{count}</span> : null}
      </summary>
      <p className="cms-help">Background, spacing, width and alignment for this whole section.</p>
      <div className="cms-fields">
        <div className="cms-field">
          <span>Background colour</span>
          <div className="cms-ds-row">
            <input type="color" value={style.bg || '#ffffff'} onChange={(e) => update({ bg: e.target.value })} />
            <code>{style.bg || 'default'}</code>
            {style.bg ? (
              <button type="button" className="cms-ghost-btn" onClick={() => update({ bg: undefined })}>
                Clear
              </button>
            ) : null}
          </div>
        </div>
        <div className="cms-field">
          <span>Background image</span>
          <div className="cms-ds-row">
            {style.bgImage ? <img src={style.bgImage} alt="" className="cms-ds-thumb" /> : null}
            <button type="button" className="cms-ghost-btn" onClick={() => setPicking(true)}>
              {style.bgImage ? 'Change' : 'Choose image'}
            </button>
            {style.bgImage ? (
              <button type="button" className="cms-ghost-btn" onClick={() => update({ bgImage: undefined, overlay: undefined })}>
                Remove
              </button>
            ) : null}
          </div>
        </div>
        {style.bgImage ? (
          <label className="cms-field">
            <span>Dark overlay: {style.overlay ?? 0}%</span>
            <input
              type="range"
              min={0}
              max={80}
              step={5}
              value={style.overlay ?? 0}
              onChange={(e) => update({ overlay: Number(e.target.value) })}
            />
          </label>
        ) : null}
        <div className="cms-field">
          <span>Text colour (whole section)</span>
          <div className="cms-ds-row">
            <input type="color" value={style.color || '#111111'} onChange={(e) => update({ color: e.target.value })} />
            <code>{style.color || 'default'}</code>
            {style.color ? (
              <button type="button" className="cms-ghost-btn" onClick={() => update({ color: undefined })}>
                Clear
              </button>
            ) : null}
          </div>
        </div>
        {number('paddingTop', 'Space above', 0, 320)}
        {number('paddingBottom', 'Space below', 0, 320)}
        {number('maxWidth', 'Content max width', 320, 1800, 20)}
        <div className="cms-field">
          <span>Text alignment</span>
          <div className="cms-ds-row">
            {(['left', 'center', 'right'] as const).map((a) => (
              <button
                key={a}
                type="button"
                className={`cms-ghost-btn${style.align === a ? ' is-active' : ''}`}
                onClick={() => update({ align: style.align === a ? undefined : a })}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
        <label className="cms-field">
          <span>Show on</span>
          <select
            value={style.hideOn || ''}
            onChange={(e) => update({ hideOn: e.target.value || undefined })}
          >
            <option value="">All screens</option>
            <option value="desktop">Mobile only (hide on desktop)</option>
            <option value="mobile">Desktop only (hide on mobile)</option>
          </select>
        </label>
        <label className="cms-field">
          <span>Anchor id (for menu links like #my-section)</span>
          <input
            value={style.anchor || ''}
            placeholder="my-section"
            onChange={(e) => update({ anchor: e.target.value.replace(/[^\w-]/g, '') })}
          />
        </label>
        {count ? (
          <button
            type="button"
            className="cms-ghost-btn"
            onClick={() => {
              const next = { ...data }
              delete next.sectionStyle
              onChange(next)
            }}
          >
            Reset all design settings
          </button>
        ) : null}
      </div>
      <MediaPicker
        open={picking}
        kind="image"
        onClose={() => setPicking(false)}
        onSelect={(media) => update({ bgImage: media.url })}
      />
    </details>
  )
}
