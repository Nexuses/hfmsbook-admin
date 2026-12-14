import type { CmsBlock } from './types'

/** postMessage protocol between the admin editor and the visual canvas iframe. */
export const VISUAL_SRC = 'hfms-visual'
export const VISUAL_DRAG_MIME = 'application/x-hfms-block'

export type EditTool = 'text' | 'box'

export type ElementSelection = {
  blockId: string
  key: string
  tag: string
  label: string
  crumbs: { key: string; label: string }[]
  w: number
  h: number
}

export type ParentToCanvas =
  | {
      src: typeof VISUAL_SRC
      type: 'state'
      layout: CmsBlock[]
      selectedId: string | null
      interactive: boolean
      tool: EditTool
      /** true when the layout changed outside the canvas (undo, panel...). */
      external: boolean
      remount: boolean
    }
  | { src: typeof VISUAL_SRC; type: 'select'; id: string | null }
  | { src: typeof VISUAL_SRC; type: 'selectElement'; blockId: string; key: string | null }

export type CanvasToParent =
  | { src: typeof VISUAL_SRC; type: 'ready' }
  | { src: typeof VISUAL_SRC; type: 'layout'; layout: CmsBlock[]; selectedId: string | null; coalesce?: string }
  | { src: typeof VISUAL_SRC; type: 'select'; id: string | null; openPanel?: boolean }
  | { src: typeof VISUAL_SRC; type: 'elementSelect'; sel: ElementSelection | null }
  | { src: typeof VISUAL_SRC; type: 'pickMedia'; blockId: string; path: string }
  | { src: typeof VISUAL_SRC; type: 'undo' | 'redo' | 'save' }

export function isBridgeMessage(value: unknown): value is { src: string; type: string } {
  return Boolean(value) && typeof value === 'object' && (value as { src?: string }).src === VISUAL_SRC
}
