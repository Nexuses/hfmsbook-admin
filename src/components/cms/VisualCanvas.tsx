import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { BlockRenderer } from '@/components/cms/BlockRenderer'
import { AudiobookPlayerProvider } from '@/components/sections/audiobook/AudiobookPlayerContext'
import { BLOCK_CATALOG, createBlock } from '@/lib/cms/blocks'
import { TEXT_SIZE_PRESETS } from '@/lib/cms/textSizes'
import {
  collectStringLeaves,
  collectTextEntries,
  findTextElements,
  getByPath,
  normalizeText,
  readTextStyles,
  setByPath,
  type TextStyle,
} from '@/lib/cms/textStyles'
import { applyElementStylePatch, readElementStyles } from '@/lib/cms/elementStyles'
import { sanitizeRichHtml } from '@/lib/cms/sanitizeHtml'
import {
  VISUAL_DRAG_MIME,
  VISUAL_SRC,
  isBridgeMessage,
  type CanvasToParent,
  type EditTool,
  type ElementSelection,
} from '@/lib/cms/visualBridge'
import type { CmsBlock, CmsBlockType } from '@/lib/cms/types'

const TOOL = 'data-vtool'
const toolAttr = { [TOOL]: '' }

/** What the canvas draws for a block: always visible, never hidden by "hide on" settings. */
function viewOf(block: CmsBlock): CmsBlock {
  const data = { ...(block.data || {}) }
  const ss = data.sectionStyle
  if (ss && typeof ss === 'object') {
    const rest = { ...(ss as Record<string, unknown>) }
    delete rest.hideOn
    data.sectionStyle = rest
  }
  return { ...block, enabled: true, data }
}

const BlockView = memo(function BlockView({ block }: { block: CmsBlock }) {
  const view = useMemo(() => viewOf(block), [block])
  return <BlockRenderer block={view} editing />
})

type Chip = { kind: 'media' | 'link'; el: HTMLElement; blockId: string; path: string }
type Active = { kind: 'text' | 'rich'; el: HTMLElement; blockId: string; path: string } | null

function clearMarks(root: HTMLElement) {
  root.querySelectorAll('[data-vpath],[data-vmedia],[data-vlink],[data-vrich]').forEach((el) => {
    if (el === document.activeElement) return
    el.removeAttribute('data-vpath')
    el.removeAttribute('data-vmedia')
    el.removeAttribute('data-vlink')
    el.removeAttribute('data-vrich')
    el.removeAttribute('contenteditable')
    el.removeAttribute('spellcheck')
  })
}

// --- element (box) editing helpers --------------------------------------------------------
type Box = { x: number; y: number; w: number; h: number }
type DragState = {
  mode: 'resize' | 'move'
  handle: string
  x: number
  y: number
  w: number
  h: number
  mx: number
  my: number
  el: HTMLElement
  sel: { blockId: string; key: string }
  patch: Record<string, unknown> | null
}
const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']

/** The stable root of a section's content: the element every box path starts from. */
function ebRoot(blockEl: HTMLElement) {
  return blockEl.querySelector<HTMLElement>(':scope > .vc-body > [data-eb]')
}

/** `tag:position` chain from the content root down to el, or null when el is not selectable. */
function keyFor(root: HTMLElement, el: HTMLElement): string | null {
  const segs: string[] = []
  let node: HTMLElement | null = el
  while (node && node !== root) {
    const parent: HTMLElement | null = node.parentElement
    if (!parent) return null
    const tag = node.tagName.toLowerCase()
    if (tag === 'style' || tag === 'script' || !/^[a-z][a-z0-9-]*$/.test(tag)) return null
    segs.unshift(`${tag}:${Array.prototype.indexOf.call(parent.children, node) + 1}`)
    node = parent
  }
  return node === root && segs.length ? segs.join('>') : null
}

function elFromKey(root: HTMLElement, key: string): HTMLElement | null {
  let node: HTMLElement = root
  for (const seg of key.split('>')) {
    const [tag, n] = seg.split(':')
    const child = node.children[Number(n) - 1] as HTMLElement | undefined
    if (!child || child.tagName.toLowerCase() !== tag) return null
    node = child
  }
  return node
}

function labelFor(el: HTMLElement) {
  const tag = el.tagName.toLowerCase()
  const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : ''
  return cls ? `${tag}.${cls}`.slice(0, 40) : tag
}

function boxOf(el: HTMLElement): Box {
  const r = el.getBoundingClientRect()
  return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }
}

