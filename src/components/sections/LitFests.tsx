import { useEffect, useRef } from 'react'
import {
  LEGACY_FEST_IMAGES,
  LIT_FESTS,
  LIT_FESTS_HEADING,
  mapsUrl,
  type LitFest,
  type LitFestsCmsData,
} from '../../data/litFests'
import { cmsHeadingPick, hasCmsText } from '../../lib/cms/cmsText'

function resolve(cmsData?: LitFestsCmsData) {
  const headingData = (cmsData?.heading || {}) as Record<string, unknown>
  return {
    heading: {
      titleLead: cmsHeadingPick(headingData, 'titleLead', LIT_FESTS_HEADING.titleLead),
      titleHighlight: cmsHeadingPick(headingData, 'titleHighlight', LIT_FESTS_HEADING.titleHighlight),
      lede: cmsHeadingPick(headingData, 'lede', LIT_FESTS_HEADING.lede),
    },
    festivals: (Array.isArray(cmsData?.festivals) ? cmsData.festivals : LIT_FESTS).map((fest) =>
      LEGACY_FEST_IMAGES[fest.image] ? { ...fest, image: LEGACY_FEST_IMAGES[fest.image] } : fest,
    ),
  }
}

function LitFestHeading({
  heading,
  titleId,
  handClass,
  ledeClass,
}: {
  heading: { titleLead: string; titleHighlight: string; lede: string }
  titleId: string
  handClass: string
  ledeClass: string
}) {
  const showTitle = hasCmsText(heading.titleLead, heading.titleHighlight)
  return (
    <>
      {showTitle ? (
        <h2 id={titleId}>
          {heading.titleLead ? (
            <span className="heading-lead" data-cms-path="heading.titleLead">
              {heading.titleLead}
            </span>
          ) : null}
          {heading.titleHighlight ? (
            <span className={handClass} data-cms-path="heading.titleHighlight">
              {heading.titleHighlight}
            </span>
          ) : null}
        </h2>
      ) : (
        <h2 id={titleId} className="sr-only">
          Lit fests
        </h2>
      )}
      {heading.lede ? (
        <p className={ledeClass} data-cms-path="heading.lede">
          {heading.lede}
        </p>
      ) : null}
    </>
  )
}

