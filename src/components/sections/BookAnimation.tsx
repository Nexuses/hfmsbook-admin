import { useMemo, useRef, type CSSProperties } from 'react'
import { BookFlipbookEmbed, type BookFlipbookHandle } from './book/BookFlipbookEmbed'
import { FEATURES } from '@/data/site'
import {
  buildFlipbookPageImages,
  resolveBookAnimationData,
  type BookAnimationCmsData,
} from '@/lib/cms/bookDefaults'
import { useBookAnimation } from '../../hooks/useBookAnimation'

export function BookAnimation({ cmsData }: { cmsData?: BookAnimationCmsData } = {}) {
  const rootRef = useRef<HTMLElement>(null)
  const flipbookRef = useRef<BookFlipbookHandle>(null)
  const data = useMemo(() => resolveBookAnimationData(cmsData), [cmsData])
  const pageImages = useMemo(() => buildFlipbookPageImages(data), [data])
  const spreadCount = Math.max(1, data.panels.length)
  const flipbookPageCount = 1 + spreadCount * 2
  // Desktop scroll distance proportional to panel count (4 panels ≈ 860vh). Mobile uses height:auto via CSS.
  const trackHeightVh = Math.max(860, 200 + spreadCount * 165)

  useBookAnimation(rootRef, flipbookRef, { spreadCount, pageImages, pageCount: flipbookPageCount })

  return (
    <section className="hf-book-anim" id="book" data-hf-book aria-label="Humans First book experience" ref={rootRef}>
      <div
        className="hf-track"
        id="hf-track"
        style={{ ['--hf-track-vh' as string]: `${trackHeightVh}vh`, height: 'var(--hf-track-vh)' }}
      >
        <div className="hf-stage">
          <div className="hf-hairline" id="hf-hairline" aria-hidden="true" />

          <div className="hf-visual" id="hf-visual">
            <div className="hf-approach-line" id="hf-approach-line" aria-hidden="true" />
            <div className="hf-approach-line" id="hf-approach-link" aria-hidden="true" />
            <div className="hf-approach-dot" id="hf-approach-dot" aria-hidden="true" />
            <div className="hf-circle" id="hf-circle" aria-hidden="true" />

            <div className="hf-book-scene" id="hf-bookScene">
              <div className="hf-flipbook-embed" id="hf-flipbook">
                <BookFlipbookEmbed
                  key={`flipbook-${flipbookPageCount}-${data.panels.map((p) => p.id).join('-')}`}
                  ref={flipbookRef}
                  pageImages={pageImages}
                  pageCount={flipbookPageCount}
                />
              </div>

              <button
                className="hf-cta"
                id="hf-cta"
                type="button"
                hidden={!FEATURES.bookWhatItIs}
                aria-hidden={!FEATURES.bookWhatItIs}
                tabIndex={FEATURES.bookWhatItIs ? 0 : -1}
              >
                <span className="dot" />
                {data.ctaLabel}
              </button>
            </div>

            <button className="hf-flip-btn" id="hf-flipBtn" type="button" aria-label="Tap to flip the book">
              Tap to Flip
            </button>
          </div>

          <span className="hf-book-tap-badge" id="hfBookTapBadge" aria-hidden="true">
            <span className="hf-book-tap-dot" aria-hidden="true" />
            <span className="hf-book-tap-label">
              Tap on the Book
              <br />
              to Learn More
            </span>
          </span>

          <p className="hf-tap-hint is-prominent" id="hf-tapHint" aria-hidden="true">
            <span className="hf-tap-icon" aria-hidden="true" />
            {data.tapHint}
          </p>

          <div className="hf-blocks" id="hf-blocks" hidden={!FEATURES.bookWhatItIs} aria-hidden={!FEATURES.bookWhatItIs}>
            {FEATURES.bookWhatItIs
              ? data.blocks.map((block) => (
                  <div key={block.id} className="hf-block">
                    <div className="hf-ico">
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d={block.iconPath} />
                      </svg>
                    </div>
                    <h3>{block.title}</h3>
                    <p>{block.body}</p>
                  </div>
                ))
              : null}
          </div>

          <div className="hf-copy">
            {data.panels.map((panel, index) => (
              <div key={panel.id} className="hf-panel" data-index={index + 1}>
                <div className="hf-panel-stack">
                  <span className="hf-panel-num" aria-hidden="true">
                    {panel.number}
                  </span>
                  <div className="hf-panel-band">
                    <span>{panel.section}</span>
                  </div>
                  <h3 className="hf-panel-title">{panel.title}</h3>
                  {panel.quote ? (
                    <p className="hf-panel-quote">
                      <span className="hand-highlight">&ldquo;{panel.quote}&rdquo;</span>
                    </p>
                  ) : null}
                  <p className="hf-panel-body">{panel.body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="hf-hero-cap reveal reveal-from-bottom" id="hf-heroCap">
            <h2>{data.heroCap}</h2>
          </div>

          <div className="hf-cue reveal reveal-from-bottom" id="hf-cue" style={{ '--reveal-delay': '120ms' } as CSSProperties}>
            Scroll to explore
          </div>
        </div>
      </div>
    </section>
  )
}
