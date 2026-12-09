import { useRef } from 'react'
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

/** Free preview card. Also owns the floating listen bar, which shares the same player. */
export function PreviewPlayer({ data }: { data: AudiobookPreviewData }) {
  const platforms = data.platforms
  const player = usePreviewPlayer(data.audioUrl, data.seconds)
  const { pos, dur, playing, toggle, seek, analyserRef } = player
  const heights = useWaveform(data.audioUrl, BAR_HEIGHTS)
  const progress = dur ? pos / dur : 0
  const waveRef = useRef<HTMLDivElement>(null)
  useLiveBars(waveRef, analyserRef, playing, progress)
  const cardClass = ['ab-pcard', playing ? 'ab-playing' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <>
    <section className="ab-sec ab-center" id="preview">
      <div className="ab-wrap">
        <SectionHeading
          eyebrow={data.eyebrow}
          before={data.headingBefore}
          highlight={data.headingHighlight}
        />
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
          <div className="ab-ptimes">
            <span>{formatTime(pos)}</span>
            <span>{formatTime(dur)}</span>
          </div>
          </div>
        </div>
      </div>
    </section>
    <StickyListenBar
      data={data}
      platforms={platforms}
      playing={playing}
      onToggle={toggle}
      watchId="audiobook-hero"
    />
    </>
  )
}