/** Mark everything in a block's DOM that maps back to a data path. */
function decorate(root: HTMLElement, block: CmsBlock) {
  clearMarks(root)

  const data = block.data || {}

  // Rich text body: the whole HTML field is editable at once.
  const richEl = root.querySelector<HTMLElement>('.cms-rich-body')
  const isRich = block.blockType === 'richText' && !!richEl && typeof data.body === 'string'
  if (isRich && richEl && richEl !== document.activeElement) {
    richEl.setAttribute('data-vrich', 'body')
    richEl.setAttribute('contenteditable', 'true')
  }

  // Plain text: pair equal texts by order of appearance.
  const byValue = new Map<string, string[]>()
  for (const entry of collectTextEntries(data)) {
    if (isRich && entry.path === 'body') continue
    const key = normalizeText(entry.value)
    byValue.set(key, [...(byValue.get(key) || []), entry.path])
  }
  byValue.forEach((paths, key) => {
    const els = findTextElements(root, key).filter(
      (el) => !el.closest(`[${TOOL}]`) && !el.closest('[data-vrich]'),
    )
    els.forEach((el, i) => {
      const path = paths[i]
      if (!path || el === document.activeElement) return
      el.setAttribute('data-vpath', path)
      el.setAttribute('contenteditable', 'true')
      el.setAttribute('spellcheck', 'false')
    })
  })

  // Explicit path marks from components — works even when text was cleared or doesn't
  // match 1:1 (split headings, empty strings intended as "removed").
  root.querySelectorAll<HTMLElement>('[data-cms-path]').forEach((el) => {
    if (el.closest(`[${TOOL}]`) || el.closest('[data-vrich]')) return
    if (el === document.activeElement) return
    const path = el.getAttribute('data-cms-path') || ''
    if (!path) return
    el.setAttribute('data-vpath', path)
    el.setAttribute('contenteditable', 'true')
    el.setAttribute('spellcheck', 'false')
  })

  // Images, posters, backgrounds and links: match their URL to a data string.
  const leaves = collectStringLeaves(data)
  const pathFor = (value: string | null) => {
    if (!value) return ''
    const hit = leaves.find((leaf) => leaf.value === value)
    return hit ? hit.path : ''
  }
  root.querySelectorAll<HTMLElement>('img,video,source,[style*="background"]').forEach((el) => {
    if (el.closest(`[${TOOL}]`)) return
    let path = ''
    if (el instanceof HTMLImageElement) path = pathFor(el.getAttribute('src'))
    else if (el instanceof HTMLVideoElement) path = pathFor(el.getAttribute('poster')) || pathFor(el.getAttribute('src'))
    else if (el instanceof HTMLSourceElement) path = pathFor(el.getAttribute('src'))
    if (!path) {
      const bg = el.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)
      if (bg) path = pathFor(bg[1])
    }
    const target = el instanceof HTMLSourceElement ? el.parentElement : el
    if (path && target) target.setAttribute('data-vmedia', path)
  })
  root.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => {
    if (a.closest(`[${TOOL}]`)) return
    const path = pathFor(a.getAttribute('href'))
    if (path) a.setAttribute('data-vlink', path)
  })
}

/** Text of an edited element, with line breaks (<br> / block lines) kept as \n. */
function readEditedText(el: HTMLElement): string {
  let out = ''
  const walk = (node: Node) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) out += child.nodeValue || ''
      else if (child.nodeName === 'BR') out += '\n'
      else {
        const block = child.nodeName === 'DIV' || child.nodeName === 'P'
        if (block && out && !out.endsWith('\n')) out += '\n'
        walk(child)
      }
    })
  }
  walk(el)
  return out.replace(/[\u200b\r]/g, '').replace(/\n+$/, '')
}

function post(message: CanvasToParent) {
  window.parent?.postMessage(message, window.location.origin)
}

