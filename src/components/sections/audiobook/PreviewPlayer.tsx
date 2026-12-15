import { useRef, type ReactNode } from 'react'
import type { AudiobookPreviewData } from '@/data/audiobook'
import { PlayPauseIcon } from './PlatformIcons'
import { SectionHeading } from './SectionHeading'
import { StickyListenBar } from './StickyListenBar'
import { useLiveBars } from './useLiveBars'
import { useWaveform } from './useWaveform'
import { formatTime, usePreviewPlayer } from './usePreviewPlayer'

const BAR_COUNT = 64
// Rounded so the server and browser render exactly the same number.
const BAR_HEIGHTS = Array.from({ length: BAR_COUNT }, (_, i) =>
  Math.round(
    Math.min(100, (Math.abs(Math.sin(i * 0.5) * 0.55 + Math.sin(i * 0.17) * 0.35) + 0.2) * 100),
  ),
)

/** The section frame (heading + wrapper), or nothing extra when the card sits inside the hero. */
function Shell({ embedded, data, children }: { embedded: boolean; data: AudiobookPreviewData; children: ReactNode }) {
  if (embedded) return <>{children}</>
  return (
    <section className="ab-sec ab-center" id="preview">
      <div className="ab-wrap">
        <SectionHeading eyebrow={data.eyebrow} before={data.headingBefore} highlight={data.headingHighlight} />
        {children}
      </div>
    </section>
  )
}

type AlbumArt = { image: string; alt: string }

/* Ring sits on the outer edge of the play button (no gap between circles). */
const RING_R = 44.5
const RING_C = 2 * Math.PI * RING_R

/** Free preview card. Also owns the floating listen bar, which shares the same player.
 *  With `album`, renders the hero's album-art card: cover + circular duration ring (no soundwave). */
export function PreviewPlayer({
  data,
  embedded = false,
  album,
}: {
  data: AudiobookPreviewData
  embedded?: boolean
  album?: AlbumArt
}) {
  const platforms = data.platforms
  const player = usePreviewPlayer(data.audioUrl, data.seconds)
  const { pos, dur, playing, toggle, seek, analyserRef } = player
  const heights = useWaveform(data.audioUrl, BAR_HEIGHTS)
  const progress = dur ? pos / dur : 0
  const waveRef = useRef<HTMLDivElement>(null)
  useLiveBars(waveRef, analyserRef, playing, progress)
  const cardClass = ['ab-pcard', embedded ? 'ab-pcard-embed' : '', playing ? 'ab-playing' : '']
    .filter(Boolean)
    .join(' ')

  const wave = (
    <>
      <div
        ref={waveRef}
        className="ab-pwave"
        role="slider"
        tabIndex={0}
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.round(dur)}
        aria-valuenow={Math.round(pos)}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          seek((event.clientX - rect.left) / rect.width)
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') seek(progress + 0.05)
          if (event.key === 'ArrowLeft') seek(progress - 0.05)
        }}
      >
        {heights.map((height, index) => (
          <i
            key={index}
            className={index / BAR_COUNT < progress ? 'ab-on' : undefined}
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </>
  )
  const times = (
    <div className="ab-ptimes">
      <span>{formatTime(pos)}</span>
      <span>{formatTime(dur)}</span>
    </div>
  )

  const listenBar = (
    <StickyListenBar
      data={data}
      platforms={platforms}
      playing={playing}
      onToggle={toggle}
      watchId="audiobook-hero"
    />
  )

  if (album) {
    const ringOffset = RING_C * (1 - Math.min(1, Math.max(0, progress)))
    return (
      <>
        <div className={['ab-album', playing ? 'ab-playing' : ''].filter(Boolean).join(' ')}>
          <div className="ab-album-art">
            {album.image ? <img src={album.image} alt={album.alt} /> : null}
            <div className="ab-album-overlay">
              <div className={`ab-album-dial${playing ? ' is-playing' : ''}`}>
                <svg className="ab-album-ring" viewBox="0 0 100 100" aria-hidden="true">
                  <circle className="ab-album-ring-track" cx="50" cy="50" r={RING_R} />
                  <circle
                    className="ab-album-ring-progress"
                    cx="50"
                    cy="50"
                    r={RING_R}
                    strokeDasharray={RING_C}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <button
                  type="button"
                  className="ab-album-play"
                  onClick={toggle}
                  aria-label={playing ? 'Pause preview' : 'Play preview'}
                >
                  <PlayPauseIcon playing={playing} />
                </button>
                <button
                  type="button"
                  className="ab-album-seek"
                  aria-label="Seek preview"
                  onClick={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect()
                    const x = event.clientX - rect.left - rect.width / 2
                    const y = event.clientY - rect.top - rect.height / 2
                    // 12 o'clock = 0, clockwise progress.
                    let angle = Math.atan2(x, -y)
                    if (angle < 0) angle += Math.PI * 2
                    seek(angle / (Math.PI * 2))
                  }}
                />
              </div>
            </div>
          </div>
        </div>
        {listenBar}
      </>
    )
  }

  return (
    <>
    <Shell embedded={embedded} data={data}>
        <div className={cardClass}>
          <div className="ab-pcover" aria-hidden="true">
            <img src={data.coverImage} alt="" />
          </div>
          <div className="ab-pmain">
          <div className="ab-ptop">
            <div>
              <small>{data.cardLabel}</small>
              <strong>{data.cardTitle}</strong>
              {data.cardSubtitle ? <em>{data.cardSubtitle}</em> : null}
            </div>
            <div className="ab-pctrl">
              <button
                type="button"
                className="ab-pskip"
                onClick={() => seek((pos - 10) / dur)}
                aria-label="Back 10 seconds"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M11 6v12L2.5 12zM21 6v12l-8.5-6z" />
                </svg>
              </button>
              <button
                type="button"
                className="ab-pbtn"
                onClick={toggle}
                aria-label={playing ? 'Pause preview' : 'Play preview'}
              >
                <PlayPauseIcon playing={playing} />
              </button>
              <button
                type="button"
                className="ab-pskip"
                onClick={() => seek((pos + 10) / dur)}
                aria-label="Forward 10 seconds"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M13 6v12l8.5-6zM3 6v12l8.5-6z" />
                </svg>
              </button>
            </div>
          </div>
          {wave}
          {times}
          </div>
        </div>
    </Shell>
    {listenBar}
    </>
  )
}
