import { useState, type DragEvent, type ReactNode } from 'react'
import { autoScrollFromDragEvent, startDragAutoScroll, stopDragAutoScroll } from '@/components/admin/dragAutoScroll'

type ArrayReorderProps<T> = {
  items: T[]
  getKey: (item: T, index: number) => string
  onChange: (items: T[]) => void
  renderItem: (item: T, index: number, helpers: { update: (next: T) => void; remove: () => void }) => ReactNode
  addLabel?: string
  onAdd?: () => void
  emptyLabel?: string
}

export function ArrayReorder<T>({
  items,
  getKey,
  onChange,
  renderItem,
  addLabel = 'Add item',
  onAdd,
  emptyLabel = 'No items yet.',
}: ArrayReorderProps<T>) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  // Insertion slot 0..items.length the dragged item would land in.
  const [overSlot, setOverSlot] = useState<number | null>(null)

  function move(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return
    const next = [...items]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  function removeAt(index: number) {
    onChange(items.filter((_, i) => i !== index))
  }

  function endDrag() {
    setDragIndex(null)
    setOverSlot(null)
    stopDragAutoScroll()
  }

  function handleItemDragOver(event: DragEvent, index: number) {
    if (dragIndex === null) return
    event.preventDefault()
    // Keep a nested list's drag from also moving the parent block.
    event.stopPropagation()
    autoScrollFromDragEvent(event)
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const slot = event.clientY < rect.top + rect.height / 2 ? index : index + 1
    if (slot !== overSlot) setOverSlot(slot)
  }

  function handleDrop(event: DragEvent) {
    if (dragIndex === null) return
    event.preventDefault()
    event.stopPropagation()
    if (overSlot !== null) {
      move(dragIndex, dragIndex < overSlot ? overSlot - 1 : overSlot)
    }
    endDrag()
  }

  const isNoop = (slot: number) => dragIndex !== null && (slot === dragIndex || slot === dragIndex + 1)
  const indicatorAt = (slot: number) => dragIndex !== null && overSlot === slot && !isNoop(slot)

  return (
    <div
      className="cms-array-list"
      onDrop={handleDrop}
      onDragOver={(event) => {
        if (dragIndex !== null) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
    >
      {items.length === 0 ? <p className="cms-empty">{emptyLabel}</p> : null}
      {items.map((item, index) => (
        <div key={getKey(item, index)} className="cms-array-slot">
          {indicatorAt(index) ? <div className="cms-drop-indicator" /> : null}
          <div
            className={`cms-array-item${dragIndex === index ? ' is-dragging' : ''}`}
            onDragOver={(event) => handleItemDragOver(event, index)}
          >
            <div className="cms-array-item-head">
              <button
                type="button"
                className="cms-drag-handle"
                aria-label="Drag to reorder"
                title="Drag to reorder"
                draggable
                onDragStart={(event) => {
                  event.stopPropagation()
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/plain', String(index))
                  const row = (event.currentTarget as HTMLElement).closest('.cms-array-item')
                  if (row instanceof HTMLElement) event.dataTransfer.setDragImage(row, 20, 20)
                  setDragIndex(index)
                  startDragAutoScroll(event.currentTarget)
                }}
                onDragEnd={endDrag}
              >
                ⋮⋮
              </button>
              <span className="cms-array-index">#{index + 1}</span>
              <button
                type="button"
                className="cms-ghost-btn"
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
              >
                Up
              </button>
              <button
                type="button"
                className="cms-ghost-btn"
                disabled={index >= items.length - 1}
                onClick={() => move(index, index + 1)}
              >
                Down
              </button>
            </div>
            <div className="cms-array-item-body">
              {renderItem(item, index, {
                update: (next) => {
                  const copy = [...items]
                  copy[index] = next
                  onChange(copy)
                },
                remove: () => removeAt(index),
              })}
            </div>
          </div>
        </div>
      ))}
      {indicatorAt(items.length) ? <div className="cms-drop-indicator" /> : null}
      {onAdd ? (
        <button type="button" className="cms-ghost-btn" onClick={onAdd}>
          {addLabel}
        </button>
      ) : null}
    </div>
  )
}
