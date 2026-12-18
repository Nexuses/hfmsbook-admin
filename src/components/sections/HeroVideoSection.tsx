import { useEffect, useRef, useState } from 'react'
import { useModal } from '../../context/ModalContext'
import { loadYoutubeApi, type YtPlayer } from './HeroLoopVideo'

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n))
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

type Props = { youtubeId: string; label: string; title: string }

/**
 * Scroll-pinned hero video: rises as a rounded card and expands to full width at its natural 16:9
 * height (never cropped) on a transparent stage. Once full it stays full: it holds while pinned, pans
 * up if it is taller than the viewport, then scrolls away at full size.
 *
 * Transform scale/translate only — no layout thrash.
 * Progress is lightly eased so it stays in sync with site-wide smooth scrolling.
 */
export function HeroVideoSection({ youtubeId, label, title }: Props) {
  const { openYoutubeVideo } = useModal()
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const mediaRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YtPlayer | null>(null)
  const mutedRef = useRef(true)
  const [muted, setMuted] = useState(true)
  const [full, setFull] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [mobileStarted, setMobileStarted] = useState(false)

  useEffect(() => {
    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mobileQuery = window.matchMedia('(max-width: 820px)')
    const sync = () => {
      setReduced(reduceQuery.matches || mobileQuery.matches)
      setIsMobile(mobileQuery.matches)
    }
    const frame = requestAnimationFrame(sync)
    reduceQuery.addEventListener('change', sync)
    mobileQuery.addEventListener('change', sync)
    return () => {
      cancelAnimationFrame(frame)
      reduceQuery.removeEventListener('change', sync)
      mobileQuery.removeEventListener('change', sync)
    }
  }, [])

  // Desktop scroll sizing writes inline width/height/transform. Clear those on phones so the
  // static 16:9 card is not left with the animation's leftover measurements.
  useEffect(() => {
    if (!isMobile) return
    const section = sectionRef.current
    const media = mediaRef.current
    if (section) section.style.height = ''
    if (!media) return
    media.style.width = ''
    media.style.height = ''
    media.style.top = ''
    media.style.transform = ''
    media.style.transformOrigin = ''
    media.style.borderRadius = ''
    media.style.boxShadow = ''
  }, [isMobile, reduced])

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const media = mediaRef.current
    if (!section || !stage || !media || reduced) return

    let target = 0
    let current = -1
    let raf = 0
    let last = performance.now()
    let isFull = false
    let W = stage.clientWidth
    let H = stage.clientHeight
    // Scroll past the pin point, in px. Not eased, so the full-width pan tracks the scrollbar exactly.
    let pinned = 0
    // Bottom of the fixed site header: the full-size frame sits below it so none of it is covered.
    let headerBottom = 0
    const readHeader = () => {
      const header = document.querySelector('header')
      headerBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0
    }

    // Hold at full size (pinned, video playing) before it moves on.
    const holdLength = () => H * 0.6
    // How much taller the full-width 16:9 frame is than the viewport (0 on wide screens).
    const panLength = () => Math.max(0, (W * 9) / 16 - (H - headerBottom))

    const sizeSection = () => {
      readHeader()
      // Pinned distance = hold + pan; after that the stage scrolls away at full size (no shrink).
      section.style.height = `${Math.round(H + holdLength() + panLength())}px`
    }

    const readTarget = () => {
      const vh = window.innerHeight
      const rect = section.getBoundingClientRect()
      // Grows while the section rises into view; reaches full size as it pins, then stays full.
      const enter = clamp(1 - rect.top / (vh * 0.85))
      const plateau = enter >= 0.92 ? 1 : enter / 0.92
      target = easeOutCubic(clamp(plateau))
      pinned = Math.max(0, -rect.top)
      readHeader()
    }

    const render = () => {
      const p = current
      // At full size the frame spans the full width at its natural 16:9 height (never cropped).
      const fullW = W
      const fullH = (W * 9) / 16
      // Starting card: a fraction of the largest 16:9 that fits the viewport.
      const fitW = Math.min(W, (H * 16) / 9)
      const startScale = ((W < 768 ? 0.88 : 0.58) * fitW) / fullW
      const scale = startScale + (1 - startScale) * p
      const visibleW = fullW * scale
      const visibleH = fullH * scale

      // Centred while growing. At full size it is centred in the space below the header, or, when it
      // is taller than that space, top-aligned under the header and panned up with the scroll.
      const room = H - headerBottom
      const overflow = Math.max(0, fullH - room)
      const endCenter = headerBottom + Math.max(room, fullH) / 2
      const centerY = H / 2 + (endCenter - H / 2) * p
      const pan = Math.min(Math.max(0, pinned - holdLength()), overflow)
      const top = centerY - visibleH / 2 - pan

      media.style.width = `${fullW}px`
      media.style.height = `${fullH}px`
      media.style.top = '0px'
      media.style.transformOrigin = '50% 0'
      media.style.transform = `translate3d(-50%, ${top.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
      media.style.borderRadius = `${((1 - p) * 28) / Math.max(scale, 0.01)}px`
      media.style.boxShadow =
        p > 0.95 ? 'none' : `0 ${Math.round(30 * (1 - p))}px ${Math.round(80 * (1 - p))}px rgba(0,0,0,${0.28 * (1 - p * 0.5)})`

      // Label and sound button sit inside the visible part of the frame.
      const visibleBottom = Math.min(H, top + visibleH)
      stage.style.setProperty('--hvx-x', `${Math.max(0, (W - visibleW) / 2)}px`)
      stage.style.setProperty('--hvx-y', `${Math.max(0, H - visibleBottom)}px`)

      const nowFull = p > 0.97
      if (nowFull !== isFull) {
        isFull = nowFull
        setFull(nowFull)
        stage.classList.toggle('is-full', nowFull)
      }
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      // Frame-rate independent ease — snappier than a fixed 0.14 lerp so sticky scrubbing feels locked.
      current += (target - current) * (1 - Math.exp(-dt * 14))
      if (Math.abs(target - current) < 0.0008) current = target
      render()
      raf = current === target ? 0 : requestAnimationFrame(tick)
    }

    const onScroll = () => {
      readTarget()
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }
    const onResize = () => {
      W = stage.clientWidth
      H = stage.clientHeight
      sizeSection()
      onScroll()
    }

    sizeSection()
    readTarget()
    current = target
    render()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      section.style.height = ''
      media.style.top = ''
      media.style.transformOrigin = ''
    }
  }, [reduced])

  useEffect(() => {
    if (full || mutedRef.current) return
    mutedRef.current = true
    playerRef.current?.mute()
    const frame = requestAnimationFrame(() => setMuted(true))
    return () => cancelAnimationFrame(frame)
  }, [full])

  useEffect(() => {
    const section = sectionRef.current
    const host = hostRef.current
    if (!section || !host || reduced) return
    let cancelled = false
    let ready = false
    let visible = false
    let started = false
    let player: YtPlayer | null = null
    const mount = document.createElement('div')
    host.appendChild(mount)

    const start = () => {
      if (started) return
      started = true
      loadYoutubeApi()
        .then((YT) => {
          if (cancelled) return
          player = new YT.Player(mount, {
            videoId: youtubeId,
            playerVars: {
              autoplay: 1,
              mute: 1,
              controls: 0,
              playsinline: 1,
              rel: 0,
              modestbranding: 1,
              iv_load_policy: 3,
              cc_load_policy: 0,
              disablekb: 1,
              fs: 0,
              origin: window.location.origin,
            },
            events: {
              onReady: (event) => {
                ready = true
                playerRef.current = event.target
                event.target.mute()
                event.target.unloadModule?.('captions')
                if (visible) event.target.playVideo()
              },
              onStateChange: (event) => {
                if (event.data === YT.PlayerState.PLAYING) {
                  setPlaying(true)
                  event.target.unloadModule?.('captions')
                }
                else if ([2, 5].includes(event.data)) setPlaying(false)
                if (event.data === YT.PlayerState.ENDED) {
                  event.target.seekTo(0, true)
                  event.target.playVideo()
                }
              },
            },
          })
        })
        .catch(() => {})
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) start()
        if (!ready || !player) return
        if (visible) player.playVideo()
        else player.pauseVideo()
      },
      { rootMargin: '200px 0px' },
    )
    observer.observe(section)

    return () => {
      cancelled = true
      observer.disconnect()
      playerRef.current = null
      try {
        player?.destroy()
      } catch {
        // Player may still be loading.
      }
      mount.remove()
    }
  }, [youtubeId, reduced])

  useEffect(() => {
    const host = hostRef.current
    if (!host || !isMobile || !mobileStarted) return
    let cancelled = false
    let player: YtPlayer | null = null
    const mount = document.createElement('div')
    host.appendChild(mount)

    loadYoutubeApi()
      .then((YT) => {
        if (cancelled) return
        player = new YT.Player(mount, {
          videoId: youtubeId,
          playerVars: {
            autoplay: 1,
            mute: 0,
            controls: 1,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            iv_load_policy: 3,
            cc_load_policy: 0,
            fs: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              playerRef.current = event.target
              event.target.unMute()
              event.target.setVolume(100)
              event.target.playVideo()
            },
            onStateChange: (event) => {
              if (event.data === YT.PlayerState.PLAYING) setPlaying(true)
              else if ([2, 5].includes(event.data)) setPlaying(false)
              if (event.data === YT.PlayerState.ENDED) {
                event.target.seekTo(0, true)
                event.target.playVideo()
              }
            },
          },
        })
      })
      .catch(() => {})

    return () => {
      cancelled = true
      playerRef.current = null
      try {
        player?.destroy()
      } catch {
        // Player may still be loading.
      }
      mount.remove()
    }
  }, [youtubeId, isMobile, mobileStarted])

  function startMobileVideo() {
    setMobileStarted(true)
  }

  function toggleSound() {
    const next = !mutedRef.current
    mutedRef.current = next
    setMuted(next)
    const player = playerRef.current
    if (!player) return
    if (next) player.mute()
    else {
      player.unMute()
      player.setVolume(100)
    }
  }

  const controlsOn = reduced ? false : full

  return (
    <section
      ref={sectionRef}
      className={`hvx${reduced ? ' is-static' : ''}`}
      aria-label={title}
      id="hero-video"
    >
      <div ref={stageRef} className="hvx-stage">
        <div ref={mediaRef} className={`hvx-media${playing || mobileStarted ? ' is-playing' : ''}`}>
          <img
            className="hvx-thumb"
            src={`https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`}
            alt=""
            loading="lazy"
            onError={(event) => {
              const img = event.currentTarget
              const fallback = `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`
              if (img.src !== fallback) img.src = fallback
            }}
          />
          <div ref={hostRef} className="hvx-player" aria-hidden="true" />
          {isMobile && !mobileStarted ? (
            <button
              type="button"
              className="hvx-play"
              onClick={startMobileVideo}
              aria-label={`Play ${title}`}
            >
              <span className="hvx-play-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.5v13l11-6.5z" />
                </svg>
              </span>
            </button>
          ) : null}
          {reduced && !isMobile ? (
            <button
              type="button"
              className="hvx-hit"
              onClick={() => openYoutubeVideo(youtubeId, title)}
              aria-label={`Play ${title}`}
            />
          ) : null}
        </div>
        {label && !reduced ? <span className={`hvx-label${full ? ' is-hidden' : ''}`}>{label}</span> : null}
        {!reduced ? (
          <button
            type="button"
            className={`hvx-sound${controlsOn ? ' is-on' : ''}`}
            onClick={toggleSound}
            tabIndex={controlsOn ? 0 : -1}
            aria-hidden={!controlsOn}
            aria-pressed={!muted}
            aria-label={muted ? 'Unmute video' : 'Mute video'}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
              <path d="M3 9v6h4l5 4V5L7 9H3z" />
              {muted ? (
                <path d="M16.6 9.4 15.2 10.8 16.9 12.5 15.2 14.2l1.4 1.4 1.7-1.7 1.7 1.7 1.4-1.4-1.7-1.7 1.7-1.7-1.4-1.4-1.7 1.7z" />
              ) : (
                <path d="M15.5 8.5a5 5 0 0 1 0 7l-1.2-1.2a3.3 3.3 0 0 0 0-4.6zM18 6a8.5 8.5 0 0 1 0 12l-1.2-1.2a6.8 6.8 0 0 0 0-9.6z" />
              )}
            </svg>
          </button>
        ) : null}
      </div>
    </section>
  )
}
