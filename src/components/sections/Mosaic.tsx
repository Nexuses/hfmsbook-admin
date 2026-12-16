import { useMemo, useState, type MouseEvent } from 'react'
import { MOSAIC_COLS, MOSAIC_HEADING, type MosaicPhoto } from '../../data/mosaic'
import { useModal } from '../../context/ModalContext'
import { cmsHeadingPick, hasCmsText } from '../../lib/cms/cmsText'
import { revealDelay, revealStagger } from '../../utils/reveal'

function MosaicPlayIcon() {
  return (
    <span className="mosaic-play" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M9 6.5v11l9-5.5-9-5.5z" />
      </svg>
    </span>
  )
}

function chunkPhotos(photos: MosaicPhoto[], columns = 6): MosaicPhoto[][] {
  const cols: MosaicPhoto[][] = Array.from({ length: columns }, () => [])
  photos.forEach((photo, index) => {
    cols[index % columns].push(photo)
  })
  return cols.filter((column) => column.length > 0)
}

export type MosaicCmsData = {
  heading?: {
    titleLead?: string
    titleHighlight?: string
    lede?: string
  }
  photos?: Array<{
    id?: string
    src?: string
    alt?: string
    youtubeId?: string
  }>
}

export function Mosaic({ cmsData }: { cmsData?: MosaicCmsData } = {}) {
  const { openYoutubeVideo } = useModal()
  const [cursorHint, setCursorHint] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  })

  const headingData = (cmsData?.heading || {}) as Record<string, unknown>
  const heading = {
    titleLead: cmsHeadingPick(headingData, 'titleLead', MOSAIC_HEADING.titleLead),
    titleHighlight: cmsHeadingPick(headingData, 'titleHighlight', MOSAIC_HEADING.titleHighlight),
    lede: cmsHeadingPick(headingData, 'lede', MOSAIC_HEADING.lede),
  }
  const showTitle = hasCmsText(heading.titleLead, heading.titleHighlight)

  const cmsPhotos = cmsData?.photos
  const columns = useMemo(() => {
    if (!Array.isArray(cmsPhotos)) return MOSAIC_COLS
    const photos = cmsPhotos
      .map((photo) => ({
        src: photo.src || '',
        alt: photo.alt || '',
        youtubeId: photo.youtubeId || '',
      }))
      .filter((photo) => photo.src || photo.youtubeId)
    return chunkPhotos(photos)
  }, [cmsPhotos])

  const showCursorHint = (event: MouseEvent<HTMLElement>) => {
    setCursorHint({
      x: event.clientX,
      y: event.clientY,
      visible: true,
    })
  }

  const moveCursorHint = (event: MouseEvent<HTMLElement>) => {
    setCursorHint((current) =>
      current.visible
        ? {
            x: event.clientX,
            y: event.clientY,
            visible: true,
          }
        : current,
    )
  }

  const hideCursorHint = () => {
    setCursorHint((current) => ({ ...current, visible: false }))
  }

  return (
    <section className="mosaic-section post-scroll-reveal" id="mosaic">
      <div className="mosaic-heading">
        {showTitle ? (
          <h2 className="display reveal reveal-from-bottom">
            {heading.titleLead ? (
              <span className="heading-lead" data-cms-path="heading.titleLead">
                {heading.titleLead}
              </span>
            ) : null}
            {heading.titleHighlight ? (
              <span className="hand-highlight" data-cms-path="heading.titleHighlight">
                {heading.titleHighlight}
              </span>
            ) : null}
          </h2>
        ) : null}
        {heading.lede ? (
          <p className="lede reveal reveal-from-bottom" style={revealDelay(80)} data-cms-path="heading.lede">
            {heading.lede}
          </p>
        ) : null}
      </div>

      <div className="mosaic-grid" onMouseLeave={hideCursorHint}>
        {columns.map((column, columnIndex) => (
          <div key={columnIndex} className="mosaic-col">
            {column.map((photo, photoIndex) => (
              <button
                key={`${photo.youtubeId}-${photoIndex}`}
                type="button"
                className="mosaic-photo mosaic-photo-link reveal reveal-from-bottom"
                aria-label={photo.alt}
                style={revealStagger(columnIndex * 3 + photoIndex, 40, 100)}
                onMouseEnter={showCursorHint}
                onMouseMove={moveCursorHint}
                onMouseLeave={hideCursorHint}
                onClick={() => openYoutubeVideo(photo.youtubeId, photo.alt)}
              >
                <img src={photo.src} alt="" loading="lazy" />
                <MosaicPlayIcon />
              </button>
            ))}
          </div>
        ))}
      </div>

      {cursorHint.visible ? (
        <span
          className="mosaic-cursor-hint hand-highlight"
          style={{ left: cursorHint.x, top: cursorHint.y }}
          aria-hidden="true"
        >
          Watch video
        </span>
      ) : null}
    </section>
  )
}
