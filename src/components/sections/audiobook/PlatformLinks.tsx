import { Fragment } from 'react'
import type { AudiobookPlatform } from '@/data/audiobook'
import { PlatformIcon } from './PlatformIcons'

type PlatformLinksProps = {
  platforms: AudiobookPlatform[]
  id?: string
  /** Start a new line after this many pills (the hero shows 3, then the rest below). */
  firstRow?: number
}

/** The row of "Listen on Spotify / Audible / ..." pills. Used in the hero, preview and closing CTA. */
export function PlatformLinks({ platforms, id, firstRow }: PlatformLinksProps) {
  return (
    <div className="ab-plats" id={id}>
      {platforms.map((platform, index) => (
        <Fragment key={platform.name}>
          <a className="ab-plat" href={platform.url} target="_blank" rel="noopener noreferrer">
            <PlatformIcon name={platform.icon} />
            {platform.name}
          </a>
          {firstRow && index === firstRow - 1 && platforms.length > firstRow ? (
            <span className="ab-plats-break" aria-hidden="true" />
          ) : null}
        </Fragment>
      ))}
    </div>
  )
}
