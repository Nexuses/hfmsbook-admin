import Head from 'next/head'
import Link from 'next/link'
import { EventRecapGallery } from '@/components/sections/event-recap/EventRecapGallery'
import { EventRecapSlideshow } from '@/components/sections/event-recap/EventRecapSlideshow'
import { CITIES } from '@/data/cities'
import { EVENT_RECAP_HEADING, type EventRecap } from '@/data/eventRecaps'

interface EventRecapPageProps {
  recap: EventRecap
}

function getSlideshowImages(recap: EventRecap): string[] {
  if (recap.gallery.length > 0) return recap.gallery.slice(0, 8)
  const city = CITIES.find((item) => item.city === recap.city)
  return city?.cardImage ? [city.cardImage] : []
}

export function EventRecapPage({ recap }: EventRecapPageProps) {
  const title = `Inside ${recap.city} Event — The Humans First Series`
  const slideshowImages = getSlideshowImages(recap)
  const city = CITIES.find((item) => item.city === recap.city)
  const dateDisplay = recap.dateDisplay ?? city?.dateDisplay
  const venue = recap.venue ?? city?.venue
  const theme = recap.theme ?? city?.theme
  const metaLine = [dateDisplay, venue ? `${venue}, ${recap.city}` : recap.city]
    .filter(Boolean)
    .join(' · ')
  const backHref = city ? '/#cities-cards' : '/#cities-events'
  const backLabel = city ? 'All Cities' : 'The World Tour'

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta
          name="description"
          content={
            recap.youtubeId
              ? `Recap of the Humans First Series event in ${recap.city}: aftermovie and event glimpses.`
              : `Recap of the Humans First Series event in ${recap.city}: event glimpses.`
          }
        />
      </Head>

      <main id="top" className="event-recap-page">
        <section className="event-recap-hero" aria-label={`${recap.city} event recap`}>
          <div className="event-recap-wrap event-recap-wrap--wide">
            <Link href={backHref} className="event-recap-back">
              <span aria-hidden="true">←</span>
              {backLabel}
            </Link>
            <div className="event-recap-hero-grid">
              <div className="event-recap-hero-copy">
                <p className="event-recap-eyebrow">{EVENT_RECAP_HEADING.eyebrow}</p>
                <h1 className="event-recap-title">
                  {EVENT_RECAP_HEADING.titleLead} {recap.city}{' '}
                  <span className="event-recap-title-event">Event</span>
                </h1>
                <p className="event-recap-meta">{metaLine}</p>
                {theme ? (
                  <p className="event-recap-question">
                    <span className="hand-highlight">&ldquo;{theme}&rdquo;</span>
                  </p>
                ) : null}
                <p className="event-recap-note">{recap.recapNote ?? EVENT_RECAP_HEADING.heroNote}</p>
              </div>
              <EventRecapSlideshow city={recap.city} images={slideshowImages} />
            </div>
          </div>
        </section>

        {recap.youtubeId ? (
          <section id="aftermovie" className="event-recap-section event-recap-video-section" aria-label={`${recap.city} aftermovie`}>
            <div className="event-recap-wrap">
              <h2 className="event-recap-section-title">
                {EVENT_RECAP_HEADING.videoTitleLead} {EVENT_RECAP_HEADING.videoTitleHighlight}
              </h2>
              <p className="event-recap-section-lede">
                A short film from the {recap.city} evening.
              </p>
              <div className="event-recap-video-frame">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${recap.youtubeId}?rel=0`}
                  title={`${recap.city} event aftermovie`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            </div>
          </section>
        ) : null}

        {recap.mediaCoverage && recap.mediaCoverage.length > 0 ? (
          <section
            className="event-recap-section event-recap-media-section"
            aria-label={`${recap.city} media coverage`}
          >
            <div className="event-recap-wrap event-recap-wrap--wide">
              <h2 className="event-recap-section-title">{EVENT_RECAP_HEADING.mediaTitle}</h2>
              <div className="event-recap-media-list">
                {recap.mediaCoverage.map((item) => (
                  <a
                    key={item.url}
                    className="event-recap-media-card"
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <div className="event-recap-media-card-top">
                      <img src={item.logo} alt="" className="event-recap-media-logo" />
                      <time className="event-recap-media-date" dateTime={item.dateTime}>
                        {item.date}
                      </time>
                    </div>
                    <h3 className="event-recap-media-headline">{item.headline}</h3>
                    <p className="event-recap-media-excerpt">{item.excerpt}</p>
                    <span className="event-recap-media-cta">
                      Read on {item.name}
                      <span aria-hidden="true"> →</span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {recap.feature ? (
          <section className="event-recap-section event-recap-feature" aria-label={recap.feature.title}>
            <div className="event-recap-wrap">
              <h2 className="event-recap-section-title">{recap.feature.title}</h2>
              <p className="event-recap-feature-body">{recap.feature.body}</p>
              <a
                className="btn event-recap-feature-cta"
                href={recap.feature.ctaUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {recap.feature.ctaLabel}
                <span aria-hidden="true">&nbsp;→</span>
              </a>
              {recap.feature.youtubeId ? (
                <div className="event-recap-video-frame">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${recap.feature.youtubeId}?rel=0`}
                    title={recap.feature.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    loading="lazy"
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                  />
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        <section className="event-recap-section event-recap-gallery-section" aria-label={`${recap.city} event glimpses`}>
          <div className="event-recap-wrap event-recap-wrap--wide">
            <h2 className="event-recap-section-title">
              {EVENT_RECAP_HEADING.galleryTitleLead} {EVENT_RECAP_HEADING.galleryTitleHighlight}
            </h2>
            {recap.gallery.length > 0 ? (
              <EventRecapGallery city={recap.city} images={recap.gallery} />
            ) : (
              <p className="event-recap-gallery-empty">{EVENT_RECAP_HEADING.galleryEmpty}</p>
            )}
          </div>
        </section>
      </main>
    </>
  )
}
