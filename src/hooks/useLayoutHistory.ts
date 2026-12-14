import { useCallback, useRef, useState } from 'react'
import type { CmsBlock } from '@/lib/cms/types'

const LIMIT = 100
const COALESCE_MS = 900

/**
 * Page layout state with undo / redo. Rapid edits sharing a `coalesce` key (typing, dragging a
 * slider) collapse into one history step.
 */
export function useLayoutHistory(initial: CmsBlock[]) {
  const [layout, setLayoutState] = useState(initial)
  const past = useRef<CmsBlock[][]>([])
  const future = useRef<CmsBlock[][]>([])
  const current = useRef(initial)
  const lastKey = useRef<{ key: string; at: number } | null>(null)
  const [counts, setCounts] = useState({ past: 0, future: 0 })

  const apply = useCallback((next: CmsBlock[]) => {
    current.current = next
    setLayoutState(next)
    setCounts({ past: past.current.length, future: future.current.length })
  }, [])

  const setLayout = useCallback(
    (next: CmsBlock[], coalesce?: string) => {
      if (next === current.current) return
      const now = Date.now()
      const same = coalesce && lastKey.current?.key === coalesce && now - lastKey.current.at < COALESCE_MS
      if (!same) {
        past.current.push(current.current)
        if (past.current.length > LIMIT) past.current.shift()
      }
      lastKey.current = coalesce ? { key: coalesce, at: now } : null
      future.current = []
      apply(next)
    },
    [apply],
  )

  const undo = useCallback(() => {
    const prev = past.current.pop()
    if (!prev) return false
    future.current.push(current.current)
    lastKey.current = null
    apply(prev)
    return true
  }, [apply])

  const redo = useCallback(() => {
    const next = future.current.pop()
    if (!next) return false
    past.current.push(current.current)
    lastKey.current = null
    apply(next)
    return true
  }, [apply])

  /** Replace the layout without creating a history step (e.g. after a successful save). */
  const reset = useCallback(
    (next: CmsBlock[]) => {
      apply(next)
    },
    [apply],
  )

  return {
    layout,
    setLayout,
    undo,
    redo,
    reset,
    canUndo: counts.past > 0,
    canRedo: counts.future > 0,
  }
}
