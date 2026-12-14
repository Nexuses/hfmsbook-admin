import { useEffect } from 'react'

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** True when this element (or a parent) scrolls on its own, so the wheel must reach it untouched. */
function scrollsNatively(start: EventTarget | null): boolean {
  let el = start instanceof HTMLElement ? start : null
  while (el && el !== document.body && el !== document.documentElement) {
    if (el.hasAttribute('data-smooth-prevent') || el.hasAttribute('data-lenis-prevent')) return true
    const style = getComputedStyle(el)
    const canScrollY = /(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1
    if (canScrollY) return true
    if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true
    el = el.parentElement
  }
  return false
}

/**
 * Site-wide smooth, inertial mouse-wheel scrolling (modern marketing-site feel).
 * Adds `html.is-smooth-scroll` so CSS `scroll-behavior` does not double-animate anchors.
 * Touch / reduced-motion / nested scrollers stay native.
 */
export function useSmoothScroll(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (window.matchMedia('(pointer: coarse)').matches) return

    const root = document.documentElement
    root.classList.add('is-smooth-scroll')

    let target = window.scrollY
    let current = target
    let lastSet = target
    let raf = 0
    let last = 0

    const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight)

    const locked = () => {
      const html = getComputedStyle(document.documentElement).overflowY
      const body = getComputedStyle(document.body).overflowY
      return html === 'hidden' || body === 'hidden'
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      // Slightly softer ease (~120ms feel) for a modern glide without feeling sluggish.
      current += (target - current) * (1 - Math.exp(-dt * 9.5))
      if (Math.abs(target - current) < 0.35) current = target
      lastSet = Math.round(current)
      window.scrollTo({ top: current, behavior: 'instant' })
      raf = current === target ? 0 : requestAnimationFrame(tick)
    }

    const start = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || event.defaultPrevented) return
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      if (locked() || scrollsNatively(event.target)) return
      const unit = event.deltaMode === 1 ? 28 : event.deltaMode === 2 ? window.innerHeight : 1
      event.preventDefault()
      if (!raf) {
        current = window.scrollY
        target = current
      }
      // Mild gain so trackpads feel fluid and mouse wheels travel a bit farther per notch.
      const gain = event.deltaMode === 0 ? 1.05 : 1.15
      target = clamp(target + event.deltaY * unit * gain, 0, maxScroll())
      start()
    }

    const onScroll = () => {
      if (Math.abs(window.scrollY - lastSet) > 2) {
        cancelAnimationFrame(raf)
        raf = 0
        target = current = lastSet = window.scrollY
      }
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      root.classList.remove('is-smooth-scroll')
      cancelAnimationFrame(raf)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('scroll', onScroll)
    }
  }, [enabled])
}
