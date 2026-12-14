import { useState } from 'react'
import { normalizeSize, type ElementStyle } from '@/lib/cms/elementStyles'
import type { ElementSelection } from '@/lib/cms/visualBridge'

type Patch = Partial<Record<keyof ElementStyle, unknown>>

type Props = {
  sel: ElementSelection
  style: ElementStyle
  onPatch: (patch: Patch, coalesce?: string) => void
  onSelectCrumb: (key: string) => void
  onReset: () => void
}

/** Text box for a CSS size ("320", "50%", "auto"); applied on Enter / blur. */
function SizeInput({
  label,
  value,
  placeholder,
  onCommit,
}: {
  label: string
  value?: string
  placeholder?: string
  onCommit: (value: string | undefined) => void
}) {
  const [text, setText] = useState(value || '')
  const [bad, setBad] = useState(false)

  function commit() {
    const raw = text.trim()
    if (!raw) {
      setBad(false)
      if (value) onCommit(undefined)
      return
    }
    const size = normalizeSize(raw)
    if (!size) {
      setBad(true)
      return
    }
    setBad(false)
    setText(size)
    if (size !== value) onCommit(size)
  }

  return (
    <label className="cms-field">
      <span>{label}</span>
      <input
        value={text}
        placeholder={placeholder || 'auto'}
        aria-invalid={bad}
        className={bad ? 'cms-ve-bad' : undefined}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
        }}
      />
    </label>
  )
}

function NumInput({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value?: number
  min: number
  max: number
  onChange: (value: number | undefined) => void
}) {
  return (
    <label className="cms-field cms-ve-num">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={value ?? ''}
        placeholder="–"
        onChange={(e) => {
          const raw = e.target.value
          if (raw === '') return onChange(undefined)
          const n = Number(raw)
          if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)))
        }}
      />
    </label>
  )
}

