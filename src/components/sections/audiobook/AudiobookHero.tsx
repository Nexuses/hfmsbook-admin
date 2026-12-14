import type { AudiobookHeroData } from '@/data/audiobook'
import { useAudiobookPlayer } from './AudiobookPlayerContext'
import { PlatformLinks } from './PlatformLinks'
import { PreviewPlayer } from './PreviewPlayer'

export function AudiobookHero({ data }: { data: AudiobookHeroData }) {
  const { heroPlayer } = useAudiobookPlayer()
  return (
    <section className="ab-hero" id="audiobook-hero">
      <div className="ab-wrap">
        <div className="ab-hero-in">
          {data.coverImage || heroPlayer ? (
            <div className="ab-hero-left">
              {heroPlayer ? (
                <PreviewPlayer
                  data={heroPlayer}
                  embedded
                  album={{ image: data.coverImage || heroPlayer.coverImage, alt: data.coverAlt }}
                />
              ) : data.coverImage ? (
                <div className="ab-book">
                  <div className="ab-book-3d">
                    <img className="ab-book-front" src={data.coverImage} alt={data.coverAlt} />
                    <span className="ab-book-pages" aria-hidden="true" />
                  </div>
                  <span className="ab-book-shadow" aria-hidden="true" />
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="ab-hero-copy">
            <span className="ab-eyebrow">{data.eyebrow}</span>
            {/* Same heading style as the home page: bold lead line, handwritten text on the yellow brush */}
            <h1 className="display">
              {data.titleLine1}
              <span className="hand-highlight">{data.titleLine2}</span>
            </h1>
            <p className="ab-tag">{data.tagline}</p>
            <p className="ab-by">
              {data.byPrefix} <b>{data.author}</b> &nbsp;&middot;&nbsp; {data.narrator}
            </p>
            <div className="ab-lab">{data.listenLabel}</div>
            <PlatformLinks platforms={data.platforms} firstRow={3} />
          </div>
        </div>
      </div>
    </section>
  )
}
