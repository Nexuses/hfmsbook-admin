import { useCallback, useEffect, useRef, useState } from 'react'
import { richBodyToHtml } from '@/lib/cms/sanitizeHtml'

const BLOCK_OPTIONS = [
  { value: 'p', label: 'Paragraph' },
  { value: 'h1', label: 'Heading 1' },
  { value: 'h2', label: 'Heading 2' },
  { value: 'h3', label: 'Heading 3' },
  { value: 'h4', label: 'Heading 4' },
  { value: 'h5', label: 'Heading 5' },
  { value: 'h6', label: 'Heading 6' },
]

type RichTextEditorProps = {
  value: string
  onChange: (html: string) => void
  label?: string
}

export function RichTextEditor({ value, onChange, label = 'Body' }: RichTextEditorProps) {
  const areaRef = useRef<HTMLDivElement>(null)
  const lastEmitted = useRef<string | null>(null)
  const [block, setBlock] = useState('p')

  // Load the saved value into the editor (first load / switching blocks), but never
  // overwrite what the user is typing.
  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    if (value === lastEmitted.current) return
    el.innerHTML = richBodyToHtml(value || '') || '<p><br></p>'
    lastEmitted.current = value
  }, [value])

  const emit = useCallback(() => {
    const el = areaRef.current
    if (!el) return
    const html = el.innerHTML
    const empty = !el.textContent?.trim() && !/<(ul|ol|li|h[1-6])\b/i.test(html)
    const next = empty ? '' : html
    lastEmitted.current = next
    onChange(next)
  }, [onChange])

  const syncBlock = useCallback(() => {
    const el = areaRef.current
    if (!el || !el.contains(document.getSelection()?.anchorNode || null)) return
    const current = String(document.queryCommandValue('formatBlock') || '').toLowerCase()
    const match = BLOCK_OPTIONS.find((option) => option.value === current)
    setBlock(match ? match.value : 'p')
  }, [])

  useEffect(() => {
    document.addEventListener('selectionchange', syncBlock)
    return () => document.removeEventListener('selectionchange', syncBlock)
  }, [syncBlock])

  function run(command: string, arg?: string) {
    areaRef.current?.focus()
    document.execCommand(command, false, arg)
    emit()
    syncBlock()
  }

  function setBlockType(tag: string) {
    run('formatBlock', `<${tag}>`)
  }

  function addLink() {
    const url = window.prompt('Link address (https://...)')
    if (url === null) return
    if (!url.trim()) run('unlink')
    else run('createLink', url.trim())
  }

  // Keep the text selection while a toolbar button is pressed.
  const keepSelection = (event: React.MouseEvent) => event.preventDefault()

  return (
    <div className="cms-rte">
      <span className="cms-rte-label">{label}</span>
      <div className="cms-rte-toolbar" role="toolbar" aria-label="Text formatting">
        <select
          className="cms-rte-select"
          aria-label="Text style"
          value={block}
          onChange={(event) => setBlockType(event.target.value)}
        >
          {BLOCK_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button type="button" title="Bold" onMouseDown={keepSelection} onClick={() => run('bold')}>
          <strong>B</strong>
        </button>
        <button type="button" title="Italic" onMouseDown={keepSelection} onClick={() => run('italic')}>
          <em>I</em>
        </button>
        <button type="button" title="Underline" onMouseDown={keepSelection} onClick={() => run('underline')}>
          <u>U</u>
        </button>
        <button type="button" title="Strikethrough" onMouseDown={keepSelection} onClick={() => run('strikeThrough')}>
          <s>S</s>
        </button>
        <button type="button" title="Bulleted list" onMouseDown={keepSelection} onClick={() => run('insertUnorderedList')}>
          • List
        </button>
        <button type="button" title="Numbered list" onMouseDown={keepSelection} onClick={() => run('insertOrderedList')}>
          1. List
        </button>
        <button type="button" title="Quote" onMouseDown={keepSelection} onClick={() => setBlockType('blockquote')}>
          Quote
        </button>
        <button type="button" title="Add or remove link" onMouseDown={keepSelection} onClick={addLink}>
          Link
        </button>
        <button type="button" title="Clear formatting" onMouseDown={keepSelection} onClick={() => run('removeFormat')}>
          Clear
        </button>
      </div>
      <div
        ref={areaRef}
        className="cms-rte-area"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        onFocus={() => {
          document.execCommand('defaultParagraphSeparator', false, 'p')
          const el = areaRef.current
          if (el && !el.textContent?.trim() && !el.querySelector('li')) {
            el.innerHTML = '<p><br></p>'
          }
        }}
        onInput={emit}
        onBlur={emit}
        onPaste={(event) => {
          // Paste as plain text so pasted web/Word styling can't leak in.
          event.preventDefault()
          const text = event.clipboardData.getData('text/plain')
          document.execCommand('insertText', false, text)
        }}
      />
    </div>
  )
}
