import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BlockFieldEditor } from '@/components/admin/BlockFieldEditor'
import { ElementStyleControls } from '@/components/admin/ElementStyleControls'
import { ButtonControls } from '@/components/admin/ButtonControls'
import { MediaPicker } from '@/components/admin/MediaPicker'
import { SectionStyleControls } from '@/components/admin/SectionStyleControls'
import { TextSizeControls } from '@/components/admin/TextSizeControls'
import { TextStyleControls } from '@/components/admin/TextStyleControls'
import { BLOCK_CATALOG, createBlock } from '@/lib/cms/blocks'
import { applyElementStylePatch, clearElementStyle, readElementStyles, type ElementStyle } from '@/lib/cms/elementStyles'
import { setByPath } from '@/lib/cms/textStyles'
import {
  VISUAL_DRAG_MIME,
  VISUAL_SRC,
  isBridgeMessage,
  type EditTool,
  type ElementSelection,
  type ParentToCanvas,
} from '@/lib/cms/visualBridge'
import type { CmsBlock, CmsBlockType } from '@/lib/cms/types'

type Device = 'desktop' | 'tablet' | 'mobile'
const DEVICE_WIDTH: Record<Device, string> = { desktop: '100%', tablet: '768px', mobile: '390px' }

type VisualEditorProps = {
  pageId: string
  layout: CmsBlock[]
  onChange: (layout: CmsBlock[], coalesce?: string) => void
  onUndo: () => void
  onRedo: () => void
  onSave: () => void
  canUndo: boolean
  canRedo: boolean
  /** Bumped by the parent after undo/redo so the canvas remounts changed sections. */
  historyTick: number
  dirty?: boolean
  busy?: boolean
  published?: boolean
  onPublish?: () => void
}

