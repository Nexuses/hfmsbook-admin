import { useEffect, useRef, type RefObject } from 'react'

/**
 * Drives the preview waveform bars while audio plays. Each bar is scaled every frame from the
 * live frequency analyser when there is one, or from smooth speech-like motion when the sample
 * is simulated (or its host blocks analysis). Writes styles directly, so React doesn't
 * re-render 60 times a second. When playback pauses the bars ease back to their resting shape.
 */
export function useLiveBars(
  containerRef: RefObject<HTMLElement | null>,
  analyserRef: RefObject<AnalyserNode | null>,
  playing: boolean,
  progress: number,
) {
  // Progress changes a few times a second; keep the latest in a mutable slot for the loop.
  const progressSlot = useRef(progress)
  useEffect(() => {
    progressSlot.current = progress
  }, [progress])
  // Bar levels survive play/pause so the bars ease back instead of snapping.
  const levelsRef = useRef<Float32Array | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const bars = Array.from(container.children) as HTMLElement[]
    const count = bars.length
    if (!count) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      bars.forEach((bar) => (bar.style.transform = ''))
      return
    }

    // A stable shuffle of frequency bins so neighbouring bars move independently.
    const binOrder = bars.map((_, i) => (i * 23) % count)
    if (!levelsRef.current || levelsRef.current.length !== count) {
      levelsRef.current = new Float32Array(count).fill(1)
    }
    const levels = levelsRef.current
    let freq: Uint8Array<ArrayBuffer> | null = null
    let frame = 0
    const start = performance.now()

    const tick = (now: number) => {
      const t = (now - start) / 1000
      const analyser = analyserRef.current
      if (playing && analyser) {
        if (!freq || freq.length !== analyser.frequencyBinCount) {
          freq = new Uint8Array(analyser.frequencyBinCount)
        }
        analyser.getByteFrequencyData(freq)
      }
      // Speech has short pauses between phrases: a slow envelope gives the simulation that rhythm.
      const phrase = 0.55 + 0.45 * Math.abs(Math.sin(t * 1.7) * Math.sin(t * 0.63 + 1.2))
      const head = progressSlot.current * count
      let settled = true

      for (let i = 0; i < count; i += 1) {
        let target = 1
        if (playing) {
          let level: number
          if (analyser && freq) {
            // Voice energy sits in the lower bins; spread bars over the useful range.
            const usable = Math.floor(freq.length * 0.7)
            const bin = 1 + Math.floor((binOrder[i] / count) * (usable - 1))
            level = freq[bin] / 255
          } else {
            const n =
              0.5 * Math.sin(t * 7.3 + i * 0.83) +
              0.3 * Math.sin(t * 11.9 + i * 2.17) +
              0.2 * Math.sin(t * 4.1 - i * 0.37)
            level = phrase * (0.5 + 0.5 * n)
          }
          // A soft glow of extra energy around the playhead.
          const near = Math.max(0, 1 - Math.abs(i - head) / 4)
          target = 0.28 + 0.82 * Math.min(1, level + near * 0.25)
        }
        const current = levels[i]
        // Quick attack, slower release, like a real meter.
        const k = target > current ? 0.45 : 0.14
        const next = current + (target - current) * k
        levels[i] = next
        if (Math.abs(target - next) > 0.002) settled = false
        bars[i].style.transform = `scaleY(${next.toFixed(3)})`
      }

      if (playing || !settled) frame = requestAnimationFrame(tick)
      else bars.forEach((bar) => (bar.style.transform = ''))
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [containerRef, analyserRef, playing])
}
