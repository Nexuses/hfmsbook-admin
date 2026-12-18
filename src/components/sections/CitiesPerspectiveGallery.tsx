import Link from 'next/link'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { City } from '../../data/cities'
import { getEventRecapByCity } from '../../data/eventRecaps'

type CitiesPerspectiveGalleryProps = {
  cities: City[]
}

const AUTOPLAY_MS = 3000
/** 3rd pagination dot (1-based) → index 2 */
const INITIAL_PAGE_INDEX = 2
/** Only paint this many neighbors on each side of the active card. */
const VISIBLE_RADIUS = 2

type CardMeta = {
  city: City
  badge: string | null
  dateLabel: string | null
  recapSlug: string | null
  recapLabel: string | null
}

function buildCardMeta(city: City): CardMeta {
  const recap = getEventRecapByCity(city.city)
  return {
    city,
    badge: city.comingSoon
      ? 'Details soon'
      : city.completed?.headline
        ? city.completed.headline
        : null,
    dateLabel: city.comingSoon ? 'Date To Be Announced' : city.dateDisplay || null,
    recapSlug: recap?.slug ?? null,
    recapLabel: recap?.buttonLabel ?? null,
  }
}

function loopOffset(index: number, from: number, count: number) {
  if (count < 1) return 0
  let offset = index - from
  const half = count / 2
  if (offset > half) offset -= count
  if (offset < -half) offset += count
  return offset
}

