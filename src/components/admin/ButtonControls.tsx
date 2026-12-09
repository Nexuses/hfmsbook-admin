import { ButtonsEditor } from '@/components/admin/ButtonsEditor'
import { editableButtons } from '@/lib/cms/buttons'

type ButtonControlsProps = {
  data: Record<string, unknown>
  onChange: (data: Record<string, unknown>) => void
}

/** "Extra buttons" panel under every block: lets any section (now or in future) get buttons. */
export function ButtonControls({ data, onChange }: ButtonControlsProps) {
  const count = editableButtons(data.extraButtons).length

  return (
    <details className="cms-textsizes" open={count > 0}>
      <summary>
        Extra buttons
        {count ? <span className="cms-textsizes-count">{count}</span> : null}
      </summary>
      <p className="cms-help">
        Add buttons that appear at the bottom of this section. Change the text, link and look, or
        remove them.
      </p>
      <ButtonsEditor
        buttons={data.extraButtons}
        onChange={(buttons) => {
          const next = { ...data }
          if (buttons.length) next.extraButtons = buttons
          else delete next.extraButtons
          onChange(next)
        }}
      />
    </details>
  )
}
