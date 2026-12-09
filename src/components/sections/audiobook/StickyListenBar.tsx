import { useEffect, useState } from 'react'
import type { AudiobookData } from '@/data/audiobook'
import { PlatformIcon, PlayPauseIcon } from './PlatformIcons'

type StickyListenBarProps = {
  data: AudiobookData['preview']
  platforms: AudiobookData['platforms']
  playing: boolean
  onToggle: () => void
  /** id of the hero section: the bar appears once it scrolls out of view. */
  watchId: string
}

export function StickyListenBar({ data, platforms, playing, onToggle, watchId }: StickyListenBarProps) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const target = document.getElementById(watchId)
    if (!target) {
      // No hero on this page: keep the bar visible.
      const frame = requestAnimationFrame(() => setVisible(true))
      return () => cancelAnimationFrame(frame)
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting), {
      threshold: 0,
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [watchId])

  return (
    <div className={`ab-bar${visible ? ' ab-on' : ''}`}>
      <button
        type="button"
        className="ab-pp"
        onClick={onToggle}
        aria-label={playing ? 'Pause preview' : 'Play preview'}
      >
        <PlayPauseIcon playing={playing} />
      </button>
      <div className="ab-tx">
        <small>{data.barLabel}</small>
        <strong>{data.barTitle}</strong>
      </div>
      <div className="ab-ico">
        {platforms.map((platform) => (
          <a
            key={platform.name}
            href={platform.url}
            target="_blank"
            rel="noopener noreferrer"
            title={`Listen on ${platform.name}`}
            aria-label={`Listen on ${platform.name}`}
          >
            <PlatformIcon name={platform.icon} />
          </a>
        ))}
      </div>
    </div>
  )
}
