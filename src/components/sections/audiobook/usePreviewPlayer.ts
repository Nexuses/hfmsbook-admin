import { useCallback, useEffect, useRef, useState } from 'react'

/** True when the audio can be read by Web Audio without the host sending CORS headers. */
function isSameOrigin(src: string) {
  try {
    return new URL(src, window.location.href).origin === window.location.origin
  } catch {
    return false
  }
}

/**
 * One shared preview player for the page. Plays the hosted sample when `src` is set,
 * otherwise simulates playback so the design can be reviewed before the audio file exists.
 */
export function usePreviewPlayer(src: string, seconds: number) {
  const [pos, setPos] = useState(0)
  const [audioDuration, setAudioDuration] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  /** Live frequency analyser for the playing audio, when the browser allows one. */
  const analyserRef = useRef<AnalyserNode | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const posRef = useRef(0)
  const dur = src && audioDuration ? audioDuration : seconds

  const finish = useCallback(() => {
    posRef.current = 0
    setPos(0)
    setPlaying(false)
    if (audioRef.current) audioRef.current.currentTime = 0
  }, [])

  // Real audio element, when a sample file is set.
  useEffect(() => {
    if (!src) return
    const audio = new Audio()
    // Only ask for CORS on our own files: a cross-site host without CORS headers would
    // otherwise refuse to play at all. Those still play, with a simulated waveform.
    if (isSameOrigin(src)) audio.crossOrigin = 'anonymous'
    audio.preload = 'metadata'
    audio.src = src
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration)) setAudioDuration(audio.duration)
    }
    audio.ontimeupdate = () => {
      posRef.current = audio.currentTime
      setPos(audio.currentTime)
    }
    audio.onended = finish
    audioRef.current = audio
    return () => {
      audio.pause()
      audio.onloadedmetadata = null
      audio.ontimeupdate = null
      audio.onended = null
      audioRef.current = null
      analyserRef.current = null
      void ctxRef.current?.close()
      ctxRef.current = null
    }
  }, [src, finish])

  // Simulated playback.
  useEffect(() => {
    if (src || !playing) return
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      posRef.current += (now - last) / 1000
      last = now
      if (posRef.current >= dur) {
        window.clearInterval(id)
        finish()
        return
      }
      setPos(posRef.current)
    }, 200)
    return () => window.clearInterval(id)
  }, [src, playing, dur, finish])

  /** Wires the audio element into an analyser on first play (must follow a user gesture). */
  const connectAnalyser = useCallback(() => {
    const audio = audioRef.current
    if (!audio || analyserRef.current || !audio.crossOrigin) return
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new Ctx()
      const source = ctx.createMediaElementSource(audio)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.78
      source.connect(analyser)
      analyser.connect(ctx.destination)
      ctxRef.current = ctx
      analyserRef.current = analyser
    } catch {
      // Live analysis unavailable: the waveform falls back to its simulated motion.
    }
  }, [])

  const play = useCallback(() => {
    setPlaying(true)
    const audio = audioRef.current
    if (audio) {
      connectAnalyser()
      void ctxRef.current?.resume()
      audio.play().catch(() => setPlaying(false))
    }
  }, [connectAnalyser])

  const pause = useCallback(() => {
    setPlaying(false)
    audioRef.current?.pause()
  }, [])

  const toggle = useCallback(() => {
    if (playing) pause()
    else play()
  }, [playing, play, pause])

  const seek = useCallback(
    (fraction: number) => {
      const next = Math.max(0, Math.min(1, fraction)) * dur
      posRef.current = next
      setPos(next)
      if (audioRef.current) audioRef.current.currentTime = next
    },
    [dur],
  )

  return { pos, dur, playing, toggle, seek, analyserRef }
}

export type PreviewPlayer = ReturnType<typeof usePreviewPlayer>

export function formatTime(seconds: number) {
  const s = Math.max(0, seconds)
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}
