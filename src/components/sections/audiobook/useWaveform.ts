import { useEffect, useState } from 'react'

/**
 * Bar heights (10-100) for the preview waveform. With an audio URL the file is decoded and the
 * bars follow its real loudness. If it can't be read (for example the host blocks cross-site
 * requests), the shaped fallback is used instead.
 */
export function useWaveform(src: string, fallback: number[]) {
  const [decoded, setDecoded] = useState<{ src: string; peaks: number[] } | null>(null)
  const count = fallback.length

  useEffect(() => {
    if (!src) return
    let cancelled = false
    ;(async () => {
      try {
        const response = await fetch(src)
        const bytes = await response.arrayBuffer()
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        const ctx = new Ctx()
        const buffer = await ctx.decodeAudioData(bytes)
        void ctx.close()
        const data = buffer.getChannelData(0)
        const size = Math.floor(data.length / count)
        const values: number[] = []
        for (let i = 0; i < count; i += 1) {
          let sum = 0
          const start = i * size
          const step = Math.max(1, Math.floor(size / 400))
          let n = 0
          for (let j = start; j < start + size; j += step) {
            sum += data[j] * data[j]
            n += 1
          }
          values.push(Math.sqrt(sum / Math.max(1, n)))
        }
        const max = Math.max(...values) || 1
        if (!cancelled) setDecoded({ src, peaks: values.map((v) => Math.round(10 + (v / max) * 90)) })
      } catch {
        // keep the fallback shape
      }
    })()
    return () => {
      cancelled = true
    }
  }, [src, count])

  return src && decoded && decoded.src === src ? decoded.peaks : fallback
}
