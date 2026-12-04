/** Auto-scroll nearest scrollable ancestor while HTML5 dragging near edges. */

const EDGE_PX = 80
const SPEED_PX = 28

let active = false
let lastClientY = 0
let rafId = 0
let scrollRoot: HTMLElement | null = null

function findScrollParent(start: Element | null): HTMLElement | null {
  let node: Element | null = start
  while (node && node instanceof HTMLElement) {
    const style = window.getComputedStyle(node)
    const overflowY = style.overflowY
    const canScroll =
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
      node.scrollHeight > node.clientHeight + 1
    if (canScroll) return node
    node = node.parentElement
  }
  return document.querySelector('.cms-main') as HTMLElement | null
}

function tick() {
  if (!active || !scrollRoot) {
    rafId = 0
    return
  }

  const rect = scrollRoot.getBoundingClientRect()
  if (lastClientY < rect.top + EDGE_PX) {
    scrollRoot.scrollTop -= SPEED_PX
  } else if (lastClientY > rect.bottom - EDGE_PX) {
    scrollRoot.scrollTop += SPEED_PX
  }

  rafId = window.requestAnimationFrame(tick)
}

function onWindowDragOver(event: DragEvent) {
  lastClientY = event.clientY
  if (!scrollRoot) {
    scrollRoot = findScrollParent(event.target instanceof Element ? event.target : null)
  }
  if (!rafId) rafId = window.requestAnimationFrame(tick)
}

function onWindowDragEnd() {
  stopDragAutoScroll()
}

export function startDragAutoScroll(fromElement?: Element | null) {
  if (active) return
  active = true
  scrollRoot = findScrollParent(fromElement || document.querySelector('.cms-main'))
  window.addEventListener('dragover', onWindowDragOver)
  window.addEventListener('dragend', onWindowDragEnd)
  window.addEventListener('drop', onWindowDragEnd)
}

export function stopDragAutoScroll() {
  active = false
  scrollRoot = null
  if (rafId) {
    window.cancelAnimationFrame(rafId)
    rafId = 0
  }
  window.removeEventListener('dragover', onWindowDragOver)
  window.removeEventListener('dragend', onWindowDragEnd)
  window.removeEventListener('drop', onWindowDragEnd)
}

export function autoScrollFromDragEvent(event: {
  clientY: number
  target?: EventTarget | null
  currentTarget?: EventTarget | null
}) {
  lastClientY = event.clientY
  if (!active) {
    const el =
      (event.currentTarget instanceof Element && event.currentTarget) ||
      (event.target instanceof Element && event.target) ||
      null
    startDragAutoScroll(el)
  }
  if (!scrollRoot) {
    const el =
      (event.currentTarget instanceof Element && event.currentTarget) ||
      (event.target instanceof Element && event.target) ||
      null
    scrollRoot = findScrollParent(el)
  }
  if (!rafId) rafId = window.requestAnimationFrame(tick)
}
