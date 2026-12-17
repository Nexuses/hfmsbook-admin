import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { City } from '../../data/cities'
import { getEventRecapByCity } from '../../data/eventRecaps'

type CitiesPerspectiveGalleryProps = {
  cities: City[]
}

const AUTOPLAY_MS = 3000
/** 3rd pagination dot (1-based) → index 2 */
const INITIAL_PAGE_INDEX = 2

export function CitiesPerspectiveGallery({ cities }: CitiesPerspectiveGalleryProps) {
  const count = cities.length
  const initialIndex = Math.min(INITIAL_PAGE_INDEX, Math.max(0, count - 1))
  const [active, setActive] = useState(initialIndex)
  const [inView, setInView] = useState(false)
  const [paused, setPaused] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ pointerId: number; startX: number; startActive: number } | null>(null)
  const enteredRef = useRef(false)
  const reduceMotion = useRef(false)

  useEffect(() => {
    reduceMotion.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])

  const clamp = useCallback((n: number) => Math.max(0, Math.min(count - 1, n)), [count])

  /** Shortest signed distance around the ring so cover-flow can wrap forever. */
  const loopOffset = useCallback(
    (index: number, from: number) => {
      if (count < 1) return 0
      let offset = index - from
      const half = count / 2
      if (offset > half) offset -= count
      if (offset < -half) offset += count
      return offset
    },
    [count],
  )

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

  // When the section first enters the viewport, land on the 3rd card.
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
      { threshold: 0.35 },
    )

    observer.observe(root)
    return () => observer.disconnect()
  }, [count])

  // Autoplay every 3s while the gallery is on screen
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
        ref={stageRef}
        className="city-gallery-stage"
        style={{ perspective: '1200px' }}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          dragRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startActive: active,
          }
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
        {cities.map((city, index) => {
          const offset = loopOffset(index, active)
          const abs = Math.abs(offset)
          const recap = getEventRecapByCity(city.city)
          const rotateY = Math.max(-1, Math.min(1, -offset)) * Math.min(abs, 1.2) * 34
          const translateX = offset * 260
          const translateZ = offset === 0 ? 100 : -abs * 90
          const scale = offset === 0 ? 1 : Math.max(0.8, 1 - abs * 0.07)
          const opacity = abs > 2.5 ? 0 : 1 - abs * 0.18
          const zIndex = 40 - abs

          const badge = city.comingSoon
            ? 'Details soon'
            : city.completed?.headline
              ? city.completed.headline
              : null

          const dateLabel = city.comingSoon ? 'Date To Be Announced' : city.dateDisplay || null

          return (
            <div
              key={city.city}
              className={`city-gallery-slot${index === active ? ' is-active' : ''}`}
              style={{
                transform: `translate(-50%, -50%) translate3d(${translateX}px, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                zIndex,
                pointerEvents: abs > 2 ? 'none' : 'auto',
              }}
            >
              <article className="city-gallery-card" data-city={city.city}>
                <button
                  type="button"
                  className="city-gallery-select"
                  aria-label={`Show ${city.city}`}
                  aria-current={index === active ? 'true' : undefined}
                  onClick={() => goTo(index)}
                  tabIndex={index === active ? 0 : -1}
                >
                  <img className="city-gallery-photo" src={city.cardImage} alt="" loading="lazy" draggable={false} />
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
                    ) : recap ? (
                      <Link className="city-gallery-cta" href={`/events/${recap.slug}`}>
                        {recap.buttonLabel}
                      </Link>
                    ) : city.completed ? (
                      <span className="city-gallery-cta is-soon" aria-disabled="true">
                        Closed
                      </span>
                    ) : city.registerUrl ? (
                      <a
                        className="city-gallery-cta"
                        href={city.registerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Register
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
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