/** The venue, as a link that opens Google Maps with the place pinned (plain text when TBA). */
function Venue({ fest, soon }: { fest: LitFest; soon: boolean }) {
  if (soon || !fest.venue) return <>Venue to be announced</>
  return (
    <a
      className="lf-maplink"
      href={mapsUrl(fest.venue)}
      target="_blank"
      rel="noopener noreferrer"
      title="Open in Google Maps"
    >
      {fest.venue}
    </a>
  )
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="lf-clock-face" cx="12" cy="12" r="9" fill="none" stroke="#000" strokeWidth="2" />
      <path className="lf-clock-hands" d="M12 7v5l3 2" fill="none" stroke="#000" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ---------- Option A: stacked scroll cards ---------- */

function CardA({ fest }: { fest: LitFest }) {
  const soon = Boolean(fest.comingSoon)
  return (
    <li className={`lfa-card${soon ? ' lfa-card--soon' : ''}`}>
      <div className="lfa-info">
        <h3 className="lfa-fest">{fest.name}</h3>
        <div className="lfa-tiles">
          <div className="lfa-pair">
            <div className={`lfa-tile${soon ? '' : ' lfa-tile--cal'}`}>
              {soon ? (
                <b>TBA</b>
              ) : (
                <>
                  <small>{fest.month}</small>
                  <b>{fest.day}</b>
                </>
              )}
            </div>
            <span className="lfa-tile-txt">
              {soon ? (
                'Date to be announced'
              ) : (
                <>
                  {fest.weekday}
                  <span>{fest.fullDate}</span>
                </>
              )}
            </span>
          </div>
          <div className="lfa-pair">
            <div className="lfa-tile lfa-tile--clock">
              <ClockIcon />
            </div>
            <span className="lfa-tile-txt">{soon ? 'Time to be announced' : fest.time}</span>
          </div>
        </div>
        <p className="lfa-venue">
          <PinIcon />
          <span>
            <Venue fest={fest} soon={soon} />
          </span>
        </p>
      </div>
      <div className="lfa-photo">
        <img src={fest.image} alt={fest.imageAlt} loading="lazy" />
        {/* City on the yellow brush, with the festival dates just below it */}
        <div className="lfa-photo-label">
          <span className="lfa-city">{fest.city}</span>
          {fest.runs ? <span className="lfa-runs">{fest.runs}</span> : null}
        </div>
      </div>
    </li>
  )
}

export function LitFestsA({ cmsData }: { cmsData?: LitFestsCmsData } = {}) {
  const { heading, festivals } = resolve(cmsData)
  const rootRef = useRef<HTMLElement>(null)

  /* 3D stack (desktop only). Each card's depth = how many cards have slid over it, counted smoothly
     (0 = front, 1 = one card on top, 2 = two...). Deeper cards shrink and darken more, so the rearmost
     card is the smallest and each layer in front is slightly larger. */
  useEffect(() => {
    const root = rootRef.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const cards = Array.from(root.querySelectorAll<HTMLElement>('.lfa-card'))
    const mq = window.matchMedia('(max-width: 900px)')
    let ticking = false

    const update = () => {
      ticking = false
      const desktop = !mq.matches
      // arrive[j]: how far card j has slid over card j-1 (0..1). Uses layout boxes, so scaling doesn't skew it.
      const arrive = cards.map((card, j) => {
        if (!desktop || j === 0) return 0
        const prev = cards[j - 1]
        const top = card.getBoundingClientRect().top
        const prevTop = prev.getBoundingClientRect().top
        const height = prev.offsetHeight
        return Math.min(Math.max((prevTop + height - top) / height, 0), 1)
      })
      let depth = 0
      for (let i = cards.length - 1; i >= 0; i--) {
        const card = cards[i]
        card.style.setProperty('--lfa-s', (1 - depth * 0.06).toFixed(4))
        card.style.setProperty('--lfa-o', (1 - Math.min(depth, 1) * 0.4).toFixed(3))
        card.style.setProperty('--lfa-dim', Math.min(depth * 0.05, 0.2).toFixed(3))
        depth += arrive[i]
      }
    }
    const onScroll = () => {
      if (!ticking) {
        ticking = true
        requestAnimationFrame(update)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    update()
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [festivals])

  return (
    <section id="lit-fests-a" ref={rootRef} aria-labelledby="lfa-title">
      <div className="lfa-wrap">
        <div className="lfa-head">
          <LitFestHeading heading={heading} titleId="lfa-title" handClass="lfa-hand" ledeClass="lfa-lede" />
        </div>
        <ul className="lfa-stack">
          {festivals.map((fest) => (
            <CardA key={fest.id} fest={fest} />
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ---------- Option B: ticket rows ---------- */

function RowB({ fest }: { fest: LitFest }) {
  const soon = Boolean(fest.comingSoon)
  return (
    <li className={`lfb-row${soon ? ' lfb-row--soon' : ''}`}>
      <div className="lfb-img">
        <img src={fest.image} alt={fest.imageAlt} loading="lazy" />
        <span className="lfb-city">{fest.city}</span>
      </div>
      <div className="lfb-mid">
        <h3 className="lfb-fest">{fest.name}</h3>
        {fest.runs && !soon ? <p className="lfb-runs">{fest.runs}</p> : null}
        <p className="lfb-when">
          {soon ? (
            <>
              Coming soon <span>Time to be announced</span>
            </>
          ) : (
            <>
              {fest.weekday}, {fest.fullDate} <span>{fest.time}</span>
            </>
          )}
        </p>
        <p className="lfb-venue">
          <PinIcon />
          <span>
            <Venue fest={fest} soon={soon} />
          </span>
        </p>
      </div>
      <div className="lfb-date" aria-hidden="true">
        {soon ? (
          <em>
            Coming<i>Soon</i>
          </em>
        ) : (
          <>
            <small>{fest.month.charAt(0) + fest.month.slice(1).toLowerCase()}</small>
            <b>{fest.day}</b>
            <span>{fest.year}</span>
          </>
        )}
      </div>
    </li>
  )
}

export function LitFestsB({ cmsData }: { cmsData?: LitFestsCmsData } = {}) {
  const { heading, festivals } = resolve(cmsData)
  return (
    <section id="lit-fests-b" aria-labelledby="lfb-title">
      <div className="lfb-wrap">
        <div className="lfb-head">
          <LitFestHeading heading={heading} titleId="lfb-title" handClass="lfb-hand" ledeClass="lfb-lede" />
        </div>
        <ul className="lfb-list">
          {festivals.map((fest) => (
            <RowB key={fest.id} fest={fest} />
          ))}
        </ul>
      </div>
    </section>
  )
}
