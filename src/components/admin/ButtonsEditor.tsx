import { editableButtons, newButtonId, type CmsButton } from '@/lib/cms/buttons'

type ButtonsEditorProps = {
  buttons: unknown
  onChange: (buttons: CmsButton[]) => void
  /** Called when the admin wants the original buttons back (optional). */
  onReset?: () => void
}

/** Add / edit / remove / reorder buttons: label, link, look and "open in new tab". */
export function ButtonsEditor({ buttons, onChange, onReset }: ButtonsEditorProps) {
  const list = editableButtons(buttons)

  function update(index: number, patch: Partial<CmsButton>) {
    onChange(list.map((button, i) => (i === index ? { ...button, ...patch } : button)))
  }

  function move(index: number, by: number) {
    const target = index + by
    if (target < 0 || target >= list.length) return
    const next = [...list]
    const moved = next[index]
    next[index] = next[target]
    next[target] = moved
    onChange(next)
  }

  return (
    <div className="cms-buttons-editor">
      {list.length === 0 ? <p className="cms-help">No buttons. Add one below.</p> : null}
      {list.map((button, index) => (
        <div key={button.id} className="cms-subgrid cms-button-row">
          <label className="cms-field">
            <span>Button text</span>
            <input value={button.label} onChange={(e) => update(index, { label: e.target.value })} />
          </label>
          <label className="cms-field">
            <span>Link (https://…, /page, #section, mailto:, tel:)</span>
            <input value={button.href} onChange={(e) => update(index, { href: e.target.value })} />
          </label>
          <label className="cms-field">
            <span>Look</span>
            <select
              value={button.variant}
              onChange={(e) =>
                update(index, { variant: e.target.value === 'secondary' ? 'secondary' : 'primary' })
              }
            >
              <option value="primary">Filled</option>
              <option value="secondary">Outline</option>
            </select>
          </label>
          <label className="cms-toggle">
            <input
              type="checkbox"
              checked={button.newTab}
              onChange={(e) => update(index, { newTab: e.target.checked })}
            />
            Open in new tab
          </label>
          <div className="cms-inline-actions">
            <button
              type="button"
              className="cms-ghost-btn"
              onClick={() => move(index, -1)}
              disabled={index === 0}
            >
              Up
            </button>
            <button
              type="button"
              className="cms-ghost-btn"
              onClick={() => move(index, 1)}
              disabled={index === list.length - 1}
            >
              Down
            </button>
            <button
              type="button"
              className="cms-danger-btn"
              onClick={() => onChange(list.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        </div>
      ))}
      <div className="cms-inline-actions">
        <button
          type="button"
          className="cms-ghost-btn"
          onClick={() =>
            onChange([
              ...list,
              { id: newButtonId(), label: 'New button', href: '#', variant: 'primary', newTab: false },
            ])
          }
        >
          Add button
        </button>
        {onReset ? (
          <button type="button" className="cms-ghost-btn" onClick={onReset}>
            Restore original buttons
          </button>
        ) : null}
      </div>
    </div>
  )
}
