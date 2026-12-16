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
            {data.eyebrow?.trim() ? (
              <span className="ab-eyebrow" data-cms-path="eyebrow">
                {data.eyebrow}
              </span>
            ) : null}
            {/* Same heading style as the home page: bold lead line, handwritten text on the yellow brush */}
            {data.titleLine1?.trim() || data.titleLine2?.trim() ? (
              <h1 className="display">
                {data.titleLine1?.trim() ? (
                  <span className="heading-lead" data-cms-path="titleLine1">
                    {data.titleLine1}
                  </span>
                ) : null}
                {data.titleLine2?.trim() ? (
                  <span className="hand-highlight" data-cms-path="titleLine2">
                    {data.titleLine2}
                  </span>
                ) : null}
              </h1>
            ) : null}
            {data.tagline?.trim() ? (
              <p className="ab-tag" data-cms-path="tagline">
                {data.tagline}
              </p>
            ) : null}
            <p className="ab-by">
              {data.byPrefix ? <span data-cms-path="byPrefix">{data.byPrefix}</span> : null}{' '}
              {data.author ? <b data-cms-path="author">{data.author}</b> : null}
              {data.narrator ? (
                <>
                  {' '}
                  &nbsp;&middot;&nbsp; <span data-cms-path="narrator">{data.narrator}</span>
                </>
              ) : null}
            </p>
            {data.listenLabel?.trim() ? (
              <div className="ab-lab" data-cms-path="listenLabel">
                {data.listenLabel}
              </div>
            ) : null}
            <PlatformLinks platforms={data.platforms} firstRow={3} />
          </div>
        </div>
      </div>
    </section>
  )
}
