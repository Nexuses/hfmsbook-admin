import type { AudiobookPlatform } from '@/data/audiobook'
import { PlatformIcon } from './PlatformIcons'

type PlatformLinksProps = {
  platforms: AudiobookPlatform[]
  id?: string
}

/** The row of "Listen on Spotify / Audible / ..." pills. Used in the hero, preview and closing CTA. */
export function PlatformLinks({ platforms, id }: PlatformLinksProps) {
  return (
    <div className="ab-plats" id={id}>
      {platforms.map((platform) => (
        <a
          key={platform.name}
          className="ab-plat"
          href={platform.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <PlatformIcon name={platform.icon} />
          {platform.name}
        </a>
      ))}
    </div>
  )
}