export function ElementStyleControls({ sel, style, onPatch, onSelectCrumb, onReset }: Props) {
  const key = sel.key
  const changed = Object.keys(style).length

  const box = (kind: 'p' | 'm', label: string) => {
    const min = kind === 'p' ? 0 : -400
    const sides = ['t', 'r', 'b', 'l'] as const
    const names = { t: 'Top', r: 'Right', b: 'Bottom', l: 'Left' }
    return (
      <div className="cms-field">
        <span>{label}</span>
        <div className="cms-ve-grid4">
          {sides.map((side) => {
            const prop = `${kind}${side}` as keyof ElementStyle
            return (
              <NumInput
                key={prop}
                label={names[side]}
                min={min}
                max={400}
                value={style[prop] as number | undefined}
                onChange={(v) => onPatch({ [prop]: v }, `el:${key}:${prop}`)}
              />
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="cms-ve-element">
      <div className="cms-ve-right-head">
        <div>
          <strong>Box: {sel.label}</strong>
          <small>
            {sel.w} × {sel.h} px{changed ? ` · ${changed} change${changed === 1 ? '' : 's'}` : ''}
          </small>
        </div>
        {changed ? (
          <button type="button" className="cms-ghost-btn" onClick={onReset}>
            Reset box
          </button>
        ) : null}
      </div>

      <div className="cms-ve-crumbs" aria-label="Select a parent box">
        {sel.crumbs.map((crumb, index) => (
          <button
            key={crumb.key}
            type="button"
            className={index === sel.crumbs.length - 1 ? 'is-active' : ''}
            onClick={() => onSelectCrumb(crumb.key)}
          >
            {crumb.label}
          </button>
        ))}
      </div>
      <p className="cms-help" style={{ margin: 0 }}>
        Drag the handles on the page to resize (Shift keeps proportions), drag ✥ to move, arrow keys nudge.
      </p>

      <details className="cms-textsizes" open>
        <summary>Size</summary>
        <div className="cms-ve-grid2">
          <SizeInput
            key={`w:${style.width ?? ''}`}
            label="Width"
            value={style.width}
            placeholder={`${sel.w}px`}
            onCommit={(v) => onPatch({ width: v })}
          />
          <SizeInput
            key={`h:${style.height ?? ''}`}
            label="Height"
            value={style.height}
            placeholder={`${sel.h}px`}
            onCommit={(v) => onPatch({ height: v })}
          />
          <SizeInput
            key={`mh:${style.minHeight ?? ''}`}
            label="Min height"
            value={style.minHeight}
            onCommit={(v) => onPatch({ minHeight: v })}
          />
          <SizeInput
            key={`mw:${style.maxWidth ?? ''}`}
            label="Max width"
            value={style.maxWidth}
            onCommit={(v) => onPatch({ maxWidth: v })}
          />
        </div>
        <div className="cms-ds-row">
          <button type="button" className="cms-ghost-btn" onClick={() => onPatch({ width: '100%' })}>
            Fill width
          </button>
          <button type="button" className="cms-ghost-btn" onClick={() => onPatch({ width: undefined, height: undefined })}>
            Auto size
          </button>
        </div>
        <p className="cms-help" style={{ margin: 0 }}>
          Use px, %, vw, vh, rem or auto. A bare number means px.
        </p>
      </details>

      <details className="cms-textsizes">
        <summary>Position</summary>
        <div className="cms-ve-grid2">
          <NumInput label="Move X (px)" min={-3000} max={3000} value={style.moveX} onChange={(v) => onPatch({ moveX: v }, `el:${key}:mx`)} />
          <NumInput label="Move Y (px)" min={-3000} max={3000} value={style.moveY} onChange={(v) => onPatch({ moveY: v }, `el:${key}:my`)} />
        </div>
        {style.moveX !== undefined || style.moveY !== undefined ? (
          <button type="button" className="cms-ghost-btn" onClick={() => onPatch({ moveX: undefined, moveY: undefined })}>
            Reset position
          </button>
        ) : null}
      </details>

      <details className="cms-textsizes">
        <summary>Spacing</summary>
        {box('p', 'Padding (inside)')}
        {box('m', 'Margin (outside)')}
        <NumInput label="Gap between children (px)" min={0} max={200} value={style.gap} onChange={(v) => onPatch({ gap: v }, `el:${key}:gap`)} />
      </details>

      <details className="cms-textsizes" open>
        <summary>Appearance</summary>
        <label className="cms-field">
          <span>Corner radius: {style.radius ?? 'default'}</span>
          <div className="cms-ds-row">
            <input
              type="range"
              min={0}
              max={200}
              value={style.radius ?? 0}
              onChange={(e) => onPatch({ radius: Number(e.target.value) }, `el:${key}:radius`)}
            />
            {style.radius !== undefined ? (
              <button type="button" className="cms-ghost-btn" onClick={() => onPatch({ radius: undefined })}>
                Reset
              </button>
            ) : null}
          </div>
        </label>
        <div className="cms-field">
          <span>Fill colour</span>
          <div className="cms-ds-row">
            <input
              type="color"
              value={style.bg && style.bg.length === 7 ? style.bg : '#ffffff'}
              onChange={(e) => onPatch({ bg: e.target.value }, `el:${key}:bg`)}
            />
            <code>{style.bg || 'default'}</code>
            {style.bg ? (
              <button type="button" className="cms-ghost-btn" onClick={() => onPatch({ bg: undefined })}>
                Clear
              </button>
            ) : null}
          </div>
        </div>
        <label className="cms-field">
          <span>Opacity: {style.opacity ?? 100}%</span>
          <input
            type="range"
            min={0}
            max={100}
            value={style.opacity ?? 100}
            onChange={(e) => {
              const v = Number(e.target.value)
              onPatch({ opacity: v === 100 ? undefined : v }, `el:${key}:opacity`)
            }}
          />
        </label>
        <label className="cms-field">
          <span>Shadow</span>
          <select value={style.shadow || ''} onChange={(e) => onPatch({ shadow: e.target.value || undefined })}>
            <option value="">None / default</option>
            <option value="sm">Small</option>
            <option value="md">Medium</option>
            <option value="lg">Large</option>
            <option value="xl">Extra large</option>
          </select>
        </label>
      </details>

      <details className="cms-textsizes">
        <summary>Border</summary>
        <div className="cms-ve-grid2">
          <NumInput label="Width (px)" min={0} max={24} value={style.borderWidth} onChange={(v) => onPatch({ borderWidth: v }, `el:${key}:bw`)} />
          <label className="cms-field">
            <span>Style</span>
            <select value={style.borderStyle || 'solid'} onChange={(e) => onPatch({ borderStyle: e.target.value })}>
              <option value="solid">Solid</option>
              <option value="dashed">Dashed</option>
              <option value="dotted">Dotted</option>
            </select>
          </label>
        </div>
        <div className="cms-field">
          <span>Colour</span>
          <div className="cms-ds-row">
            <input
              type="color"
              value={style.borderColor && style.borderColor.length === 7 ? style.borderColor : '#111111'}
              onChange={(e) => onPatch({ borderColor: e.target.value }, `el:${key}:bc`)}
            />
            <code>{style.borderColor || '#111111'}</code>
          </div>
        </div>
      </details>

      <label className="cms-toggle">
        <input type="checkbox" checked={Boolean(style.hide)} onChange={(e) => onPatch({ hide: e.target.checked || undefined })} />
        Hide this box on the live site (stays selectable here, dimmed)
      </label>
    </div>
  )
}
