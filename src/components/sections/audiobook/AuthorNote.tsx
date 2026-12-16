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

/** Only body copy is typed — badge + title stay fixed and slide in separately. */
function buildTypeBlocks(data: AudiobookData['note']): TypeBlock[] {
  const blocks: TypeBlock[] = []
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

/** Author note: fixed video left, badge/title slide up, body scroll-types with fade-in. */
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
  const shiftYRef = useRef(0)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [progress, setProgress] = useState(0)
  const [mode, setMode] = useState<PinMode>('before')
  const [reduced, setReduced] = useState(false)
  const [muted, setMuted] = useState(true)

  const typeBlocks = useMemo(() => buildTypeBlocks(data), [data])
  const totalChars = useMemo(
    () => Math.max(1, typeBlocks.reduce((sum, block) => sum + blockLength(block) + 2, 0)),
    [typeBlocks],
  )
  const done = progress >= 0.999
  const visibleChars = reduced ? totalChars : Math.min(totalChars, Math.floor(progress * totalChars))

  // Badge + title: slide up once the section pins (always fully visible, never typed).
  const headIn = reduced || mode !== 'before' || progress > 0.002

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
      if (nextProgress <= 0.001 || nextProgress >= 0.999) {
        applyDisplay(nextProgress)
      } else {
        queueSmooth()
      }
    }

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }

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

  // Keep the blinking caret in view while typing OR erasing (like a backspace caret).
  useLayoutEffect(() => {
    const inner = typeInnerRef.current
    const wrap = typeWrapRef.current
    if (!inner) return

    if (reduced) {
      shiftYRef.current = 0
      inner.style.transform = ''
      return
    }
    if (!wrap) return

    const view = Math.max(1, wrap.clientHeight)
    const caret = caretRef.current
    let target = 0

    if (caret) {
      // Measure in screen space, then convert back through the current shift so
      // scroll-up erase moves the caret up with the text (not stuck at the bottom).
      const wrapRect = wrap.getBoundingClientRect()
      const caretRect = caret.getBoundingClientRect()
      const caretBottom = caretRect.bottom - wrapRect.top + shiftYRef.current
      target = Math.max(0, caretBottom - view + 48)
    } else if (visibleChars >= totalChars || done) {
      target = Math.max(0, inner.scrollHeight - view + 24)
    } else if (visibleChars > 2) {
      target = Math.max(0, inner.scrollHeight - view + 48)
    }

    const maxShift = Math.max(0, inner.scrollHeight - view + 24)
    target = Math.min(target, maxShift)
    shiftYRef.current = target
    inner.style.transform = target > 0.5 ? `translateY(-${target}px)` : ''
  }, [visibleChars, reduced, progress, totalChars, done])

  const trackStyle = {
    ['--ab-note-track' as string]: `${Math.round(Math.max(420, Math.min(820, 280 + totalChars * 0.5)))}vh`,
  }

  // Precompute takes so the caret stays inline (never a lone flex row under the byline).
  const takes: number[] = []
  {
    let remaining = visibleChars
    for (let i = 0; i < typeBlocks.length; i++) {
      const len = blockLength(typeBlocks[i])
      const take = Math.max(0, Math.min(len, remaining))
      takes.push(take)
      remaining -= take
      if (take >= len) remaining = Math.max(0, remaining - 2)
    }
  }

  let caretBlock = -1
  if (!reduced && visibleChars > 0) {
    for (let i = 0; i < typeBlocks.length; i++) {
      const len = blockLength(typeBlocks[i])
      if (takes[i] > 0 && takes[i] < len) {
        caretBlock = i
        break
      }
    }
    // Between blocks while erasing/typing: park caret at the end of the last visible block.
    if (caretBlock < 0) {
      for (let i = typeBlocks.length - 1; i >= 0; i--) {
        if (takes[i] > 0) {
          caretBlock = i
          break
        }
      }
    }
  }

  const rendered: ReactNode[] = []

  for (let i = 0; i < typeBlocks.length; i++) {
    const block = typeBlocks[i]
    const len = blockLength(block)
    const take = takes[i]
    if (take <= 0 && i !== caretBlock) continue

    const showCursor = i === caretBlock
    const blockOpacity = reduced ? 1 : 0.1 + 0.9 * clamp(take / Math.max(1, len))
    const caret = showCursor ? (
      <span ref={caretRef} className="ab-note-caret" aria-hidden="true" />
    ) : null

    if (block.kind === 'p') {
      rendered.push(
        <p
          key={`p-${i}`}
          className={block.big ? 'ab-big' : undefined}
          style={{ opacity: blockOpacity }}
        >
          {sliceMarked(block.text, block.highlight, take)}
          {caret}
        </p>,
      )
      continue
    }

    const nameTake = Math.min(block.name.length, take)
    const captionTake = Math.max(0, take - block.name.length - (block.name ? 1 : 0))
    // Caret must live inside the last text node — name/caption are display:block, so a
    // sibling caret would drop onto the next line (e.g. under "Sampark F").
    rendered.push(
      <div key={`b-${i}`} className="ab-note-by" style={{ opacity: blockOpacity }}>
        {nameTake > 0 ? (
          <b>
            {block.name.slice(0, nameTake)}
            {showCursor && captionTake <= 0 ? caret : null}
          </b>
        ) : null}
        {captionTake > 0 ? (
          <span>
            {block.caption.slice(0, captionTake)}
            {showCursor ? caret : null}
          </span>
        ) : null}
        {showCursor && nameTake <= 0 && captionTake <= 0 ? caret : null}
      </div>,
    )
  }

  const heading =
    data.headingBefore?.trim() || data.headingHighlight?.trim() ? (
      <h2 className="ab-note-heading">
        {data.headingBefore?.trim() ? (
          <span className="heading-lead" data-cms-path="headingBefore">
            {data.headingBefore}
          </span>
        ) : null}
        {data.headingHighlight?.trim() ? (
          <span className="hand-highlight" data-cms-path="headingHighlight">
            {data.headingHighlight}
          </span>
        ) : null}
      </h2>
    ) : null

  const bodyFull = (
    <>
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

  const videoUrl = data.videoUrl?.trim() || ''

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
              <div
                className={`ab-note-head${headIn ? ' is-in' : ''}${reduced ? ' is-reduced' : ''}`}
              >
                {data.eyebrow ? <span className="ab-eyebrow ab-note-eyebrow">{data.eyebrow}</span> : null}
                {heading}
              </div>

              <div ref={typeWrapRef} className={`ab-note-type${reduced ? ' is-reduced' : ''}`}>
                <div ref={typeInnerRef} className="ab-note-type-inner">
                  {reduced ? bodyFull : rendered}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
