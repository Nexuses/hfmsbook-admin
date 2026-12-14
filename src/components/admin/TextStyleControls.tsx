import { useMemo, useState } from 'react'
import { TEXT_SIZE_PRESETS } from '@/lib/cms/textSizes'
import { collectTextEntries, readTextStyles, type TextStyle } from '@/lib/cms/textStyles'

type TextStyleControlsProps = {
  data: Record<string, unknown>
  onChange: (data: Record<string, unknown>) => void
}

function snippet(value: string) {
  const text = value.replace(/\s+/g, ' ').trim()
  return text.length > 70 ? `${text.slice(0, 70)}…` : text
}

/**
 * "Style each text" panel: lists every visible text in the block (titles, card text, FAQ
 * items...) and lets you set its size and bold / italic / underline individually.
 */
export function TextStyleControls({ data, onChange }: TextStyleControlsProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const styles = readTextStyles(data)
  const changedCount = Object.keys(styles).length

  const entries = useMemo(() => (open ? collectTextEntries(data) : []), [open, data])
  const visible = query.trim()
    ? entries.filter((entry) =>
        `${entry.label} ${entry.value}`.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : entries

  function update(path: string, patch: Partial<TextStyle>) {
    const nextStyle: TextStyle = { ...styles[path], ...patch }
    if (!nextStyle.size) delete nextStyle.size
    if (!nextStyle.bold) delete nextStyle.bold
    if (!nextStyle.italic) delete nextStyle.italic
    if (!nextStyle.underline) delete nextStyle.underline
    if (!nextStyle.color) delete nextStyle.color
    if (!nextStyle.align) delete nextStyle.align

    const nextStyles = { ...styles }
    if (Object.keys(nextStyle).length) nextStyles[path] = nextStyle
    else delete nextStyles[path]

    const nextData = { ...data }
    if (Object.keys(nextStyles).length) nextData.textStyles = nextStyles
    else delete nextData.textStyles
    onChange(nextData)
  }

  function resetAll() {
    const nextData = { ...data }
    delete nextData.textStyles
    onChange(nextData)
  }

  return (
    <details
      className="cms-textstyles"
      open={open || changedCount > 0}
      onToggle={(event) => setOpen((event.currentTarget as HTMLDetailsElement).open)}
    >
      <summary>
        Style each text
        {changedCount ? <span className="cms-textsizes-count">{changedCount} styled</span> : null}
      </summary>
      <p className="cms-help">
        Every title, paragraph and label in this section is listed below. Pick a size and Bold /
        Italic / Underline for each one. Leave a text on &ldquo;Default&rdquo; to keep the original
        design.
      </p>

      {open || changedCount > 0 ? (
        <>
          <input
            className="cms-textstyles-search"
            type="search"
            placeholder="Search text in this section…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className="cms-textstyles-list">
            {(entries.length ? visible : collectTextEntries(data)).map((entry) => {
              const style = styles[entry.path] || {}
              return (
                <div key={entry.path} className="cms-textstyles-row">
                  <div className="cms-textstyles-text">
                    <small>{entry.label}</small>
                    <span>{snippet(entry.value)}</span>
                  </div>
                  <div className="cms-textstyles-controls">
                    <select
                      aria-label={`Size for ${entry.label}`}
                      value={style.size || ''}
                      onChange={(event) => update(entry.path, { size: event.target.value || undefined })}
                    >
                      <option value="">Default size</option>
                      {TEXT_SIZE_PRESETS.map((preset) => (
                        <option key={preset.key} value={preset.key}>
                          {preset.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className={style.bold ? 'is-on' : ''}
                      aria-pressed={Boolean(style.bold)}
                      title="Bold"
                      onClick={() => update(entry.path, { bold: !style.bold })}
                    >
                      <strong>B</strong>
                    </button>
                    <button
                      type="button"
                      className={style.italic ? 'is-on' : ''}
                      aria-pressed={Boolean(style.italic)}
                      title="Italic"
                      onClick={() => update(entry.path, { italic: !style.italic })}
                    >
                      <em>I</em>
                    </button>
                    <button
                      type="button"
                      className={style.underline ? 'is-on' : ''}
                      aria-pressed={Boolean(style.underline)}
                      title="Underline"
                      onClick={() => update(entry.path, { underline: !style.underline })}
                    >
                      <u>U</u>
                    </button>
                  </div>
                </div>
              )
            })}
            {!visible.length && entries.length ? <p className="cms-empty">No text matches your search.</p> : null}
          </div>
          {changedCount ? (
            <button type="button" className="cms-ghost-btn" onClick={resetAll}>
              Reset all text styling
            </button>
          ) : null}
        </>
      ) : null}
    </details>
  )
}
