import { useEffect, useRef } from 'react'
import { LIT_FESTS, LIT_FESTS_HEADING, type LitFest, type LitFestsCmsData } from '../../data/litFests'

function resolve(cmsData?: LitFestsCmsData) {
  return {
    heading: {
      titleLead: cmsData?.heading?.titleLead || LIT_FESTS_HEADING.titleLead,
      titleHighlight: cmsData?.heading?.titleHighlight || LIT_FESTS_HEADING.titleHighlight,
      lede: cmsData?.heading?.lede || LIT_FESTS_HEADING.lede,
    },
    festivals: Array.isArray(cmsData?.festivals) ? cmsData.festivals : LIT_FESTS,
  }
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
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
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
        {fest.runs ? <p className="lfa-runs">{fest.runs}</p> : null}
        <div className="lfa-tiles">
          <div className="lfa-pair">
            <div className="lfa-tile">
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
            <div className="lfa-tile">
              <ClockIcon />
            </div>
            <span className="lfa-tile-txt">{soon ? 'Time to be announced' : fest.time}</span>
          </div>
        </div>
        <p className="lfa-venue">
          <PinIcon />
          {soon || !fest.venue ? 'Venue to be announced' : fest.venue}
        </p>
      </div>
      <div className="lfa-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={fest.image} alt={fest.imageAlt} loading="lazy" />
        <span className="lfa-city">{fest.city}</span>
      </div>
    </li>
  )
}

export function LitFestsA({ cmsData }: { cmsData?: LitFestsCmsData } = {}) {
  const { heading, festivals } = resolve(cmsData)
  const rootRef = useRef<HTMLElement>(null)

  /* As the next card slides over, the covered card shrinks slightly and fades (desktop only). */
  useEffect(() => {
    const root = rootRef.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const cards = Array.from(root.querySelectorAll<HTMLElement>('.lfa-card'))
    const mq = window.matchMedia('(max-width: 900px)')
    let ticking = false

    const update = () => {
      ticking = false
      cards.forEach((card, i) => {
        const next = cards[i + 1]
        let p = 0
        if (next && !mq.matches) {
          const a = card.getBoundingClientRect()
          const b = next.getBoundingClientRect()
          p = Math.min(Math.max((a.bottom - b.top) / a.height, 0), 1)
        }
        card.style.setProperty('--lfa-s', (1 - p * 0.05).toFixed(4))
        card.style.setProperty('--lfa-o', (1 - p * 0.35).toFixed(3))
      })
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
          <h2 id="lfa-title">
            {heading.titleLead}
            <span className="lfa-hand">{heading.titleHighlight}</span>
          </h2>
          <p className="lfa-lede">{heading.lede}</p>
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
        {/* eslint-disable-next-line @next/next/no-img-element */}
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
          {soon || !fest.venue ? 'Venue to be announced' : fest.venue}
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
          <h2 id="lfb-title">
            {heading.titleLead}
            <span className="lfb-hand">{heading.titleHighlight}</span>
          </h2>
          <p className="lfb-lede">{heading.lede}</p>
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
