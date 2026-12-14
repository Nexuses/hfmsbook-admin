import { useEffect, useRef, useState } from 'react'

export type YtPlayer = {
  playVideo: () => void
  pauseVideo: () => void
  mute: () => void
  unMute: () => void
  setVolume: (volume: number) => void
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  getCurrentTime: () => number
  destroy: () => void
  /** Undocumented but long-standing: unloadModule('captions') turns off auto captions. */
  unloadModule?: (name: string) => void
}

type YtNamespace = {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string
      playerVars: Record<string, string | number>
      events: {
        onReady: (event: { target: YtPlayer }) => void
        onStateChange: (event: { data: number; target: YtPlayer }) => void
      }
    },
  ) => YtPlayer
  PlayerState: { ENDED: number; PLAYING: number }
}

declare global {
  interface Window {
    YT?: YtNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<YtNamespace> | null = null

export function loadYoutubeApi(): Promise<YtNamespace> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'))
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const previous = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        previous?.()
        if (window.YT) resolve(window.YT)
      }
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      document.head.appendChild(script)
    })
  }
  return apiPromise
}

type HeroLoopVideoProps = {
  youtubeId: string
  seconds: number
}

/**
 * Muted preview that loops the first `seconds` of a YouTube video. It stays hidden (the
 * thumbnail shows instead) until the video is really playing, so a blocked autoplay never
 * shows YouTube's paused screen.
 */
export function HeroLoopVideo({ youtubeId, seconds }: HeroLoopVideoProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let player: YtPlayer | null = null
    let timer = 0
    let observer: IntersectionObserver | null = null
    let cancelled = false
    // The player's methods only exist after onReady, so nothing may call them before then.
    let ready = false
    let visible = true

    // The API replaces the element it is given, so give it a fresh child.
    const mount = document.createElement('div')
    host.appendChild(mount)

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
            disablekb: 1,
            fs: 0,
            start: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              ready = true
              event.target.mute()
              if (visible) event.target.playVideo()
              timer = window.setInterval(() => {
                if (ready && player && player.getCurrentTime() >= seconds) player.seekTo(0, true)
              }, 250)
            },
            onStateChange: (event) => {
              // Show the player only while it is actually playing. In every other state
              // (paused, ended, not started) YouTube draws its own play button and title bar,
              // so keep it hidden and let the thumbnail + our single play button show.
              // 3 = buffering is ignored so the loop restart doesn't flash the thumbnail.
              if (event.data === YT.PlayerState.PLAYING) setPlaying(true)
              else if ([0, 2, 5].includes(event.data)) setPlaying(false)
              if (event.data === YT.PlayerState.ENDED) {
                event.target.seekTo(0, true)
                event.target.playVideo()
              }
            },
          },
        })
        // Pause while off screen to save bandwidth.
        observer = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting
          if (!ready || !player) return
          if (visible) player.playVideo()
          else player.pauseVideo()
        })
        observer.observe(host)
      })
      .catch(() => {})

    return () => {
      cancelled = true
      window.clearInterval(timer)
      observer?.disconnect()
      try {
        player?.destroy()
      } catch {
        // The player may not have finished loading; removing the node below is enough.
      }
      mount.remove()
    }
  }, [youtubeId, seconds])

  return <div ref={hostRef} className={`hero-video-loop${playing ? ' is-ready' : ''}`} aria-hidden="true" />
}