const CityGalleryCard = memo(function CityGalleryCard({
  meta,
  index,
  isActive,
  near,
  onSelect,
}: {
  meta: CardMeta
  index: number
  isActive: boolean
  near: boolean
  onSelect: (index: number) => void
}) {
  const { city, badge, dateLabel, recapSlug, recapLabel } = meta

  return (
    <article className="city-gallery-card" data-city={city.city}>
      <button
        type="button"
        className="city-gallery-select"
        aria-label={`Show ${city.city}`}
        aria-current={isActive ? 'true' : undefined}
        tabIndex={isActive ? 0 : -1}
        onClick={() => onSelect(index)}
      >
        {near ? (
          <img
            className="city-gallery-photo"
            src={city.cardImage}
            alt=""
            loading={isActive ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
          />
        ) : (
          <span className="city-gallery-photo city-gallery-photo-placeholder" aria-hidden="true" />
        )}
        <span className="city-gallery-shade" aria-hidden="true" />
      </button>

      <div className="city-gallery-content">
        <span className="city-gallery-name hand-highlight">{city.city}</span>

        {badge ? (
          <p className="city-gallery-badge">
            <span className="city-gallery-badge-pill">{badge}</span>
          </p>
        ) : null}

        {dateLabel ? <p className="city-gallery-date">{dateLabel}</p> : null}

        <div className="city-gallery-actions">
          {city.comingSoon ? (
            <span className="city-gallery-cta is-soon" aria-disabled="true">
              Coming Soon
            </span>
          ) : recapSlug && recapLabel ? (
            <Link className="city-gallery-cta" href={`/events/${recapSlug}`}>
              {recapLabel}
            </Link>
          ) : city.completed ? (
            <span className="city-gallery-cta is-soon" aria-disabled="true">
              Closed
            </span>
          ) : city.registerUrl ? (
            <a className="city-gallery-cta" href={city.registerUrl} target="_blank" rel="noopener noreferrer">
              Register
            </a>
          ) : null}
        </div>
      </div>
    </article>
  )
})

export function CitiesPerspectiveGallery({ cities }: CitiesPerspectiveGalleryProps) {
  const count = cities.length
  const initialIndex = Math.min(INITIAL_PAGE_INDEX, Math.max(0, count - 1))
  const [active, setActive] = useState(initialIndex)
  const [inView, setInView] = useState(false)
  const [paused, setPaused] = useState(false)
  const [flatMotion, setFlatMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 820px)').matches,
  )
  const rootRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ pointerId: number; startX: number } | null>(null)
  const enteredRef = useRef(false)
  const reduceMotion = useRef(
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  const cards = useMemo(() => cities.map(buildCardMeta), [cities])

  useEffect(() => {
    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const flatQuery = window.matchMedia('(max-width: 820px)')
    const onReduce = () => {
      reduceMotion.current = reduceQuery.matches
    }
    const onFlat = () => setFlatMotion(flatQuery.matches)
    reduceQuery.addEventListener('change', onReduce)
    flatQuery.addEventListener('change', onFlat)
    return () => {
      reduceQuery.removeEventListener('change', onReduce)
      flatQuery.removeEventListener('change', onFlat)
    }
  }, [])

  const clamp = useCallback((n: number) => Math.max(0, Math.min(count - 1, n)), [count])

  const goTo = useCallback(
    (index: number) => {
      setActive(clamp(index))
    },
    [clamp],
  )

  const goNext = useCallback(() => {
    setActive((current) => (count < 1 ? 0 : (current + 1) % count))
  }, [count])

  const goPrev = useCallback(() => {
    setActive((current) => (count < 1 ? 0 : (current - 1 + count) % count))
  }, [count])

  useEffect(() => {
    const root = rootRef.current
    if (!root || count < 1) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting)
        setInView(visible)
        if (visible && !enteredRef.current) {
          enteredRef.current = true
          setActive(Math.min(INITIAL_PAGE_INDEX, count - 1))
        }
      },
      { threshold: 0.2, rootMargin: '80px 0px' },
    )

    observer.observe(root)
    return () => observer.disconnect()
  }, [count])

  useEffect(() => {
    if (!inView || paused || reduceMotion.current || count < 2) return
    const id = window.setInterval(goNext, AUTOPLAY_MS)
    return () => window.clearInterval(id)
  }, [inView, paused, count, goNext])

  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  if (count === 0) return null

  return (
    <div
      ref={rootRef}
      className="city-gallery"
      aria-roledescription="carousel"
      aria-label="City tour cards"
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') {
          event.preventDefault()
          goNext()
        }
        if (event.key === 'ArrowLeft') {
          event.preventDefault()
          goPrev()
        }
      }}
    >
      <div
        className="city-gallery-stage"
        onPointerDown={(event) => {
          if (event.button !== 0) return
          dragRef.current = { pointerId: event.pointerId, startX: event.clientX }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerUp={(event) => {
          const drag = dragRef.current
          if (!drag || drag.pointerId !== event.pointerId) return
          const dx = event.clientX - drag.startX
          dragRef.current = null
          try {
            event.currentTarget.releasePointerCapture(event.pointerId)
          } catch {
            // ignore
          }
          if (Math.abs(dx) < 40) return
          if (dx < 0) goNext()
          else goPrev()
        }}
        onPointerCancel={() => {
          dragRef.current = null
        }}
      >
        {cards.map((meta, index) => {
          const offset = loopOffset(index, active, count)
          const abs = Math.abs(offset)
          const near = abs <= VISIBLE_RADIUS
          const hidden = !near
          const step = flatMotion ? 210 : 240
          const rotateY = flatMotion
            ? 0
            : Math.max(-1, Math.min(1, -offset)) * Math.min(abs, 1) * 28
          const translateX = offset * step
          const translateZ = flatMotion ? 0 : offset === 0 ? 48 : -abs * 70
          const scale = offset === 0 ? 1 : Math.max(0.86, 1 - abs * 0.06)
          const opacity = hidden ? 0 : 1 - abs * 0.16
          const zIndex = 40 - abs

          return (
            <div
              key={meta.city.city}
              data-index={index}
              className={`city-gallery-slot${index === active ? ' is-active' : ''}${hidden ? ' is-far' : ''}`}
              style={{
                transform: `translate3d(calc(-50% + ${translateX}px), -50%, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                zIndex,
                pointerEvents: hidden ? 'none' : 'auto',
                visibility: hidden ? 'hidden' : 'visible',
              }}
            >
              <CityGalleryCard
                meta={meta}
                index={index}
                isActive={index === active}
                near={near}
                onSelect={goTo}
              />
            </div>
          )
        })}
      </div>

      <div className="city-gallery-nav">
        <button type="button" className="city-gallery-nav-btn" aria-label="Previous city" onClick={goPrev}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="m15 6-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="city-gallery-dots" role="tablist" aria-label="Cities">
          {cities.map((city, index) => (
            <button
              key={city.city}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-label={city.city}
              className={`city-gallery-dot${index === active ? ' is-active' : ''}`}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
        <button type="button" className="city-gallery-nav-btn" aria-label="Next city" onClick={goNext}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}
