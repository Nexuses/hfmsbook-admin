import { useRouter } from 'next/router'
import { useEffect } from 'react'
import { isPostBookRevealSection } from '../utils/reveal'

function getRevealGroup(element: Element) {
  return (
    element.closest('section') ||
    element.closest('.wall-section') ||
    element.closest('.hf-wall-widget') ||
    element.closest('.movement-sticky') ||
    element.parentElement
  )
}

function markRevealed(element: Element) {
  element.classList.add('on')
  element.setAttribute('data-revealed', 'true')
  ;(element as HTMLElement).style.opacity = ''
  ;(element as HTMLElement).style.transform = ''
}

function showReveals(elements: Element[]) {
  elements.forEach((element) => {
    if (element.classList.contains('on')) return
    markRevealed(element)
  })
}

/** Re-apply .on after React re-renders overwrite className on interactive elements. */
function reapplyRevealed() {
  document.querySelectorAll('.reveal[data-revealed="true"]:not(.on)').forEach((element) => {
    markRevealed(element)
  })
}

function revealInViewport() {
  const pending = document.querySelectorAll('.reveal:not(.on)')
  if (!pending.length) {
    reapplyRevealed()
    return false
  }

  pending.forEach((element) => {
    const group = getRevealGroup(element)
    if (isPostBookRevealSection(group)) return

    const rect = element.getBoundingClientRect()
    const visible = rect.top < window.innerHeight * 0.92 && rect.bottom > window.innerHeight * 0.08
    if (visible) showReveals([element])
  })
  reapplyRevealed()
  return document.querySelectorAll('.reveal:not(.on)').length > 0
}

function initRevealGroups() {
  const defaultGroups = new Map<Element, Element[]>()
  const postBookGroups = new Map<Element, Element[]>()

  document.querySelectorAll('.reveal').forEach((element) => {
    if (element.classList.contains('on')) return

    const group = getRevealGroup(element)
    if (!group) return

    const bucket = isPostBookRevealSection(group) ? postBookGroups : defaultGroups
    if (!bucket.has(group)) bucket.set(group, [])
    bucket.get(group)!.push(element)
  })

  const defaultObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return

        const reveals = defaultGroups.get(entry.target)
        if (reveals?.length) showReveals(reveals)

        defaultObserver.unobserve(entry.target)
      })
      reapplyRevealed()
    },
    { threshold: 0.08, rootMargin: '0px 0px -4% 0px' },
  )

  const postBookObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return

        const reveals = postBookGroups.get(entry.target)
        if (reveals?.length) showReveals(reveals)

        postBookObserver.unobserve(entry.target)
      })
      reapplyRevealed()
    },
    { threshold: 0.14, rootMargin: '0px 0px -10% 0px' },
  )

  defaultGroups.forEach((reveals, group) => {
    if (!reveals.length) return
    defaultObserver.observe(group)
  })

  postBookGroups.forEach((reveals, group) => {
    if (!reveals.length) return
    postBookObserver.observe(group)
  })

  return { defaultObserver, postBookObserver }
}

export function useReveal() {
  const router = useRouter()

  useEffect(() => {
    const { defaultObserver, postBookObserver } = initRevealGroups()
    let raf = 0
    let scrollListening = true

    const schedule = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const stillPending = revealInViewport()
        if (!stillPending && scrollListening) {
          scrollListening = false
          window.removeEventListener('scroll', onScroll)
        }
      })
    }

    const onScroll = () => schedule()
    const onLoad = () => schedule()
    const onResume = () => {
      if (!scrollListening) {
        scrollListening = true
        window.addEventListener('scroll', onScroll, { passive: true })
      }
      schedule()
    }

    const frame = requestAnimationFrame(schedule)

    let mutateRaf = 0
    const mutationObserver = new MutationObserver(() => {
      if (mutateRaf) return
      mutateRaf = requestAnimationFrame(() => {
        mutateRaf = 0
        reapplyRevealed()
      })
    })
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    })

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('hf-book-complete', onResume)
    window.addEventListener('load', onLoad)

    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(raf)
      cancelAnimationFrame(mutateRaf)
      defaultObserver.disconnect()
      postBookObserver.disconnect()
      mutationObserver.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('hf-book-complete', onResume)
      window.removeEventListener('load', onLoad)
    }
  }, [router.pathname])
}
