import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { AudiobookData, AudiobookNoteParagraph } from '@/data/audiobook'

type TypeBlock =
  | { kind: 'eyebrow'; text: string }
  | { kind: 'heading'; text: string; highlight: string }
  | { kind: 'p'; text: string; highlight?: string; big?: boolean }
  | { kind: 'byline'; name: string; caption: string }

type PinMode = 'before' | 'pinned' | 'after'

function clamp(n: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, n))
}

function sliceMarked(text: string, highlight: string | undefined, visible: number) {
  const shown = text.slice(0, Math.max(0, visible))
  if (!highlight) return <>{shown}</>
  const at = text.indexOf(highlight)
  if (at < 0) return <>{shown}</>
  const end = at + highlight.length
  if (visible <= at) return <>{shown}</>
  const before = text.slice(0, at)
  const markShown = text.slice(at, Math.min(end, visible))
  const after = visible > end ? text.slice(end, visible) : ''
  return (
    <Fragment>
      {before}
      <mark>{markShown}</mark>
      {after}
    </Fragment>
  )
}

function buildBlocks(data: AudiobookData['note']): TypeBlock[] {
  const blocks: TypeBlock[] = []
  if (data.eyebrow.trim()) blocks.push({ kind: 'eyebrow', text: data.eyebrow.trim() })
  const heading = `${data.headingBefore}${data.headingHighlight || ''}`.trim()
  if (heading) {
    blocks.push({
      kind: 'heading',
      text: heading,
      highlight: data.headingHighlight?.trim() || '',
    })
  }
  for (const paragraph of data.paragraphs) {
    const text = paragraph.text.trim()
    if (!text) continue
    blocks.push({
      kind: 'p',
      text,
      highlight: paragraph.highlight,
      big: paragraph.big,
    })
  }
  if (data.photoName.trim() || data.photoCaption.trim()) {
    blocks.push({
      kind: 'byline',
      name: data.photoName.trim(),
      caption: data.photoCaption.trim(),
    })
  }
  return blocks
}

function blockLength(block: TypeBlock) {
  if (block.kind === 'byline') return block.name.length + block.caption.length + 1
  return block.text.length
}

function readHeaderPx() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--header').trim()
  const n = Number.parseFloat(raw)
  return Number.isFinite(n) ? n : 76
}

