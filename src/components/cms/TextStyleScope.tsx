import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { normalizeText, resolveTextStyles, type ResolvedTextStyle } from '@/lib/cms/textStyles'

type TextStyleScopeProps = {
  data: Record<string, unknown> | undefined
  levelStyle?: CSSProperties
  levelAttrs?: Record<string, string>
  children: ReactNode
}

const CANDIDATES =
  'h1,h2,h3,h4,h5,h6,p,span,b,strong,em,i,a,button,li,label,small,blockquote,figcaption,div,td,th,dt,dd'

function applyStyles(root: HTMLElement, styles: ResolvedTextStyle[]) {
  if (!styles.length) return
  const wanted = new Map<string, ResolvedTextStyle[]>()
  for (const style of styles) {
    const key = normalizeText(style.value)
    if (!key) continue
    wanted.set(key, [...(wanted.get(key) || []), style])
  }

  root.querySelectorAll<HTMLElement>(CANDIDATES).forEach((el) => {
    const text = normalizeText(el.textContent || '')
    const matches = wanted.get(text)
    if (!matches) return
    // Style the innermost element holding exactly this text.
    for (const child of Array.from(el.children)) {
      if (normalizeText(child.textContent || '') === text) return
    }
    for (const match of matches) {
      for (const [prop, value] of Object.entries(match.css)) {
        el.style.setProperty(prop, value, 'important')
      }
    }
  })
}

/**
 * Wraps a block that has admin text styling. The wrapper adds no layout box. After render
 * (and whenever the section's text changes) it finds each styled text on the page and applies
 * the chosen size / bold / italic / underline.
 */
export function TextStyleScope({ data, levelStyle, levelAttrs, children }: TextStyleScopeProps) {
  const ref = useRef<HTMLDivElement>(null)
  const styles = resolveTextStyles(data)
  const signature = JSON.stringify(styles)

  useEffect(() => {
    const root = ref.current
    if (!root || !styles.length) return
    let frame = 0
    const run = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => applyStyles(root, styles))
    }
    run()
    const observer = new MutationObserver(run)
    observer.observe(root, { childList: true, subtree: true, characterData: true })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature])

  return (
    <div ref={ref} className="cms-size-scope" style={levelStyle} {...levelAttrs}>
      {children}
    </div>
  )
}