export function VisualEditor({
  pageId,
  layout,
  onChange,
  onUndo,
  onRedo,
  onSave,
  canUndo,
  canRedo,
  historyTick,
  dirty = false,
  busy = false,
  published = false,
  onPublish,
}: VisualEditorProps) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [device, setDevice] = useState<Device>('desktop')
  const [interactive, setInteractive] = useState(false)
  const [tool, setTool] = useState<EditTool>('text')
  const [elSel, setElSel] = useState<ElementSelection | null>(null)
  const [leftTab, setLeftTab] = useState<'add' | 'layers'>('add')
  const [leftOpen, setLeftOpen] = useState(true)
  const [query, setQuery] = useState('')
  const [fullscreen, setFullscreen] = useState(false)
  const [pick, setPick] = useState<{ blockId: string; path: string } | null>(null)

  useEffect(() => {
    if (!fullscreen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false)
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [fullscreen])

  const layoutRef = useRef(layout)
  const fromCanvas = useRef<CmsBlock[] | null>(null)
  const lastTick = useRef(historyTick)
  useEffect(() => {
    layoutRef.current = layout
  }, [layout])

  const selected = useMemo(() => layout.find((b) => b.id === selectedId) || null, [layout, selectedId])

  const send = useCallback((message: ParentToCanvas) => {
    frameRef.current?.contentWindow?.postMessage(message, window.location.origin)
  }, [])

  // Push editor state to the canvas whenever it changes outside the canvas.
  useEffect(() => {
    if (!ready) return
    const external = layout !== fromCanvas.current
    const remount = external && lastTick.current !== historyTick
    lastTick.current = historyTick
    send({ src: VISUAL_SRC, type: 'state', layout, selectedId, interactive, tool, external, remount })
  }, [ready, layout, selectedId, interactive, tool, historyTick, send])

  const selectBlock = useCallback(
    (id: string | null) => {
      setSelectedId(id)
      if (!id) return
      const block = layoutRef.current.find((b) => b.id === id)
      // Blocks saved with empty data get their starting content so the panel has fields to edit.
      if (block && Object.keys(block.data || {}).length === 0) {
        const catalog = BLOCK_CATALOG.find((item) => item.type === block.blockType)
        if (catalog?.defaultData) {
          const next = layoutRef.current.map((b) =>
            b.id === id ? { ...b, data: structuredClone(catalog.defaultData as Record<string, unknown>) } : b,
          )
          onChange(next)
        }
      }
    },
    [onChange],
  )

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return
      if (!isBridgeMessage(event.data)) return
      const msg = event.data as { type: string } & Record<string, unknown>
      switch (msg.type) {
        case 'ready':
          setReady(true)
          break
        case 'layout':
          fromCanvas.current = msg.layout as CmsBlock[]
          setSelectedId((msg.selectedId as string | null) ?? null)
          onChange(msg.layout as CmsBlock[], msg.coalesce as string | undefined)
          break
        case 'select':
          selectBlock((msg.id as string | null) ?? null)
          break
        case 'elementSelect':
          setElSel((msg.sel as ElementSelection | null) ?? null)
          break
        case 'pickMedia':
          setPick({ blockId: msg.blockId as string, path: msg.path as string })
          break
        case 'undo':
          onUndo()
          break
        case 'redo':
          onRedo()
          break
        case 'save':
          onSave()
          break
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [onChange, onUndo, onRedo, onSave, selectBlock])

  function updateSelected(data: Record<string, unknown>, coalesce?: string) {
    if (!selected) return
    onChange(
      layoutRef.current.map((b) => (b.id === selected.id ? { ...b, data } : b)),
      coalesce || `panel:${selected.id}`,
    )
  }

  function patchElement(patch: Partial<Record<keyof ElementStyle, unknown>>, coalesce?: string) {
    if (!elSel) return
    const target = elSel
    onChange(
      layoutRef.current.map((b) =>
        b.id === target.blockId ? { ...b, data: applyElementStylePatch(b.data, target.key, patch) } : b,
      ),
      coalesce || `el:${target.key}`,
    )
  }

  function resetElement() {
    if (!elSel) return
    const target = elSel
    onChange(
      layoutRef.current.map((b) => (b.id === target.blockId ? { ...b, data: clearElementStyle(b.data, target.key) } : b)),
    )
  }

  function patchBlock(id: string, patch: Partial<CmsBlock>) {
    onChange(layoutRef.current.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  }

  function addBlock(type: CmsBlockType) {
    const block = createBlock(type)
    onChange([...layoutRef.current, block])
    setSelectedId(block.id)
  }

  function moveLayer(id: string, delta: number) {
    const list = [...layoutRef.current]
    const from = list.findIndex((b) => b.id === id)
    const to = from + delta
    if (from < 0 || to < 0 || to >= list.length) return
    const [item] = list.splice(from, 1)
    list.splice(to, 0, item)
    onChange(list)
  }

  const items = BLOCK_CATALOG.filter((item) => {
    const n = query.trim().toLowerCase()
    return !n || `${item.label} ${item.description} ${item.type}`.toLowerCase().includes(n)
  })

  return (
    <div className={`cms-ve${leftOpen ? '' : ' is-left-collapsed'}${fullscreen ? ' is-fullscreen' : ''}`}>
      <aside className="cms-ve-left">
        <div className="cms-ve-tabs">
          <button type="button" className={leftTab === 'add' ? 'is-active' : ''} onClick={() => setLeftTab('add')}>
            Add
          </button>
          <button type="button" className={leftTab === 'layers' ? 'is-active' : ''} onClick={() => setLeftTab('layers')}>
            Layers
          </button>
          <button type="button" className="cms-ve-collapse" onClick={() => setLeftOpen(false)} title="Hide panel">
            «
          </button>
        </div>
        {leftTab === 'add' ? (
          <>
            <input
              type="search"
              className="cms-palette-search"
              placeholder="Search sections…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <p className="cms-help" style={{ margin: 0 }}>
              Drag a section onto the page, or click to add it at the end.
            </p>
            <div className="cms-ve-list">
              {items.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  className="cms-palette-item"
                  draggable
                  title={item.description}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'copy'
                    e.dataTransfer.setData(VISUAL_DRAG_MIME, item.type)
                    e.dataTransfer.setData('text/plain', item.type)
                  }}
                  onClick={() => addBlock(item.type)}
                >
                  <span className="cms-palette-grip" aria-hidden>
                    ⋮⋮
                  </span>
                  <span className="cms-palette-text">
                    <strong>{item.label}</strong>
                    <small>{item.description}</small>
                  </span>
                  <span className="cms-palette-add" aria-hidden>
                    +
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="cms-ve-list">
            {layout.map((block, index) => (
              <div
                key={block.id}
                className={`cms-ve-layer${block.id === selectedId ? ' is-selected' : ''}${block.enabled ? '' : ' is-off'}`}
              >
                <button type="button" className="cms-ve-layer-name" onClick={() => {
                  selectBlock(block.id)
                  send({ src: VISUAL_SRC, type: 'select', id: block.id })
                }}>
                  <strong>{block.label}</strong>
                  <small>{block.blockType}</small>
                </button>
                <button type="button" className="cms-ghost-btn" disabled={index === 0} onClick={() => moveLayer(block.id, -1)}>
                  ↑
                </button>
                <button
                  type="button"
                  className="cms-ghost-btn"
                  disabled={index === layout.length - 1}
                  onClick={() => moveLayer(block.id, 1)}
                >
                  ↓
                </button>
                <button type="button" className="cms-ghost-btn" onClick={() => patchBlock(block.id, { enabled: !block.enabled })}>
                  {block.enabled ? 'Hide' : 'Show'}
                </button>
              </div>
            ))}
            {!layout.length ? <p className="cms-empty">No sections yet.</p> : null}
          </div>
        )}
      </aside>

      <section className="cms-ve-stage">
        <div className="cms-ve-bar">
          {!leftOpen ? (
            <button type="button" className="cms-ghost-btn" onClick={() => setLeftOpen(true)}>
              » Sections
            </button>
          ) : null}
          <div className="cms-ve-devices" role="group" aria-label="Preview width">
            {(['desktop', 'tablet', 'mobile'] as Device[]).map((d) => (
              <button key={d} type="button" className={device === d ? 'is-active' : ''} onClick={() => setDevice(d)}>
                {d === 'desktop' ? 'Desktop' : d === 'tablet' ? 'Tablet' : 'Mobile'}
              </button>
            ))}
          </div>
          <div className="cms-ve-devices" role="group" aria-label="Edit tool">
            <button
              type="button"
              className={tool === 'text' ? 'is-active' : ''}
              onClick={() => setTool('text')}
              title="Click text to type, hover images and links to replace them"
            >
              Edit content
            </button>
            <button
              type="button"
              className={tool === 'box' ? 'is-active' : ''}
              onClick={() => setTool('box')}
              title="Select any box: resize, move, round corners, fill, border, spacing"
            >
              Edit boxes
            </button>
          </div>
          <button type="button" className="cms-ghost-btn" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">
            ↶ Undo
          </button>
          <button type="button" className="cms-ghost-btn" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">
            ↷ Redo
          </button>
          <label className="cms-toggle" title="Try buttons, menus and animations like a visitor">
            <input type="checkbox" checked={interactive} onChange={(e) => setInteractive(e.target.checked)} />
            Test interactions
          </label>
          <span className="cms-help cms-ve-hint">
            Click any text to type (Enter = new line, click away or Ctrl+Enter = done), hover images/links to replace, click a section to style it.
          </span>
          {fullscreen ? (
            <>
              <button type="button" className="cms-primary-btn" onClick={onSave} disabled={busy}>
                {busy ? 'Saving…' : dirty ? 'Save*' : 'Save'}
              </button>
              {onPublish && !published ? (
                <button type="button" className="cms-primary-btn" onClick={onPublish} disabled={busy}>
                  Publish now
                </button>
              ) : null}
            </>
          ) : null}
          <button
            type="button"
            className="cms-ghost-btn"
            onClick={() => setFullscreen((v) => !v)}
            title={fullscreen ? 'Exit full screen (Esc)' : 'Edit in full screen'}
          >
            {fullscreen ? '✕ Exit full screen' : '⤢ Full screen'}
          </button>
        </div>
        <div className="cms-ve-frame-wrap">
          <iframe
            ref={frameRef}
            key={pageId}
            title="Visual editor"
            className="cms-ve-frame"
            style={{ width: DEVICE_WIDTH[device] }}
            src={`/admin/pages/${pageId}/canvas`}
          />
          {!ready ? <div className="cms-ve-loading">Loading the page…</div> : null}
        </div>
      </section>

      <aside className="cms-ve-right">
        {selected ? (
          <>
            <div className="cms-ve-right-head">
              <div>
                <strong>{selected.label}</strong>
                <small>{selected.blockType}</small>
              </div>
              <button type="button" className="cms-ghost-btn" onClick={() => setSelectedId(null)}>
                Done
              </button>
            </div>
            <label className="cms-field">
              <span>Section name (admin only)</span>
              <input
                value={selected.label}
                onChange={(e) => patchBlock(selected.id, { label: e.target.value })}
              />
            </label>
            {tool === 'box' && elSel && elSel.blockId === selected.id ? (
              <ElementStyleControls
                sel={elSel}
                style={readElementStyles(selected.data)[elSel.key] || {}}
                onPatch={patchElement}
                onSelectCrumb={(key) => send({ src: VISUAL_SRC, type: 'selectElement', blockId: selected.id, key })}
                onReset={resetElement}
              />
            ) : tool === 'box' ? (
              <p className="cms-banner">Click any box on the page to resize and style it.</p>
            ) : null}
            <SectionStyleControls data={selected.data || {}} onChange={(d) => updateSelected(d, `design:${selected.id}`)} />
            <details className="cms-textsizes" open>
              <summary>Content</summary>
              <BlockFieldEditor block={selected} onChange={(d) => updateSelected(d)} />
            </details>
            <ButtonControls data={selected.data || {}} onChange={(d) => updateSelected(d)} />
            <TextStyleControls data={selected.data || {}} onChange={(d) => updateSelected(d)} />
            <TextSizeControls data={selected.data || {}} onChange={(d) => updateSelected(d)} />
          </>
        ) : (
          <div className="cms-ve-right-empty">
            <strong>Nothing selected</strong>
            <p className="cms-help">
              Click a section on the page to edit its content and design. Click directly on text to type
              into it.
            </p>
          </div>
        )}
      </aside>

      <MediaPicker
        open={pick !== null}
        kind="any"
        onClose={() => setPick(null)}
        onSelect={(media) => {
          if (!pick) return
          onChange(
            layoutRef.current.map((b) =>
              b.id === pick.blockId ? { ...b, data: setByPath(b.data, pick.path, media.url) } : b,
            ),
          )
        }}
      />
    </div>
  )
}