export function VisualCanvas({ initialLayout }: { initialLayout: CmsBlock[] }) {
  const [layout, setLayout] = useState(initialLayout)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [interactive, setInteractive] = useState(false)
  const [tool, setTool] = useState<EditTool>('text')
  const [elSel, setElSel] = useState<{ blockId: string; key: string } | null>(null)
  const [boxes, setBoxes] = useState<{ sel: Box | null; hover: (Box & { label: string }) | null }>({
    sel: null,
    hover: null,
  })
  const [versions, setVersions] = useState<Record<string, number>>({})
  const [library, setLibrary] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [chip, setChip] = useState<Chip | null>(null)
  const [chipRect, setChipRect] = useState<DOMRect | null>(null)
  const [linkEdit, setLinkEdit] = useState<{ blockId: string; path: string; value: string; rect: DOMRect } | null>(null)
  const [active, setActive] = useState<Active>(null)
  const [activeRect, setActiveRect] = useState<DOMRect | null>(null)
  const [dragging, setDragging] = useState(false)
  const [dropY, setDropY] = useState<number | null>(null)
  const dropSlot = useRef<number | null>(null)
  const layoutRef = useRef(layout)
  const selectedRef = useRef(selectedId)
  const rootRef = useRef<HTMLDivElement>(null)
  const interactiveRef = useRef(interactive)
  const toolRef = useRef<EditTool>('text')
  const elSelRef = useRef(elSel)
  const hoverRef = useRef<HTMLElement | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const lastSel = useRef('')
  const nudgeRef = useRef<(dx: number, dy: number) => void>(() => undefined)

  useEffect(() => {
    layoutRef.current = layout
  }, [layout])
  useEffect(() => {
    selectedRef.current = selectedId
  }, [selectedId])
  useEffect(() => {
    interactiveRef.current = interactive
  }, [interactive])
  useEffect(() => {
    toolRef.current = tool
    elSelRef.current = elSel
  }, [tool, elSel])

  const bump = useCallback((ids: string[]) => {
    setVersions((prev) => {
      const next = { ...prev }
      ids.forEach((id) => (next[id] = (next[id] || 0) + 1))
      return next
    })
  }, [])

  const commit = useCallback(
    (next: CmsBlock[], opts: { selectedId?: string | null; coalesce?: string; remount?: string[] } = {}) => {
      const sel = opts.selectedId === undefined ? selectedRef.current : opts.selectedId
      layoutRef.current = next
      setLayout(next)
      if (opts.selectedId !== undefined) setSelectedId(opts.selectedId)
      if (opts.remount?.length) bump(opts.remount)
      post({ src: VISUAL_SRC, type: 'layout', layout: next, selectedId: sel, coalesce: opts.coalesce })
    },
    [bump],
  )

  const select = useCallback((id: string | null, openPanel = false) => {
    setSelectedId(id)
    selectedRef.current = id
    if (elSelRef.current && elSelRef.current.blockId !== id) setElSel(null)
    post({ src: VISUAL_SRC, type: 'select', id, openPanel })
  }, [])

  // Messages from the editor.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || !isBridgeMessage(event.data)) return
      const msg = event.data as { type: string } & Record<string, unknown>
      if (msg.type === 'state') {
        const next = msg.layout as CmsBlock[]
        if (msg.external && msg.remount) {
          const prev = new Map(layoutRef.current.map((b) => [b.id, JSON.stringify(b.data)]))
          const changed = next.filter((b) => prev.get(b.id) !== JSON.stringify(b.data)).map((b) => b.id)
          if (changed.length) bump(changed)
        }
        layoutRef.current = next
        setLayout(next)
        setSelectedId((msg.selectedId as string | null) ?? null)
        setInteractive(Boolean(msg.interactive))
        const nextTool = msg.tool === 'box' ? 'box' : 'text'
        setTool(nextTool)
        if (nextTool !== 'box') setElSel(null)
      } else if (msg.type === 'selectElement') {
        const key = typeof msg.key === 'string' ? msg.key : null
        setElSel(key ? { blockId: msg.blockId as string, key } : null)
      } else if (msg.type === 'select') {
        const id = (msg.id as string | null) ?? null
        setSelectedId(id)
        if (id) {
          rootRef.current
            ?.querySelector(`[data-block-id="${id}"]`)
            ?.scrollIntoView({ block: 'start', behavior: 'smooth' })
        }
      }
    }
    window.addEventListener('message', onMessage)
    post({ src: VISUAL_SRC, type: 'ready' })
    return () => window.removeEventListener('message', onMessage)
  }, [bump])

  // Mark editable text / media / links after every render and whenever sections change the DOM.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (tool === 'box' || interactive) {
      // Box mode and "test interactions" never edit text, so drop the text-edit marks.
      root.querySelectorAll<HTMLElement>('.vc-body').forEach((body) => clearMarks(body))
      return
    }
    let frame = 0
    const run = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        root.querySelectorAll<HTMLElement>('.vc-block').forEach((el) => {
          const block = layoutRef.current.find((b) => b.id === el.dataset.blockId)
          const body = el.querySelector<HTMLElement>('.vc-body')
          if (block && body) decorate(body, block)
        })
      })
    }
    run()
    const observer = new MutationObserver(run)
    observer.observe(root, { childList: true, subtree: true, characterData: true })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [layout, versions, interactive, tool])

  // --- element (box) editing: selection, measuring, resize, move ---------------------------
  const getEl = useCallback((sel: { blockId: string; key: string }) => {
    const blockEl = rootRef.current?.querySelector<HTMLElement>(`[data-block-id="${sel.blockId}"]`)
    const root = blockEl ? ebRoot(blockEl) : null
    return root ? elFromKey(root, sel.key) : null
  }, [])

  // Keep the selection / hover outlines glued to their elements (layout, scroll, animation).
  useEffect(() => {
    if (tool !== 'box' || interactive) return
    let raf = 0
    const tick = () => {
      const sel = elSelRef.current
      const selEl = sel ? getEl(sel) : null
      const hv = hoverRef.current && hoverRef.current.isConnected && hoverRef.current !== selEl ? hoverRef.current : null
      const next = {
        sel: selEl ? boxOf(selEl) : null,
        hover: hv ? { ...boxOf(hv), label: labelFor(hv) } : null,
      }
      setBoxes((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [tool, interactive, getEl])

  // Tell the editor which element is selected (for its Element panel).
  useEffect(() => {
    let info: ElementSelection | null = null
    if (tool === 'box' && elSel) {
      const el = getEl(elSel)
      const blockEl = rootRef.current?.querySelector<HTMLElement>(`[data-block-id="${elSel.blockId}"]`)
      const root = blockEl ? ebRoot(blockEl) : null
      if (el && root) {
        const segs = elSel.key.split('>')
        const crumbs = segs.map((_, i) => {
          const key = segs.slice(0, i + 1).join('>')
          const node = elFromKey(root, key)
          return { key, label: node ? labelFor(node) : segs[i].split(':')[0] }
        })
        info = {
          blockId: elSel.blockId,
          key: elSel.key,
          tag: el.tagName.toLowerCase(),
          label: labelFor(el),
          crumbs,
          w: boxes.sel?.w ?? Math.round(el.getBoundingClientRect().width),
          h: boxes.sel?.h ?? Math.round(el.getBoundingClientRect().height),
        }
      }
    }
    const sig = JSON.stringify(info)
    if (sig === lastSel.current) return
    lastSel.current = sig
    post({ src: VISUAL_SRC, type: 'elementSelect', sel: info })
  }, [elSel, tool, boxes.sel?.w, boxes.sel?.h, getEl, layout, boxes.sel])

  const patchElement = (
    sel: { blockId: string; key: string },
    patch: Record<string, unknown>,
    coalesce?: string,
  ) =>
    commit(
      layoutRef.current.map((b) =>
        b.id === sel.blockId ? { ...b, data: applyElementStylePatch(b.data, sel.key, patch) } : b,
      ),
      { coalesce },
    )

  useEffect(() => {
    nudgeRef.current = (dx, dy) => {
      const sel = elSelRef.current
      if (!sel) return
      const block = layoutRef.current.find((b) => b.id === sel.blockId)
      const cur = readElementStyles(block?.data)[sel.key] || {}
      patchElement(sel, { moveX: (cur.moveX || 0) + dx, moveY: (cur.moveY || 0) + dy }, `nudge:${sel.key}`)
    }
  })

  function startDrag(event: ReactPointerEvent, mode: 'resize' | 'move', handle: string) {
    if (!elSel || event.button !== 0) return
    const el = getEl(elSel)
    if (!el) return
    event.preventDefault()
    event.stopPropagation()
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    const r = el.getBoundingClientRect()
    const block = layoutRef.current.find((b) => b.id === elSel.blockId)
    const cur = readElementStyles(block?.data)[elSel.key] || {}
    dragRef.current = {
      mode,
      handle,
      x: event.clientX,
      y: event.clientY,
      w: r.width,
      h: r.height,
      mx: cur.moveX || 0,
      my: cur.moveY || 0,
      el,
      sel: elSel,
      patch: null,
    }
  }

  function onDragMove(event: ReactPointerEvent) {
    const d = dragRef.current
    if (!d) return
    let dx = event.clientX - d.x
    let dy = event.clientY - d.y
    const style = d.el.style
    if (d.mode === 'move') {
      if (event.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) dy = 0
        else dx = 0
      }
      const mx = Math.round(d.mx + dx)
      const my = Math.round(d.my + dy)
      style.setProperty('translate', `${mx}px ${my}px`, 'important')
      d.patch = { moveX: mx, moveY: my }
      return
    }
    const h = d.handle
    let nw = d.w
    let nh = d.h
    if (h.includes('e')) nw = d.w + dx
    if (h.includes('w')) nw = d.w - dx
    if (h.includes('s')) nh = d.h + dy
    if (h.includes('n')) nh = d.h - dy
    nw = Math.max(12, nw)
    nh = Math.max(12, nh)
    if (event.shiftKey && h.length === 2) {
      const scale = Math.max(nw / d.w, nh / d.h)
      nw = d.w * scale
      nh = d.h * scale
    }
    const patch: Record<string, unknown> = {}
    style.setProperty('box-sizing', 'border-box', 'important')
    if (h.includes('e') || h.includes('w')) {
      patch.width = `${Math.round(nw)}px`
      style.setProperty('width', patch.width as string, 'important')
    }
    if (h.includes('n') || h.includes('s')) {
      patch.height = `${Math.round(nh)}px`
      style.setProperty('height', patch.height as string, 'important')
    }
    // Dragging the left / top edge keeps the opposite edge still by shifting the element.
    if (h.includes('w') || h.includes('n')) {
      const mx = h.includes('w') ? Math.round(d.mx + (d.w - nw)) : d.mx
      const my = h.includes('n') ? Math.round(d.my + (d.h - nh)) : d.my
      patch.moveX = mx
      patch.moveY = my
      style.setProperty('translate', `${mx}px ${my}px`, 'important')
    }
    d.patch = patch
  }

  function endDrag2() {
    const d = dragRef.current
    dragRef.current = null
    if (!d) return
    if (d.patch) patchElement(d.sel, d.patch)
    // Let the committed CSS take over, then drop the temporary inline preview.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        ;['width', 'height', 'translate', 'box-sizing'].forEach((prop) => d.el.style.removeProperty(prop))
      }),
    )
  }

  // --- structural operations -------------------------------------------------------------
  const patchBlock = (id: string, patch: Partial<CmsBlock>) =>
    commit(layoutRef.current.map((b) => (b.id === id ? { ...b, ...patch } : b)))

  const scrollToBlock = (id: string, where: ScrollLogicalPosition) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        rootRef.current
          ?.querySelector(`[data-block-id="${id}"]`)
          ?.scrollIntoView({ block: where, behavior: 'smooth' }),
      ),
    )

  const moveBlock = (id: string, delta: number) => {
    const list = [...layoutRef.current]
    const from = list.findIndex((b) => b.id === id)
    const to = from + delta
    if (from < 0 || to < 0 || to >= list.length) return
    const [item] = list.splice(from, 1)
    list.splice(to, 0, item)
    commit(list)
    scrollToBlock(id, 'nearest')
  }

  const duplicateBlock = (id: string) => {
    const list = [...layoutRef.current]
    const i = list.findIndex((b) => b.id === id)
    if (i < 0) return
    const o = list[i]
    const copy = createBlock(o.blockType, {
      label: `${o.label} copy`,
      enabled: o.enabled,
      data: structuredClone(o.data),
    })
    list.splice(i + 1, 0, copy)
    commit(list, { selectedId: copy.id })
    post({ src: VISUAL_SRC, type: 'select', id: copy.id })
  }

  const removeBlock = (id: string) => {
    if (!window.confirm('Remove this section from the page?')) return
    commit(
      layoutRef.current.filter((b) => b.id !== id),
      { selectedId: null },
    )
    post({ src: VISUAL_SRC, type: 'select', id: null })
  }

  const insertAt = (type: CmsBlockType, slot: number) => {
    const block = createBlock(type)
    const list = [...layoutRef.current]
    list.splice(Math.max(0, Math.min(slot, list.length)), 0, block)
    commit(list, { selectedId: block.id })
    post({ src: VISUAL_SRC, type: 'select', id: block.id, openPanel: true })
    scrollToBlock(block.id, 'center')
  }

  const moveToSlot = (id: string, slot: number) => {
    const list = [...layoutRef.current]
    const from = list.findIndex((b) => b.id === id)
    if (from < 0) return
    const target = from < slot ? slot - 1 : slot
    if (target === from) return
    const [item] = list.splice(from, 1)
    list.splice(target, 0, item)
    commit(list)
  }

  // --- drag & drop (reorder + drops from the editor's library) ---------------------------
  useEffect(() => {
    const slotFromY = (y: number) => {
      const blocks = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('.vc-block') || [])
      let slot = blocks.length
      let line = blocks.length ? blocks[blocks.length - 1].getBoundingClientRect().bottom : 0
      for (let i = 0; i < blocks.length; i++) {
        const r = blocks[i].getBoundingClientRect()
        if (y < r.top + r.height / 2) {
          slot = i
          line = r.top
          break
        }
      }
      return { slot, line }
    }
    const onOver = (event: DragEvent) => {
      const types = Array.from(event.dataTransfer?.types || [])
      if (!types.includes(VISUAL_DRAG_MIME)) return
      event.preventDefault()
      const { slot, line } = slotFromY(event.clientY)
      dropSlot.current = slot
      setDropY(line)
      setDragging(true)
      if (event.clientY < 80) window.scrollBy(0, -22)
      else if (event.clientY > window.innerHeight - 80) window.scrollBy(0, 22)
    }
    const onDrop = (event: DragEvent) => {
      const id = event.dataTransfer?.getData(VISUAL_DRAG_MIME)
      if (!id) return
      event.preventDefault()
      const slot = dropSlot.current ?? layoutRef.current.length
      if (layoutRef.current.some((b) => b.id === id)) moveToSlot(id, slot)
      else if (BLOCK_CATALOG.some((item) => item.type === id)) insertAt(id as CmsBlockType, slot)
      setDragging(false)
      setDropY(null)
    }
    const onLeave = (event: DragEvent) => {
      if (event.relatedTarget === null) setDropY(null)
    }
    document.addEventListener('dragover', onOver)
    document.addEventListener('drop', onDrop)
    document.addEventListener('dragleave', onLeave)
    return () => {
      document.removeEventListener('dragover', onOver)
      document.removeEventListener('drop', onDrop)
      document.removeEventListener('dragleave', onLeave)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // --- click guard, selection, hover chips ----------------------------------------------
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (interactiveRef.current) return
      const target = event.target as HTMLElement | null
      if (!target || target.closest(`[${TOOL}]`)) return
      event.preventDefault()
      event.stopPropagation()
      const blockEl = target.closest<HTMLElement>('.vc-block')
      if (blockEl && toolRef.current === 'box') {
        const root = ebRoot(blockEl)
        const key = root ? keyFor(root, target) : null
        setElSel(key ? { blockId: blockEl.dataset.blockId || '', key } : null)
      } else if (elSelRef.current) setElSel(null)
      if (blockEl && blockEl.dataset.blockId !== selectedRef.current) select(blockEl.dataset.blockId || null)
    }
    const onSubmit = (event: Event) => {
      if (!interactiveRef.current) event.preventDefault()
    }
    const onMouseOver = (event: MouseEvent) => {
      if (interactiveRef.current) return
      const target = event.target as HTMLElement | null
      if (!target || target.closest(`[${TOOL}]`)) return
      if (toolRef.current === 'box') {
        const blockEl = target.closest<HTMLElement>('.vc-block')
        const root = blockEl ? ebRoot(blockEl) : null
        hoverRef.current = root && root !== target && root.contains(target) ? target : null
        return
      }
      const mediaEl = target.closest<HTMLElement>('[data-vmedia]')
      const linkEl = target.closest<HTMLElement>('[data-vlink]')
      const el = mediaEl || linkEl
      const blockEl = target.closest<HTMLElement>('.vc-block')
      if (!el || !blockEl) return
      setChip({
        kind: mediaEl ? 'media' : 'link',
        el,
        blockId: blockEl.dataset.blockId || '',
        path: (mediaEl ? el.dataset.vmedia : el.dataset.vlink) || '',
      })
      setChipRect(el.getBoundingClientRect())
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (toolRef.current === 'box' && elSelRef.current && !(event.target as HTMLElement | null)?.isContentEditable) {
        const step = event.shiftKey ? 10 : 1
        const arrows: Record<string, [number, number]> = {
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
          ArrowUp: [0, -step],
          ArrowDown: [0, step],
        }
        if (event.key === 'Escape') {
          setElSel(null)
        } else if (arrows[event.key] && !(event.metaKey || event.ctrlKey)) {
          event.preventDefault()
          nudgeRef.current(arrows[event.key][0], arrows[event.key][1])
          return
        }
      }
      if (!(event.metaKey || event.ctrlKey)) return
      const inField = (event.target as HTMLElement | null)?.isContentEditable
      const key = event.key.toLowerCase()
      if (key === 's') {
        event.preventDefault()
        post({ src: VISUAL_SRC, type: 'save' })
      } else if (key === 'z' && !inField) {
        event.preventDefault()
        post({ src: VISUAL_SRC, type: event.shiftKey ? 'redo' : 'undo' })
      } else if (key === 'y' && !inField) {
        event.preventDefault()
        post({ src: VISUAL_SRC, type: 'redo' })
      }
    }
    document.addEventListener('click', onClick, true)
    document.addEventListener('submit', onSubmit, true)
    document.addEventListener('mouseover', onMouseOver)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('submit', onSubmit, true)
      document.removeEventListener('mouseover', onMouseOver)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [select])

  useEffect(() => {
    if (!chip) return
    const hide = (event: MouseEvent) => {
      const t = event.target as HTMLElement | null
      if (t?.closest(`[${TOOL}]`)) return
      if (t?.closest('[data-vmedia],[data-vlink]') === chip.el) return
      setChip(null)
    }
    const dismiss = () => setChip(null)
    document.addEventListener('mouseover', hide)
    window.addEventListener('scroll', dismiss, { passive: true })
    return () => {
      document.removeEventListener('mouseover', hide)
      window.removeEventListener('scroll', dismiss)
    }
  }, [chip])

  // --- inline text editing ----------------------------------------------------------------
  useEffect(() => {
    function finishEdit(el: HTMLElement) {
      const blockId = el.closest<HTMLElement>('.vc-block')?.dataset.blockId
      const block = layoutRef.current.find((b) => b.id === blockId)
      setActive(null)
      if (!block || !blockId) return
      const cancelled = el.dataset.vcancel === '1'
      const rich = el.dataset.vrich
      const path = rich || el.dataset.vpath || ''
      const old = getByPath(block.data, path)
      if (cancelled) {
        bump([blockId])
        return
      }
      if (rich) {
        const html = sanitizeRichHtml(el.innerHTML)
        if (typeof old === 'string' && normalizeText(sanitizeRichHtml(old)) === normalizeText(html)) return
        commit(
          layoutRef.current.map((b) => (b.id === blockId ? { ...b, data: setByPath(b.data, path, html) } : b)),
          { remount: [blockId] },
        )
        return
      }
      // Keep the spacing exactly as typed (leading / double spaces included). The browser types
      // edge spaces as non-breaking spaces, which also render on the live site.
      const next = readEditedText(el)
      const plain = (v: string) => v.replace(/\u00a0/g, ' ')
      if (typeof old === 'string' && plain(old) === plain(next)) return
      commit(
        layoutRef.current.map((b) => (b.id === blockId ? { ...b, data: setByPath(b.data, path, next) } : b)),
        { remount: [blockId] },
      )
    }

    const onFocusIn = (event: FocusEvent) => {
      if (interactiveRef.current) return
      const el = event.target as HTMLElement | null
      if (!el || !el.isContentEditable) return
      const blockId = el.closest<HTMLElement>('.vc-block')?.dataset.blockId || ''
      if (blockId && blockId !== selectedRef.current) select(blockId)
      if (el.dataset.vrich) setActive({ kind: 'rich', el, blockId, path: el.dataset.vrich })
      else if (el.dataset.vpath) setActive({ kind: 'text', el, blockId, path: el.dataset.vpath })
      setActiveRect(el.getBoundingClientRect())
      setChip(null)
    }
    const onFocusOut = (event: FocusEvent) => {
      const el = event.target as HTMLElement | null
      if (!el || !(el.dataset?.vpath || el.dataset?.vrich)) return
      const related = event.relatedTarget as HTMLElement | null
      if (related?.closest(`[${TOOL}]`)) return
      finishEdit(el)
    }
    const onKey = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement | null
      if (!el?.dataset?.vpath) return
      if (event.key === 'Enter') {
        event.preventDefault()
        // Enter / Shift+Enter add a new line like a normal text editor; Ctrl/Cmd+Enter finishes.
        if (event.metaKey || event.ctrlKey) el.blur()
        else document.execCommand('insertLineBreak')
      } else if (event.key === 'Escape') {
        el.dataset.vcancel = '1'
        el.blur()
      }
    }
    const onPaste = (event: ClipboardEvent) => {
      const el = event.target as HTMLElement | null
      if (!el?.dataset?.vpath) return
      event.preventDefault()
      const text = event.clipboardData?.getData('text/plain') || ''
      document.execCommand('insertText', false, text)
    }
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    document.addEventListener('keydown', onKey)
    document.addEventListener('paste', onPaste)
    return () => {
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('paste', onPaste)
    }
  }, [select, commit, bump])

  // Keep the floating text toolbar attached to its element.
  useEffect(() => {
    if (!active) return
    const update = () => setActiveRect(active.el.getBoundingClientRect())
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [active])

  function setTextStyle(patch: Partial<TextStyle>) {
    if (!active || active.kind !== 'text') return
    const block = layoutRef.current.find((b) => b.id === active.blockId)
    if (!block) return
    const styles = readTextStyles(block.data)
    const merged: TextStyle = { ...styles[active.path], ...patch }
    if (!merged.size) delete merged.size
    if (!merged.color) delete merged.color
    if (!merged.align) delete merged.align
    if (!merged.bold) delete merged.bold
    if (!merged.italic) delete merged.italic
    if (!merged.underline) delete merged.underline
    const nextStyles = { ...styles }
    if (Object.keys(merged).length) nextStyles[active.path] = merged
    else delete nextStyles[active.path]
    const data = { ...block.data }
    if (Object.keys(nextStyles).length) data.textStyles = nextStyles
    else delete data.textStyles
    commit(
      layoutRef.current.map((b) => (b.id === block.id ? { ...b, data } : b)),
      { coalesce: `ts:${active.path}` },
    )
  }

  const exec = (command: string, value?: string) => {
    document.execCommand(command, false, value)
  }

  const activeBlock = active ? layout.find((b) => b.id === active.blockId) : null
  const activeStyle: TextStyle =
    active && active.kind === 'text' && activeBlock ? readTextStyles(activeBlock.data)[active.path] || {} : {}

  const filtered = BLOCK_CATALOG.filter((item) => {
    const n = query.trim().toLowerCase()
    return !n || `${item.label} ${item.description} ${item.type}`.toLowerCase().includes(n)
  })

  function onHandleDragStart(event: ReactDragEvent, block: CmsBlock) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData(VISUAL_DRAG_MIME, block.id)
    event.dataTransfer.setData('text/plain', block.id)
    const card = (event.currentTarget as HTMLElement).closest('.vc-block')
    if (card instanceof HTMLElement) event.dataTransfer.setDragImage(card, 40, 20)
    setDragging(true)
  }

  function applyLink() {
    if (!linkEdit) return
    commit(
      layoutRef.current.map((b) =>
        b.id === linkEdit.blockId ? { ...b, data: setByPath(b.data, linkEdit.path, linkEdit.value.trim()) } : b,
      ),
    )
    setLinkEdit(null)
  }

  const toolbarBtn = (on: boolean) => (on ? 'is-on' : '')

  return (
    <AudiobookPlayerProvider layout={layout} editing>
    <div ref={rootRef} className={`vc-root${interactive ? ' vc-preview' : ''}${dragging ? ' vc-dragging' : ''}${tool === 'box' && !interactive ? ' vc-box-mode' : ''}`}>
      {layout.length === 0 ? (
        <div className="vc-empty" {...toolAttr}>
          <strong>This page is empty</strong>
          <span>Add your first section to start designing.</span>
          <button type="button" className="vc-btn-primary" onClick={() => setLibrary(0)}>
            + Add section
          </button>
        </div>
      ) : null}

      {layout.map((block, index) => {
        const isSel = block.id === selectedId
        return (
          <div
            key={`${block.id}:${versions[block.id] || 0}`}
            className={`vc-block${isSel ? ' is-selected' : ''}${block.enabled ? '' : ' is-hidden'}`}
            data-block-id={block.id}
          >
            {!interactive ? (
              <>
                <div className="vc-anchor" {...toolAttr}>
                  <div className="vc-toolbar">
                    <span
                      className="vc-handle"
                      draggable
                      title="Drag to reorder"
                      onDragStart={(e) => onHandleDragStart(e, block)}
                      onDragEnd={() => {
                        setDragging(false)
                        setDropY(null)
                      }}
                    >
                      ⋮⋮
                    </span>
                    <span className="vc-label">{block.label}</span>
                    <button type="button" title="Move up" disabled={index === 0} onClick={() => moveBlock(block.id, -1)}>
                      ↑
                    </button>
                    <button
                      type="button"
                      title="Move down"
                      disabled={index === layout.length - 1}
                      onClick={() => moveBlock(block.id, 1)}
                    >
                      ↓
                    </button>
                    <button type="button" title="Duplicate" onClick={() => duplicateBlock(block.id)}>
                      ⧉
                    </button>
                    <button
                      type="button"
                      title={block.enabled ? 'Hide section' : 'Show section'}
                      onClick={() => patchBlock(block.id, { enabled: !block.enabled })}
                    >
                      {block.enabled ? 'Hide' : 'Show'}
                    </button>
                    <button type="button" title="Section settings" onClick={() => select(block.id, true)}>
                      ⚙ Settings
                    </button>
                    <button type="button" title="Remove" className="is-danger" onClick={() => removeBlock(block.id)}>
                      ✕
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className="vc-add-slot"
                  {...toolAttr}
                  title="Add a section here"
                  onClick={() => setLibrary(index)}
                >
                  + Add section here
                </button>
              </>
            ) : null}
            <div className="vc-body">
              <BlockView block={block} />
            </div>
            {!block.enabled && !interactive ? (
              <div className="vc-hidden-tag" {...toolAttr}>
                Hidden on the live site
              </div>
            ) : null}
          </div>
        )
      })}

      {layout.length > 0 && !interactive ? (
        <div className="vc-end" {...toolAttr}>
          <button type="button" className="vc-btn-primary" onClick={() => setLibrary(layout.length)}>
            + Add section
          </button>
        </div>
      ) : null}

      {tool === 'box' && !interactive && boxes.hover ? (
        <div
          className="vc-hover"
          {...toolAttr}
          style={{ left: boxes.hover.x, top: boxes.hover.y, width: boxes.hover.w, height: boxes.hover.h }}
        >
          <span>
            {boxes.hover.label} · {boxes.hover.w} × {boxes.hover.h}
          </span>
        </div>
      ) : null}

      {tool === 'box' && !interactive && boxes.sel ? (
        <div
          className="vc-sel"
          {...toolAttr}
          style={{ left: boxes.sel.x, top: boxes.sel.y, width: boxes.sel.w, height: boxes.sel.h }}
        >
          <span className="vc-sel-size">
            {boxes.sel.w} × {boxes.sel.h}
          </span>
          <span
            className="vc-sel-grip"
            title="Drag to move (Shift = straight line). Arrow keys nudge."
            onPointerDown={(e) => startDrag(e, 'move', 'move')}
            onPointerMove={onDragMove}
            onPointerUp={endDrag2}
            onPointerCancel={endDrag2}
          >
            ✥
          </span>
          {HANDLES.map((h) => (
            <span
              key={h}
              className={`vc-h vc-h-${h}`}
              onPointerDown={(e) => startDrag(e, 'resize', h)}
              onPointerMove={onDragMove}
              onPointerUp={endDrag2}
              onPointerCancel={endDrag2}
            />
          ))}
        </div>
      ) : null}

      {dropY !== null ? <div className="vc-drop-line" style={{ top: dropY }} {...toolAttr} /> : null}

      {chip && chipRect && !active && !linkEdit && !interactive ? (
        <div
          className="vc-chip"
          {...toolAttr}
          style={{ top: Math.max(6, chipRect.top + 6), left: Math.max(70, chipRect.right - 8) }}
        >
          {chip.kind === 'media' ? (
            <button
              type="button"
              onClick={() => post({ src: VISUAL_SRC, type: 'pickMedia', blockId: chip.blockId, path: chip.path })}
            >
              Replace image
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                const block = layoutRef.current.find((b) => b.id === chip.blockId)
                const value = String(getByPath(block?.data, chip.path) ?? '')
                setLinkEdit({ blockId: chip.blockId, path: chip.path, value, rect: chipRect })
                setChip(null)
              }}
            >
              Edit link
            </button>
          )}
        </div>
      ) : null}

      {linkEdit ? (
        <div
          className="vc-popover"
          {...toolAttr}
          style={{
            top: Math.max(8, Math.min(linkEdit.rect.bottom + 6, window.innerHeight - 110)),
            left: Math.max(8, Math.min(linkEdit.rect.left, window.innerWidth - 330)),
          }}
        >
          <label>
            Link URL
            <input
              autoFocus
              value={linkEdit.value}
              onChange={(e) => setLinkEdit({ ...linkEdit, value: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyLink()
                else if (e.key === 'Escape') setLinkEdit(null)
              }}
              placeholder="https://… or /page or #section"
            />
          </label>
          <div className="vc-row">
            <button type="button" className="vc-btn-primary" onClick={applyLink}>
              Apply
            </button>
            <button type="button" onClick={() => setLinkEdit(null)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {active && activeRect && !interactive ? (
        <div
          className="vc-texttools"
          {...toolAttr}
          style={{
            top: activeRect.top > 56 ? activeRect.top - 48 : Math.max(8, activeRect.bottom + 8),
            left: Math.max(8, Math.min(activeRect.left, window.innerWidth - 420)),
          }}
          onMouseDown={(e) => {
            const tag = (e.target as HTMLElement).tagName
            if (tag !== 'SELECT' && tag !== 'INPUT') e.preventDefault()
          }}
        >
          {active.kind === 'text' ? (
            <>
              <select
                value={activeStyle.size || ''}
                onChange={(e) => setTextStyle({ size: e.target.value || undefined })}
                title="Text size"
              >
                <option value="">Size: default</option>
                {TEXT_SIZE_PRESETS.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
              <button type="button" className={toolbarBtn(!!activeStyle.bold)} onClick={() => setTextStyle({ bold: !activeStyle.bold })}>
                <b>B</b>
              </button>
              <button type="button" className={toolbarBtn(!!activeStyle.italic)} onClick={() => setTextStyle({ italic: !activeStyle.italic })}>
                <i>I</i>
              </button>
              <button type="button" className={toolbarBtn(!!activeStyle.underline)} onClick={() => setTextStyle({ underline: !activeStyle.underline })}>
                <u>U</u>
              </button>
              <input
                type="color"
                title="Text colour"
                value={activeStyle.color || '#111111'}
                onChange={(e) => setTextStyle({ color: e.target.value })}
              />
              {(['left', 'center', 'right'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  className={toolbarBtn(activeStyle.align === a)}
                  title={`Align ${a}`}
                  onClick={() => setTextStyle({ align: activeStyle.align === a ? undefined : a })}
                >
                  {a === 'left' ? '⇤' : a === 'center' ? '↔' : '⇥'}
                </button>
              ))}
              <button
                type="button"
                title="Reset formatting"
                onClick={() =>
                  setTextStyle({ size: undefined, bold: false, italic: false, underline: false, color: undefined, align: undefined })
                }
              >
                ⟲
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => exec('formatBlock', 'h2')}>H2</button>
              <button type="button" onClick={() => exec('formatBlock', 'h3')}>H3</button>
              <button type="button" onClick={() => exec('formatBlock', 'p')}>P</button>
              <button type="button" onClick={() => exec('bold')}><b>B</b></button>
              <button type="button" onClick={() => exec('italic')}><i>I</i></button>
              <button type="button" onClick={() => exec('underline')}><u>U</u></button>
              <button type="button" onClick={() => exec('insertUnorderedList')}>• List</button>
              <button type="button" onClick={() => exec('insertOrderedList')}>1. List</button>
              <button
                type="button"
                onClick={() => {
                  const url = window.prompt('Link URL', 'https://')
                  if (url) exec('createLink', url)
                }}
              >
                Link
              </button>
            </>
          )}
        </div>
      ) : null}

      {library !== null ? (
        <div className="vc-modal-backdrop" {...toolAttr} onClick={() => setLibrary(null)}>
          <div className="vc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vc-row">
              <strong>Add a section</strong>
              <button type="button" onClick={() => setLibrary(null)}>
                Close
              </button>
            </div>
            <input autoFocus placeholder="Search sections…" value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="vc-modal-list">
              {filtered.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => {
                    insertAt(item.type, library)
                    setLibrary(null)
                    setQuery('')
                  }}
                >
                  <strong>{item.label}</strong>
                  <small>{item.description}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
    </AudiobookPlayerProvider>
  )
}
