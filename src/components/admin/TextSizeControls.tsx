import {
  TEXT_LEVELS,
  TEXT_LEVEL_LABELS,
  TEXT_SIZE_PRESETS,
  readTextSizes,
  type TextLevel,
} from '@/lib/cms/textSizes'

type TextSizeControlsProps = {
  data: Record<string, unknown>
  onChange: (data: Record<string, unknown>) => void
}

/** "Text sizes" panel shown under every block: pick a size for each heading level and paragraph. */
export function TextSizeControls({ data, onChange }: TextSizeControlsProps) {
  const sizes = readTextSizes(data)
  const activeCount = Object.keys(sizes).length

  function setSize(level: TextLevel, key: string) {
    const next = { ...sizes }
    if (key) next[level] = key
    else delete next[level]
    const nextData = { ...data }
    if (Object.keys(next).length) nextData.textSizes = next
    else delete nextData.textSizes
    onChange(nextData)
  }

  return (
    <details className="cms-textsizes" open={activeCount > 0}>
      <summary>
        Text sizes
        {activeCount ? <span className="cms-textsizes-count">{activeCount} changed</span> : null}
      </summary>
      <p className="cms-help">
        Choose the size for headings and paragraphs in this section. &ldquo;Default&rdquo; keeps the
        original design.
      </p>
      <div className="cms-textsizes-grid">
        {TEXT_LEVELS.map((level) => (
          <label key={level} className="cms-field">
            <span>{TEXT_LEVEL_LABELS[level]}</span>
            <select value={sizes[level] || ''} onChange={(event) => setSize(level, event.target.value)}>
              <option value="">Default (original design)</option>
              {TEXT_SIZE_PRESETS.map((preset) => (
                <option key={preset.key} value={preset.key}>
                  {preset.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {activeCount ? (
        <button type="button" className="cms-ghost-btn" onClick={() => onChange(stripSizes(data))}>
          Reset all text sizes
        </button>
      ) : null}
    </details>
  )
}

function stripSizes(data: Record<string, unknown>) {
  const next = { ...data }
  delete next.textSizes
  return next
}
