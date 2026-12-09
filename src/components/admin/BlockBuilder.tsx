import { useMemo, useRef, useState, type DragEvent } from 'react'
import { BlockFieldEditor } from '@/components/admin/BlockFieldEditor'
import { ButtonControls } from '@/components/admin/ButtonControls'
import { TextSizeControls } from '@/components/admin/TextSizeControls'
import { TextStyleControls } from '@/components/admin/TextStyleControls'
import { autoScrollFromDragEvent, startDragAutoScroll, stopDragAutoScroll } from '@/components/admin/dragAutoScroll'
import { BLOCK_CATALOG, createBlock } from '@/lib/cms/blocks'
import type { CmsBlock, CmsBlockType } from '@/lib/cms/types'

/** Blocks for building new content pages. Everything else is a homepage/site section. */
const CONTENT_TYPES: CmsBlockType[] = [
  'richText',
  'media',
  'video',
  'cards',
  'cta',
  'logoStrip',
  'embed',
  'linkList',
  'eventMeta',
]

const DRAG_MIME = 'application/x-hfms-block'

type DragSource = { kind: 'new'; type: CmsBlockType } | { kind: 'move'; id: string }

function isEmptyBlockData(data: Record<string, unknown> | undefined) {
  if (!data) return true
  return Object.keys(data).length === 0
}

type BlockBuilderProps = {
  layout: CmsBlock[]
  onChange: (layout: CmsBlock[]) => void
}

