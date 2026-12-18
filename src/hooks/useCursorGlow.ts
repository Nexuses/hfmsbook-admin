import { useEffect } from 'react'

/** Throttled CSS custom-property glow so pointermove does not thrash layout every frame. */
export function useCursorGlow() {
  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const root = document.documentElement
    const nav = document.querySelector('[data-nav]') as HTMLElement | null
    let navLeft = 0
    let navTop = 0
    let raf = 0
    let nextX = 0
    let nextY = 0
    let pending = false

    const readNav = () => {
      if (!nav) return
      const rect = nav.getBoundingClientRect()
      navLeft = rect.left
      navTop = rect.top
    }

    const flush = () => {
      raf = 0
      pending = false
      root.style.setProperty('--cursor-x', `${nextX}px`)
      root.style.setProperty('--cursor-y', `${nextY}px`)
      if (nav) {
        root.style.setProperty('--nav-glow-x', `${nextX - navLeft}px`)
        root.style.setProperty('--nav-glow-y', `${nextY - navTop}px`)
      }
    }

    const onPointerMove = (event: PointerEvent) => {
      nextX = event.clientX
      nextY = event.clientY
      if (pending) return
      pending = true
      raf = requestAnimationFrame(flush)
    }

    readNav()
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('resize', readNav, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', readNav)
    }
  }, [])
}