/** Author note: fixed video left, scroll-scrubbed typewriter copy on the right. */
export function AuthorNote({ data }: { data: AudiobookData['note'] }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const typeWrapRef = useRef<HTMLDivElement>(null)
  const typeInnerRef = useRef<HTMLDivElement>(null)
  const caretRef = useRef<HTMLSpanElement>(null)
  const targetProgressRef = useRef(0)
  const displayProgressRef = useRef(0)
  const modeRef = useRef<PinMode>('before')
  const rafSmoothRef = useRef(0)
  const [progress, setProgress] = useState(0)
  const [mode, setMode] = useState<PinMode>('before')
  const [reduced, setReduced] = useState(false)
  const [muted, setMuted] = useState(true)
  const videoRef = useRef<HTMLVideoElement>(null)
  const shiftYRef = useRef(0)

  const blocks = useMemo(() => buildBlocks(data), [data])
  const totalChars = useMemo(
    () => Math.max(1, blocks.reduce((sum, block) => sum + blockLength(block) + 2, 0)),
    [blocks],
  )
  const done = progress >= 0.999
  const visibleChars = reduced ? totalChars : Math.min(totalChars, Math.floor(progress * totalChars))

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track || reduced) {
      targetProgressRef.current = 1
      displayProgressRef.current = 1
      const idle = window.requestAnimationFrame(() => {
        setProgress(1)
        setMode('before')
      })
      return () => window.cancelAnimationFrame(idle)
    }

    let raf = 0

    const applyDisplay = (value: number) => {
      const next = clamp(value)
      if (Math.abs(next - displayProgressRef.current) < 0.00005) return
      displayProgressRef.current = next
      setProgress(next)
    }

    const smoothTick = () => {
      rafSmoothRef.current = 0
      const target = targetProgressRef.current
      const current = displayProgressRef.current
      const delta = target - current
      // Ease toward scroll position so letters arrive/erase smoothly, not in jumps.
      if (Math.abs(delta) < 0.0004) {
        applyDisplay(target)
        return
      }
      applyDisplay(current + delta * 0.28)
      rafSmoothRef.current = requestAnimationFrame(smoothTick)
    }

    const queueSmooth = () => {
      if (!rafSmoothRef.current) rafSmoothRef.current = requestAnimationFrame(smoothTick)
    }

    const read = () => {
      raf = 0
      const rect = track.getBoundingClientRect()
      const header = readHeaderPx()
      const viewH = window.innerHeight
      const travel = Math.max(1, track.offsetHeight - viewH)

      let nextMode: PinMode = 'before'
      let nextProgress = 0

      if (rect.top > header) {
        nextMode = 'before'
        nextProgress = 0
      } else if (rect.bottom <= viewH) {
        nextMode = 'after'
        nextProgress = 1
      } else {
        nextMode = 'pinned'
        nextProgress = clamp((header - rect.top) / travel)
      }

      if (nextMode !== modeRef.current) {
        modeRef.current = nextMode
        setMode(nextMode)
      }

      targetProgressRef.current = nextProgress
      // Snap at the ends so the first/last letters aren’t stuck mid-lerp.
      if (nextProgress <= 0.001 || nextProgress >= 0.999) {
        applyDisplay(nextProgress)
      } else {
        queueSmooth()
      }
    }

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }

    // Defer first read so setState is not synchronous in the effect body.
    raf = requestAnimationFrame(read)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      cancelAnimationFrame(rafSmoothRef.current)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [reduced, totalChars])

  // Keep page scroll working over the pinned stage (no nested scroll traps).
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || reduced) return

    const onWheel = (event: WheelEvent) => {
      if (modeRef.current !== 'pinned') return
      if (event.ctrlKey) return
      event.preventDefault()
      window.scrollBy({ top: event.deltaY, left: 0, behavior: 'auto' })
    }

    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [reduced])

  // Follow the caret while typing; when finished, keep the LAST content in view.
  // Apply transform on the DOM node (no React setState) to satisfy set-state-in-effect.
  useLayoutEffect(() => {
    const inner = typeInnerRef.current
    if (!inner) return

    if (reduced) {
      shiftYRef.current = 0
      inner.style.transform = ''
      return
    }

    const wrap = typeWrapRef.current
    if (!wrap) return

    const view = Math.max(1, wrap.clientHeight)
    const caret = caretRef.current
    let target = 0

    if (caret) {
      const caretBottom = caret.offsetTop + caret.offsetHeight
      target = Math.max(0, caretBottom - view + 56)
    } else if (visibleChars >= totalChars || done) {
      target = Math.max(0, inner.scrollHeight - view + 24)
    } else if (visibleChars > 2) {
      target = Math.max(0, inner.scrollHeight - view + 56)
    }

    const maxShift = Math.max(0, inner.scrollHeight - view + 24)
    target = Math.min(target, maxShift)
    if (Math.abs(shiftYRef.current - target) <= 0.5) return
    shiftYRef.current = target
    inner.style.transform = `translateY(-${target}px)`
  }, [visibleChars, reduced, progress, totalChars, done])

  const trackStyle = {
    // Longer runway → fewer letters per scroll tick → smoother type/erase.
    ['--ab-note-track' as string]: `${Math.round(Math.max(420, Math.min(820, 280 + totalChars * 0.5)))}vh`,
  }

  let remaining = visibleChars
  const rendered: ReactNode[] = []
  let cursorPlaced = false

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i]
    const len = blockLength(block)
    const take = Math.max(0, Math.min(len, remaining))
    remaining -= take
    const showCursor = !reduced && !cursorPlaced && take < len
    if (showCursor) cursorPlaced = true
    if (take >= len) remaining = Math.max(0, remaining - 2)

    if (take <= 0 && !showCursor) continue

    const caret = showCursor ? (
      <span ref={caretRef} className="ab-note-caret" aria-hidden="true" />
    ) : null

    if (block.kind === 'eyebrow') {
      rendered.push(
        <span key={`e-${i}`} className="ab-eyebrow ab-note-eyebrow">
          {block.text.slice(0, take)}
          {caret}
        </span>,
      )
      continue
    }

    if (block.kind === 'heading') {
      rendered.push(
        <h2 key={`h-${i}`} className="ab-note-heading">
          {sliceMarked(block.text, block.highlight || undefined, take)}
          {caret}
        </h2>,
      )
      continue
    }

    if (block.kind === 'p') {
      rendered.push(
        <p key={`p-${i}`} className={block.big ? 'ab-big' : undefined}>
          {sliceMarked(block.text, block.highlight, take)}
          {caret}
        </p>,
      )
      continue
    }

    const nameTake = Math.min(block.name.length, take)
    const captionTake = Math.max(0, take - block.name.length - (block.name ? 1 : 0))
    rendered.push(
      <div key={`b-${i}`} className="ab-note-by">
        {block.name ? <b>{block.name.slice(0, nameTake)}</b> : null}
        {captionTake > 0 ? <span>{block.caption.slice(0, captionTake)}</span> : null}
        {caret}
      </div>,
    )
  }

  // Keep a caret after the last character while typing; when complete, park it at the end
  // so layout shift still anchors to the closing lines.
  if (!reduced && !cursorPlaced && visibleChars > 0) {
    rendered.push(<span key="caret" ref={caretRef} className="ab-note-caret" aria-hidden="true" />)
  }

  const videoUrl = data.videoUrl?.trim() || ''
  const fullCopy = (
    <>
      {data.eyebrow ? <span className="ab-eyebrow ab-note-eyebrow">{data.eyebrow}</span> : null}
      <h2 className="ab-note-heading">
              {data.headingBefore}
              {data.headingHighlight ? <span className="hand-highlight">{data.headingHighlight}</span> : null}
            </h2>
      {data.paragraphs.map((paragraph: AudiobookNoteParagraph, index) => (
              <p key={index} className={paragraph.big ? 'ab-big' : undefined}>
          {paragraph.highlight
            ? sliceMarked(paragraph.text, paragraph.highlight, paragraph.text.length)
            : paragraph.text}
              </p>
            ))}
      {(data.photoName || data.photoCaption) && (
        <div className="ab-note-by">
          {data.photoName ? <b>{data.photoName}</b> : null}
          {data.photoCaption ? <span>{data.photoCaption}</span> : null}
        </div>
      )}
    </>
  )

  return (
    <section className="ab-note" id="note" aria-label={data.eyebrow || 'A note from the author'}>
      <div ref={trackRef} className="ab-note-track" style={trackStyle}>
        <div ref={stageRef} className={`ab-note-stage is-${reduced ? 'before' : mode}`}>
          <div className="ab-wrap ab-note-grid">
            <div className="ab-note-media">
              {videoUrl ? (
                <>
                  <video
                    ref={videoRef}
                    className="ab-note-video"
                    src={videoUrl}
                    autoPlay
                    muted={muted}
                    loop
                    playsInline
                    preload="auto"
                    controls={false}
                    aria-label="Audiobook launch video"
                  />
                  <button
                    type="button"
                    className="ab-note-mute"
                    onClick={() => {
                      const next = !muted
                      setMuted(next)
                      const el = videoRef.current
                      if (el) {
                        el.muted = next
                        if (!next) void el.play().catch(() => {})
                      }
                    }}
                    aria-label={muted ? 'Unmute video' : 'Mute video'}
                  >
                    {muted ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M11 5L6 9H2v6h4l5 4V5z" />
                        <path d="M23 9l-6 6M17 9l6 6" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M11 5L6 9H2v6h4l5 4V5z" />
                        <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
                      </svg>
                    )}
                  </button>
                </>
              ) : (
                <div className="ab-note-media-empty" aria-hidden="true" />
              )}
            </div>

            <div className="ab-note-copy" aria-live="polite">
              <div ref={typeWrapRef} className={`ab-note-type${reduced ? ' is-reduced' : ''}`}>
                <div ref={typeInnerRef} className="ab-note-type-inner">
                  {reduced ? fullCopy : rendered}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