export function BlockBuilder({ layout, onChange }: BlockBuilderProps) {
  const [source, setSource] = useState<DragSource | null>(null)
  // Insertion slot 0..layout.length the dragged item would land in.
  const [overSlot, setOverSlot] = useState<number | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [paletteOpen, setPaletteOpen] = useState(true)
  const justAdded = useRef<string | null>(null)

  const { contentItems, sectionItems } = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const matches = BLOCK_CATALOG.filter(
      (item) =>
        !needle ||
        item.label.toLowerCase().includes(needle) ||
        item.description.toLowerCase().includes(needle) ||
        item.type.toLowerCase().includes(needle),
    )
    return {
      contentItems: matches.filter((item) => CONTENT_TYPES.includes(item.type)),
      sectionItems: matches.filter((item) => !CONTENT_TYPES.includes(item.type)),
    }
  }, [query])

  function insertAt(type: CmsBlockType, slot: number) {
    const block = createBlock(type)
    const next = [...layout]
    next.splice(Math.max(0, Math.min(slot, next.length)), 0, block)
    onChange(next)
    setExpandedId(block.id)
    justAdded.current = block.id
    return block
  }

  function moveBlockToSlot(id: string, slot: number) {
    const from = layout.findIndex((block) => block.id === id)
    if (from < 0) return
    // Removing the item first shifts later slots up by one.
    const target = from < slot ? slot - 1 : slot
    if (target === from) return
    const next = [...layout]
    const [item] = next.splice(from, 1)
    next.splice(target, 0, item)
    onChange(next)
  }

  function moveBy(index: number, delta: number) {
    const to = index + delta
    if (to < 0 || to >= layout.length) return
    const next = [...layout]
    const [item] = next.splice(index, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  function updateBlock(id: string, patch: Partial<CmsBlock>) {
    onChange(layout.map((block) => (block.id === id ? { ...block, ...patch } : block)))
  }

  function removeBlock(id: string) {
    onChange(layout.filter((block) => block.id !== id))
    if (expandedId === id) setExpandedId(null)
  }

  function duplicateBlock(id: string) {
    const index = layout.findIndex((block) => block.id === id)
    if (index < 0) return
    const original = layout[index]
    const copy = createBlock(original.blockType, {
      label: `${original.label} copy`,
      enabled: original.enabled,
      data: structuredClone(original.data),
    })
    const next = [...layout]
    next.splice(index + 1, 0, copy)
    onChange(next)
    setExpandedId(copy.id)
  }

  function endDrag() {
    setSource(null)
    setOverSlot(null)
    stopDragAutoScroll()
  }

  function startPaletteDrag(event: DragEvent, type: CmsBlockType) {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData(DRAG_MIME, type)
    event.dataTransfer.setData('text/plain', type)
    setSource({ kind: 'new', type })
    startDragAutoScroll(event.currentTarget as Element)
  }

  function startMoveDrag(event: DragEvent, block: CmsBlock) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData(DRAG_MIME, block.id)
    event.dataTransfer.setData('text/plain', block.id)
    // Drag the whole card as the ghost image, not just the little handle.
    const card = (event.currentTarget as HTMLElement).closest('.cms-block-card')
    if (card instanceof HTMLElement) {
      event.dataTransfer.setDragImage(card, 24, 24)
    }
    setSource({ kind: 'move', id: block.id })
    startDragAutoScroll(event.currentTarget as Element)
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    if (!source || overSlot === null) {
      endDrag()
      return
    }
    if (source.kind === 'new') insertAt(source.type, overSlot)
    else moveBlockToSlot(source.id, overSlot)
    endDrag()
  }

  /** Pick the slot above or below a card depending on which half the pointer is in. */
  function handleCardDragOver(event: DragEvent, index: number) {
    if (!source) return
    event.preventDefault()
    event.stopPropagation()
    autoScrollFromDragEvent(event)
    event.dataTransfer.dropEffect = source.kind === 'new' ? 'copy' : 'move'
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const slot = event.clientY < rect.top + rect.height / 2 ? index : index + 1
    if (slot !== overSlot) setOverSlot(slot)
  }

  function handleListDragOver(event: DragEvent) {
    if (!source) return
    event.preventDefault()
    autoScrollFromDragEvent(event)
    event.dataTransfer.dropEffect = source.kind === 'new' ? 'copy' : 'move'
    if (layout.length === 0 && overSlot !== 0) setOverSlot(0)
  }

  function handleListDragLeave(event: DragEvent) {
    const next = event.relatedTarget
    if (next instanceof Node && event.currentTarget.contains(next)) return
    setOverSlot(null)
  }

  // A drop that would leave the block where it already is should not show an indicator.
  const movingIndex =
    source?.kind === 'move' ? layout.findIndex((block) => block.id === source.id) : -1
  const slotIsNoop = (slot: number) => movingIndex >= 0 && (slot === movingIndex || slot === movingIndex + 1)
  const indicatorAt = (slot: number) => source !== null && overSlot === slot && !slotIsNoop(slot)

  function renderPaletteGroup(title: string, items: typeof BLOCK_CATALOG) {
    if (!items.length) return null
    return (
      <div className="cms-palette-group">
        <h4>{title}</h4>
        <div className="cms-palette-items">
          {items.map((item) => (
            <button
              key={item.type}
              type="button"
              className="cms-palette-item"
              draggable
              title={`${item.description} — drag onto the page, or click to add at the end`}
              onDragStart={(event) => startPaletteDrag(event, item.type)}
              onDragEnd={endDrag}
              onClick={() => insertAt(item.type, layout.length)}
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
      </div>
    )
  }

  const dragging = source !== null

  return (
    <div className={`cms-builder cms-builder-split${paletteOpen ? '' : ' is-palette-collapsed'}`}>
      <aside className="cms-palette" aria-label="Block library">
        <div className="cms-palette-head">
          <strong>Block library</strong>
          <button
            type="button"
            className="cms-ghost-btn cms-palette-toggle"
            onClick={() => setPaletteOpen((open) => !open)}
            aria-expanded={paletteOpen}
          >
            {paletteOpen ? 'Hide' : 'Show'}
          </button>
        </div>
        {paletteOpen ? (
          <>
            <input
              type="search"
              className="cms-palette-search"
              placeholder="Search blocks…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <p className="cms-help" style={{ margin: 0 }}>
              Drag a block onto the page, or click to add it at the end.
            </p>
            {renderPaletteGroup('Content blocks', contentItems)}
            {renderPaletteGroup('Site sections', sectionItems)}
            {!contentItems.length && !sectionItems.length ? (
              <p className="cms-empty">No blocks match “{query}”.</p>
            ) : null}
          </>
        ) : null}
      </aside>

      <div
        className={`cms-canvas${dragging ? ' is-dragging-active' : ''}${
          dragging && layout.length === 0 ? ' is-empty-target' : ''
        }`}
        onDragOver={handleListDragOver}
        onDragLeave={handleListDragLeave}
        onDrop={handleDrop}
      >
        {layout.length === 0 ? (
          <div className={`cms-empty cms-canvas-empty${overSlot === 0 ? ' is-over' : ''}`}>
            <strong>Start building this page</strong>
            <span>Drag a block from the library and drop it here, or click a block to add it.</span>
          </div>
        ) : (
          <div className="cms-block-list">
            {layout.map((block, index) => {
              const open = expandedId === block.id
              const isSource = source?.kind === 'move' && source.id === block.id
              return (
                <div key={block.id} className="cms-block-slot">
                  {indicatorAt(index) ? <div className="cms-drop-indicator" /> : null}
                  <article
                    className={`cms-block-card${open ? ' is-open' : ''}${block.enabled ? '' : ' is-disabled'}${
                      isSource ? ' is-dragging' : ''
                    }`}
                    ref={(node) => {
                      if (node && justAdded.current === block.id) {
                        justAdded.current = null
                        node.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                      }
                    }}
                    onDragOver={(event) => handleCardDragOver(event, index)}
                  >
                    <div className="cms-block-card-head">
                      <button
                        type="button"
                        className="cms-drag-handle"
                        aria-label="Drag to reorder"
                        title="Drag to reorder"
                        draggable
                        onDragStart={(event) => startMoveDrag(event, block)}
                        onDragEnd={endDrag}
                      >
                        ⋮⋮
                      </button>
                      <div className="cms-block-meta">
                        <strong>{block.label}</strong>
                        <span>
                          {block.blockType} · position {index + 1}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="cms-ghost-btn"
                        disabled={index === 0}
                        onClick={() => moveBy(index, -1)}
                      >
                        Up
                      </button>
                      <button
                        type="button"
                        className="cms-ghost-btn"
                        disabled={index >= layout.length - 1}
                        onClick={() => moveBy(index, 1)}
                      >
                        Down
                      </button>
                      <label className="cms-toggle">
                        <input
                          type="checkbox"
                          checked={block.enabled}
                          onChange={(event) => updateBlock(block.id, { enabled: event.target.checked })}
                        />
                        Enabled
                      </label>
                      <button
                        type="button"
                        className="cms-ghost-btn"
                        onClick={() => {
                          if (open) {
                            setExpandedId(null)
                            return
                          }
                          if (isEmptyBlockData(block.data)) {
                            const catalog = BLOCK_CATALOG.find((item) => item.type === block.blockType)
                            if (catalog?.defaultData) {
                              updateBlock(block.id, { data: structuredClone(catalog.defaultData) })
                            }
                          }
                          setExpandedId(block.id)
                        }}
                      >
                        {open ? 'Collapse' : 'Edit'}
                      </button>
                      <button type="button" className="cms-ghost-btn" onClick={() => duplicateBlock(block.id)}>
                        Duplicate
                      </button>
                      <button type="button" className="cms-danger-btn" onClick={() => removeBlock(block.id)}>
                        Remove
                      </button>
                    </div>

                    {open ? (
                      <div className="cms-block-data">
                        <BlockFieldEditor
                          block={block}
                          onChange={(data) => updateBlock(block.id, { data })}
                        />
                        <ButtonControls
                          data={block.data || {}}
                          onChange={(data) => updateBlock(block.id, { data })}
                        />
                        <TextStyleControls
                          data={block.data || {}}
                          onChange={(data) => updateBlock(block.id, { data })}
                        />
                        <TextSizeControls
                          data={block.data || {}}
                          onChange={(data) => updateBlock(block.id, { data })}
                        />
                      </div>
                    ) : null}
                  </article>
                </div>
              )
            })}
            {indicatorAt(layout.length) ? <div className="cms-drop-indicator" /> : null}
            {/* Trailing zone so blocks can be dropped after the last card. */}
            <div
              className={`cms-drop-tail${dragging ? ' is-visible' : ''}`}
              onDragOver={(event) => {
                if (!source) return
                event.preventDefault()
                event.stopPropagation()
                autoScrollFromDragEvent(event)
                event.dataTransfer.dropEffect = source.kind === 'new' ? 'copy' : 'move'
                if (overSlot !== layout.length) setOverSlot(layout.length)
              }}
            >
              Drop here to add at the end
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
